# @sanring/date-picker-core

Headless Angular date-picker engines — pure logic, zero DOM/CSS assumptions. It supports day/date selection through `CalendarEngine`, and month/quarter/year period selection through `GranularityPickerEngine`; you own every pixel of markup and styling (Tailwind, plain CSS, whatever).

Built on Angular Standalone + Signals, with `date-fns` for calendar math.

## Why headless

Off-the-shelf Angular datepickers (Material, PrimeNG, ...) couple appearance to logic. If your layout doesn't fit their component shape, you end up fighting CSS overrides or rewriting the whole thing. This package only does the "brain": inject `CalendarEngine` for day/date selection or `GranularityPickerEngine` for month/quarter/year period selection, bind the matching directive to your own markup, read the output signals, render however you like.

## Granularity contract

`@sanring/date-picker-core` names all supported selectable units with the public `Granularity` type:

```ts
type Granularity = 'day' | 'month' | 'quarter' | 'year';
```

The engine split is intentional:

| Granularity | Engine                    | Directive                  | Grid signal          |
| ----------- | ------------------------- | -------------------------- | -------------------- |
| `day`       | `CalendarEngine`          | `CalendarGridDirective`    | `monthGrids()`       |
| `month`     | `GranularityPickerEngine` | `GranularityGridDirective` | `granularityGrids()` |
| `quarter`   | `GranularityPickerEngine` | `GranularityGridDirective` | `granularityGrids()` |
| `year`      | `GranularityPickerEngine` | `GranularityGridDirective` | `granularityGrids()` |

Use `engineKindForGranularity()`, `isDayGranularity()`, or `isPeriodGranularity()` when an integration layer needs to route a user-facing `granularity` input to the correct engine. `GranularityPickerEngine.setSelectionGranularity()` deliberately accepts only `month | quarter | year`; `day` is already covered by `CalendarEngine`.

## Installation

```bash
npm install @sanring/date-picker-core
```

Peer dependencies: `@angular/common` and `@angular/core` ^22.0.0.

## Quick start

### 1. Provide the locale token

`CALENDAR_LOCALE` has no built-in default — Angular will throw if you forget to provide it. This is intentional: the engine refuses to silently assume any locale convention.

```ts
// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { CALENDAR_LOCALE } from '@sanring/date-picker-core';

export const appConfig: ApplicationConfig = {
  providers: [
    {
      provide: CALENDAR_LOCALE,
      useValue: {
        weekStartsOn: 1, // Monday
        weekdayLabels: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
        monthLabels: [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
        ],
      },
    },
  ],
};
```

Or use a built-in preset (opt-in — still nothing is provided automatically):

```ts
import {
  CALENDAR_LOCALE,
  CALENDAR_LOCALE_EN,
  CALENDAR_LOCALE_ZH_HANT_TW,
  calendarLocaleFor,
  withWeekStartsOn,
} from '@sanring/date-picker-core';

providers: [{ provide: CALENDAR_LOCALE, useValue: CALENDAR_LOCALE_ZH_HANT_TW }];
// or, from a language tag, with an explicit fallback and a Monday week start:
const locale = withWeekStartsOn(calendarLocaleFor(navigator.language) ?? CALENDAR_LOCALE_EN, 1);
```

### 2. Mount the directive and render

```ts
// my-calendar.component.ts
import { Component } from '@angular/core';
import { CalendarGridDirective } from '@sanring/date-picker-core';

@Component({
  selector: 'my-calendar',
  imports: [CalendarGridDirective],
  template: `
    <div sanringCalendarGrid #grid="sanringCalendarGrid" tabindex="0">
      @for (monthGrid of grid.engine.monthGrids(); track $index) {
        <div role="grid" [attr.aria-label]="monthGrid[7].date | date: 'MMMM yyyy'">
          @for (week of toWeeks(monthGrid); track $index) {
            <div role="row" style="display:contents">
              @for (day of week; track day.date.getTime()) {
                <button
                  role="gridcell"
                  [disabled]="day.isDisabled"
                  [attr.aria-selected]="day.isSelected ? true : null"
                  [attr.aria-label]="day.date | date: 'yyyy-MM-dd'"
                  [class.selected]="day.isSelected"
                  [class.today]="day.isToday"
                  [class.other-month]="!day.isCurrentMonth"
                  (click)="grid.engine.selectDate(day.date)"
                >
                  {{ day.date.getDate() }}
                </button>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class MyCalendarComponent {
  toWeeks(grid: CalendarDay[]): CalendarDay[][] {
    const rows = [];
    for (let i = 0; i < 42; i += 7) rows.push(grid.slice(i, i + 7));
    return rows;
  }
}
```

## Day granularity (`granularity: 'day'`)

`day` is handled by `CalendarEngine` + `CalendarGridDirective` (the table above). Since 0.6.0 the day calendar also ships the pieces a typed date field needs:

```ts
import {
  CalendarEngine,
  CALENDAR_LOCALE_ZH_HANT_TW,
  formatDateText,
  isWithinBounds,
  parseDateText,
} from '@sanring/date-picker-core';

// 1. Locale preset
engine.setLocale(CALENDAR_LOCALE_ZH_HANT_TW); // weekStartsOn 0, 日一二三四五六, 1月…12月

// 2. Selectable window (inclusive, day granularity). Out-of-range cells get
//    isDisabled = true (OR-combined with setDisabled matchers); keyboard focus
//    is clamped so it never lands outside the window.
engine.setMinDate(new Date(2026, 0, 1));
engine.setMaxDate(new Date(2026, 11, 31));
engine.setFocusedDate(engine.selectedDate() ?? new Date()); // e.g. when a popover opens
isWithinBounds(date, min, max); // pure helper, null = unbounded

// 3. Typed text field
formatDateText(new Date(2026, 1, 3)); // '2026/02/03'
parseDateText('2026/2/3'); // { date: 2026-02-03, error: null }
parseDateText('2026/02/30'); // { date: null, error: 'invalid' }
parseDateText('2025/12/31', 'yyyy/MM/dd', { min: new Date(2026, 0, 1) }); // { date: null, error: 'min' }
parseDateText(''); // { date: null, error: null }
```

### Locale presets

| Export                          | Value                                                                                                                               |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `CALENDAR_LOCALE_ZH_HANT_TW`    | `weekStartsOn: 0`, weekday labels `日 一 二 三 四 五 六`, month labels `1月 … 12月`                                                 |
| `CALENDAR_LOCALE_EN`            | `weekStartsOn: 0`, weekday labels `Sun … Sat` (short, for 7-column headers), month labels `January … December` (full, for captions) |
| `calendarLocaleFor(tag)`        | `zh-Hant*` / `zh-TW` / `zh-HK` / `zh-MO` → zh-Hant-TW; `en*` → EN; anything else → `null` (no silent fallback, I4)                  |
| `withWeekStartsOn(locale, day)` | Frozen copy with a different week start (0 = Sunday … 6 = Saturday); throws on out-of-range values                                  |

Presets are frozen objects. They do not change `CALENDAR_LOCALE`'s Zero-default: the token still has no default factory.

### Text helpers

`formatDateText(date, pattern = 'yyyy/MM/dd')` and `parseDateText(text, pattern = 'yyyy/MM/dd', { min?, max?, disabled? })` are pure functions (no DOM, no timezone conversion; dates are local midnight).

- Tokens: `yyyy` (exactly 4 digits), `MM` / `M` (month), `dd` / `d` (day). Everything else in the pattern is a literal that must match verbatim.
- Leniency: `MM`/`dd` accept 1 or 2 digits when separated by literals, so `2026/2/3` parses with `yyyy/MM/dd`. When numeric tokens touch (`yyyyMMdd`) they require exactly 2 digits.
- Impossible dates (`2026/02/30`, `2026/13/01`) → `error: 'invalid'`. Then `'min'`, `'max'`, `'disabled'` are checked in that order.
- Result invariant: `date` is non-null only when `error` is null and the text was non-empty. Empty text is `{ date: null, error: null }` — "required" is the form's job.

## API reference

### `CalendarGridDirective`

Selector: `[sanringCalendarGrid]` — Export as: `sanringCalendarGrid`

Mount this on any focusable container element. It provisions a `CalendarEngine` instance (component-scoped, isolated per directive) and wires keyboard events to it.

```html
<div sanringCalendarGrid #grid="sanringCalendarGrid" tabindex="0">
  <!-- read grid.engine.* signals here -->
</div>
```

**Keyboard bindings (WAI-ARIA Date Picker Grid pattern):**

| Key                   | Behaviour                                                                    |
| --------------------- | ---------------------------------------------------------------------------- |
| `←` `→` `↑` `↓`       | Move focus one day / one week; auto-pages to adjacent month at grid boundary |
| `Home` / `End`        | First / last day of the current week row                                     |
| `PageUp` / `PageDown` | Same day-of-month in previous / next month                                   |
| `Enter` / `Space`     | Select the focused date (no-op if disabled)                                  |
| `Escape`              | Abort a range draft (range mode only)                                        |

---

### `CalendarEngine`

Day/date selection engine. Provided per `CalendarGridDirective` instance. Access via the exported template reference: `#grid="sanringCalendarGrid"` → `grid.engine`.

#### Configuration methods

| Method               | Signature                                     | Description                                                                                              |
| -------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `setViewDate`        | `(date: Date): void`                          | Jump to a month. Invalid input falls back to today.                                                      |
| `nextMonth`          | `(): void`                                    | Advance viewDate by one month.                                                                           |
| `prevMonth`          | `(): void`                                    | Retreat viewDate by one month.                                                                           |
| `setSelectionMode`   | `('single' \| 'range'): void`                 | Switch mode; resets all selection state.                                                                 |
| `setMonthsToDisplay` | `(n: number): void`                           | Render N parallel months (minimum 1). `monthGrids()` returns N arrays.                                   |
| `setDisabled`        | `(input: DisabledInput \| undefined): void`   | Set disabled-date matchers. Any existing selection that conflicts is cleared immediately (I2 invariant). |
| `setAllowDeselect`   | `(allow: boolean): void`                      | Whether re-clicking the selected date clears it (default `true`).                                        |
| `setLocale`          | `(locale: CalendarLocale \| undefined): void` | Override the injected `CALENDAR_LOCALE` for this instance.                                               |
| `setMinDate`         | `(date: Date \| null): void`                  | Inclusive lower bound (0.6.0). Out-of-range days are disabled; conflicting selections are cleared (I2).  |
| `setMaxDate`         | `(date: Date \| null): void`                  | Inclusive upper bound (0.6.0). Same semantics as `setMinDate`.                                           |
| `setFocusedDate`     | `(date: Date \| null): void`                  | Set keyboard focus (0.6.0); clamped into the bounds, pages the view so the day is visible.               |

#### Action methods

| Method            | Signature                         | Description                                                                                                                 |
| ----------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `selectDate`      | `(date: Date): void`              | Single mode: select / deselect. Range mode: first call sets draft start, second commits the range. No-op on disabled dates. |
| `clearSelection`  | `(): void`                        | Clear selected date or range. Does **not** change `viewDate`.                                                               |
| `abortRangeDraft` | `(): void`                        | Discard an in-progress range draft; `selectedRange` reverts to the last committed value.                                    |
| `moveFocus`       | `(dir: FocusMoveDirection): void` | Programmatically move keyboard focus. Useful for custom key handling outside the directive.                                 |
| `isDateDisabled`  | `(date: Date): boolean`           | Query whether a date is matched by the current `DisabledInput`.                                                             |

#### Read-only signals

| Signal                              | Type                      | Description                                                                                                                                        |
| ----------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `monthGrids`                        | `Signal<CalendarDay[][]>` | N arrays of exactly 42 cells each (I3 invariant). Recomputes reactively on any state change.                                                       |
| `selectedDate`                      | `Signal<Date \| null>`    | Single-mode selection.                                                                                                                             |
| `selectedRange`                     | `Signal<DateRange>`       | Committed range (`{ start, end }`). Never mutated during a draft.                                                                                  |
| `isDraftActive`                     | `Signal<boolean>`         | True while range first endpoint is picked but second is not.                                                                                       |
| `draftStart`                        | `Signal<Date \| null>`    | The pending range start while `isDraftActive` is true.                                                                                             |
| `focusedDate`                       | `Signal<Date \| null>`    | Current keyboard focus cell. Also used as live preview end during a range draft.                                                                   |
| `minDate` / `maxDate`               | `Signal<Date \| null>`    | Current bounds (0.6.0); `null` = unbounded.                                                                                                        |
| `canGoPrevMonth` / `canGoNextMonth` | `Signal<boolean>`         | False when the adjacent month is entirely outside the bounds — use to disable nav buttons. `prevMonth()`/`nextMonth()` themselves are not blocked. |

---

### `GranularityGridDirective`

Selector: `[sanringGranularityGrid]` — Export as: `sanringGranularityGrid`

Mount this on any focusable container element when rendering month, quarter, or year period cells. It provisions a `GranularityPickerEngine` instance and wires keyboard events to it.

### `GranularityPickerEngine`

Month/quarter/year period-selection engine. It is the period-granularity sibling of `CalendarEngine`; it does not accept `day` because day/date selection is handled by `CalendarEngine`.

#### Configuration methods

| Method                     | Signature                                           | Description                                                                                     |
| -------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `setSelectionGranularity`  | `('month' \| 'quarter' \| 'year'): void`            | Switch selectable period unit; resets all selection state.                                      |
| `setViewDate`              | `(date: Date): void`                                | Jump the period grid to the year/window containing the date. Invalid input falls back to today. |
| `nextYear` / `prevYear`    | `(): void`                                          | Shift the period grid window by one calendar/fiscal year.                                       |
| `setSelectionMode`         | `('single' \| 'range' \| 'multi'): void`            | Switch mode; resets all selection state.                                                        |
| `setYearsToDisplay`        | `(n: number): void`                                 | Year granularity only: set sliding window size, minimum 1.                                      |
| `setGridColumns`           | `(n: number): void`                                 | Up/down keyboard focus step size; keep this in sync with your rendered CSS grid.                |
| `setDisabled`              | `(input: DisabledInput \| undefined): void`         | Set disabled-period matchers. Existing conflicting selections are cleared immediately.          |
| `setRangePeriodCountLimit` | `(limit: RangePeriodCountLimit \| undefined): void` | Optional inclusive min/max count for month/quarter/year range selections.                       |

#### Action methods

Same state-machine surface as `CalendarEngine`: `selectDate`, `setSelectedDate`, `setSelectedRange`, `setSelectedDates`, `removeDate`, `clearSelection`, `abortRangeDraft`, `moveFocus`, and `isDateDisabled`. Dates passed to period selection act as anchors for the selected month, quarter, or year.

#### Read-only signals

| Signal             | Type                        | Description                                                                 |
| ------------------ | --------------------------- | --------------------------------------------------------------------------- |
| `granularityGrids` | `Signal<GranularityCell[]>` | Cells for the active period granularity: 12 months, 4 quarters, or N years. |
| `selectedDate`     | `Signal<Date \| null>`      | Single-mode period selection.                                               |
| `selectedRange`    | `Signal<DateRange>`         | Committed period range.                                                     |
| `selectedDates`    | `Signal<Date[]>`            | Multi-mode period selections.                                               |
| `isDraftActive`    | `Signal<boolean>`           | True while range first endpoint is picked but second is not.                |
| `draftStart`       | `Signal<Date \| null>`      | The pending range start while `isDraftActive` is true.                      |
| `focusedDate`      | `Signal<Date \| null>`      | Current keyboard focus period anchor.                                       |

---

### DI tokens

#### `CALENDAR_LOCALE`

```ts
const CALENDAR_LOCALE: InjectionToken<CalendarLocale>;
```

**No default factory** — Angular throws if you omit this provider. Provide it at app or component level.

#### `CALENDAR_TODAY`

```ts
const CALENDAR_TODAY: InjectionToken<() => Date>;
```

Default factory: `() => new Date()`. Override to inject a fixed timestamp for SSR consistency:

```ts
{ provide: CALENDAR_TODAY, useValue: () => serverRenderedAt }
```

---

### Types

```ts
interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean; // false for overflow cells from adjacent months
  isToday: boolean;
  isSelected: boolean; // endpoint in range mode
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean; // strictly between start and end (endpoints excluded); also reflects draft preview
  isDisabled: boolean; // I2: isSelected && isDisabled is always false
  isFocused: boolean;
}

interface CalendarLocale {
  weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday
  weekdayLabels: readonly string[]; // length 7, indexed by Date.getDay()
  monthLabels: readonly string[]; // length 12, index 0 = January
  dateFnsLocale?: Locale; // optional date-fns Locale object
}

interface DateRange {
  start: Date | null;
  end: Date | null;
}

interface DateInterval {
  from: Date;
  to: Date;
}

type DateMatcher = Date | Date[] | DateInterval | ((date: Date) => boolean);
type DisabledInput = DateMatcher | DateMatcher[]; // OR-combined

type Granularity = 'day' | 'month' | 'quarter' | 'year';
type DayGranularity = 'day';
type PeriodGranularity = 'month' | 'quarter' | 'year';
type GranularityEngineKind = 'calendar' | 'period';

type FocusMoveDirection = 'up' | 'down' | 'left' | 'right' | 'home' | 'end' | 'pageup' | 'pagedown';
```

---

## Out of scope (permanent)

These are not deferred features — they are outside the engine's service boundary by design:

- Non-Gregorian calendars (lunar, Islamic, Buddhist, ...)
- Locale-aware date string parsing or formatting (month names, locale-specific orders). The engines' input/output is always `Date` objects; since 0.6.0 the standalone, numeric-only `formatDateText()` / `parseDateText()` helpers exist for typed date fields (decision 2026-12-07), but the engines themselves never parse strings.
- Timezone offset calculation / UTC coercion
- Decade view
- Built-in popover / overlay / dropdown chrome
- Built-in "can't select past" / business-day rules. `setMinDate()` / `setMaxDate()` (0.6.0) are an explicit opt-in window with no default — the engine still has no built-in bound of its own; express everything else via `DisabledInput`.
- Hover / transition state tracking (pure CSS concern)
- SSR hydration detection or delay compensation

## Workspace layout

```
projects/
  date-picker-core/    publishable library  (ng-packagr → dist/date-picker-core)
  date-picker/         publishable library  (ng-packagr → dist/date-picker)
  docs/                Tailwind docs site   (ng serve docs → localhost:4400)
```

## Development

```bash
ng serve docs                     # docs site with live reload
ng build date-picker-core              # build library → dist/date-picker-core
ng test date-picker-core --no-watch    # unit tests + axe-core WAI-ARIA gate (see `npm test`)
ng lint                           # ESLint
npm run format                    # Prettier write
npm run format:check              # Prettier check
```

## Docs

- Business rules (source of truth): `.claude/constitutions/date-picker.md`
- Product/technical spec (engine): `.claude/prds/date-picker.md`
- Composed widget (npm install + copy-mode consumption): [`projects/date-picker/README.md`](./projects/date-picker/README.md), spec at `.claude/prds/date-picker-widget.md`
