import type { CalendarLocale, Day } from './calendar.types';

/**
 * Opt-in CalendarLocale presets.
 *
 * These do NOT change the CALENDAR_LOCALE token's Zero-default (I4 / Decision 7):
 * the token still has no default factory and nothing here is provided
 * automatically. A consumer has to pick one explicitly, e.g.
 * `{ provide: CALENDAR_LOCALE, useValue: CALENDAR_LOCALE_ZH_HANT_TW }`
 * or `engine.setLocale(calendarLocaleFor('en'))`.
 *
 * Presets are frozen so a shared constant can't be mutated by one picker and
 * leak into every other picker on the page — derive variants with
 * `withWeekStartsOn()` instead.
 */

/**
 * Traditional Chinese (Taiwan). Week starts on Sunday (0), matching the
 * common Taiwanese wall-calendar convention. Weekday labels are the single
 * characters used in calendar column headers (日一二三四五六); month labels
 * are numeric (1月 … 12月).
 */
export const CALENDAR_LOCALE_ZH_HANT_TW: CalendarLocale = Object.freeze({
  weekStartsOn: 0,
  weekdayLabels: Object.freeze(['日', '一', '二', '三', '四', '五', '六']),
  monthLabels: Object.freeze([
    '1月',
    '2月',
    '3月',
    '4月',
    '5月',
    '6月',
    '7月',
    '8月',
    '9月',
    '10月',
    '11月',
    '12月',
  ]),
});

/**
 * English. Week starts on Sunday (0), the en-US convention — use
 * `withWeekStartsOn(CALENDAR_LOCALE_EN, 1)` for en-GB / ISO-8601 Monday weeks.
 *
 * Label choice (documented on purpose): weekday labels are the 3-letter short
 * forms (Sun … Sat) because they sit in narrow 7-column grid headers, while
 * month labels are the FULL names (January … December) because CalendarLocale's
 * monthLabels are typically rendered as a header caption / select option
 * ("January 2026"), where the full name reads better and is what screen
 * readers announce.
 */
export const CALENDAR_LOCALE_EN: CalendarLocale = Object.freeze({
  weekStartsOn: 0,
  weekdayLabels: Object.freeze(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']),
  monthLabels: Object.freeze([
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]),
});

/**
 * Resolves a BCP 47 language tag to one of the built-in presets.
 *
 * - `zh-Hant`, `zh-Hant-*`, `zh-TW`, `zh-HK`, `zh-MO` → CALENDAR_LOCALE_ZH_HANT_TW
 * - `en`, `en-*` → CALENDAR_LOCALE_EN
 * - anything else (including bare `zh`, `zh-Hans`, `zh-CN`) → `null`
 *
 * Matching is case-insensitive and accepts `_` as a separator (`zh_TW`).
 * Unknown tags deliberately return `null` instead of falling back to some
 * preset: silently picking a language would be exactly the hidden default
 * CALENDAR_LOCALE's Zero-default rule (I4) forbids — the caller decides the
 * fallback (`calendarLocaleFor(tag) ?? CALENDAR_LOCALE_EN`).
 */
export function calendarLocaleFor(tag: string): CalendarLocale | null {
  const parts = tag.trim().replace(/_/g, '-').toLowerCase().split('-').filter(Boolean);
  const [language, ...rest] = parts;

  if (language === 'en') {
    return CALENDAR_LOCALE_EN;
  }
  if (language === 'zh') {
    if (rest.includes('hans')) {
      return null;
    }
    if (rest.includes('hant') || rest.some((p) => p === 'tw' || p === 'hk' || p === 'mo')) {
      return CALENDAR_LOCALE_ZH_HANT_TW;
    }
  }
  return null;
}

/**
 * Returns a copy of `locale` with a different week start (0 = Sunday … 6 = Saturday).
 * The input locale (often a frozen preset) is never mutated. Out-of-range or
 * non-integer values throw — a wrong week start silently shifts every grid
 * column, which is worse than failing fast.
 */
export function withWeekStartsOn(locale: CalendarLocale, weekStartsOn: Day): CalendarLocale {
  if (!Number.isInteger(weekStartsOn) || weekStartsOn < 0 || weekStartsOn > 6) {
    throw new RangeError(`weekStartsOn must be an integer 0–6, got ${String(weekStartsOn)}`);
  }
  return Object.freeze({ ...locale, weekStartsOn });
}
