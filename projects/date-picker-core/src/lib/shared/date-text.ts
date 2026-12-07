import { isDisabledByAny } from './calendar-disabled';
import { isWithinBounds } from './calendar-bounds';
import type { DisabledInput } from './calendar.types';

/**
 * Text formatting / parsing helpers for a typed date field (e.g. an MD3
 * "docked" date picker's text input). Pure functions — no DOM, no Angular,
 * no locale guessing, no timezone conversion: every Date produced or consumed
 * is a local-time calendar day at midnight (constitution §1 local-timezone
 * trust principle).
 *
 * Supported pattern tokens (anything else in the pattern is a literal that
 * must appear verbatim in the text):
 *
 * | Token  | Format output       | Parse input                                  |
 * | ------ | ------------------- | -------------------------------------------- |
 * | `yyyy` | 4-digit year        | exactly 4 digits                             |
 * | `MM`   | 2-digit month (03)  | 1 or 2 digits (`3` and `03` both accepted)   |
 * | `M`    | month (3)           | 1 or 2 digits                                |
 * | `dd`   | 2-digit day (07)    | 1 or 2 digits (`7` and `07` both accepted)   |
 * | `d`    | day (7)             | 1 or 2 digits                                |
 *
 * Leniency (documented on purpose): with the default `yyyy/MM/dd`, typing
 * `2026/2/3` parses to 2026-02-03 — people rarely type the zero padding. The
 * one exception: when two numeric tokens touch with no literal between them
 * (`yyyyMMdd`), `MM`/`dd` require exactly 2 digits, otherwise `2026123` would
 * be ambiguous.
 */

/** Default text pattern for date fields. */
export const DEFAULT_DATE_TEXT_PATTERN = 'yyyy/MM/dd';

/** Why `parseDateText()` rejected the text (`null` = accepted or empty). */
export type DateTextParseError = 'invalid' | 'min' | 'max' | 'disabled';

export interface DateTextParseOptions {
  /** Inclusive lower bound (day granularity). Earlier dates → `error: 'min'`. */
  min?: Date | null;
  /** Inclusive upper bound (day granularity). Later dates → `error: 'max'`. */
  max?: Date | null;
  /** Same matcher contract as CalendarEngine.setDisabled(). A hit → `error: 'disabled'`. */
  disabled?: DisabledInput;
}

/**
 * Parse result. Invariant: `date !== null` if and only if `error === null` and
 * the text was non-empty — a rejected value never leaks out as a Date, so a
 * caller can bind `result.date` straight to a form value.
 */
export interface DateTextParseResult {
  date: Date | null;
  error: DateTextParseError | null;
}

type PatternPart =
  | { kind: 'literal'; text: string }
  | { kind: 'year' }
  | { kind: 'month'; pad: boolean }
  | { kind: 'day'; pad: boolean };

const TOKEN_RE = /yyyy|MM|M|dd|d/g;

function tokenize(pattern: string): PatternPart[] {
  const parts: PatternPart[] = [];
  let last = 0;
  for (const match of pattern.matchAll(TOKEN_RE)) {
    const index = match.index;
    if (index > last) {
      parts.push({ kind: 'literal', text: pattern.slice(last, index) });
    }
    switch (match[0]) {
      case 'yyyy':
        parts.push({ kind: 'year' });
        break;
      case 'MM':
        parts.push({ kind: 'month', pad: true });
        break;
      case 'M':
        parts.push({ kind: 'month', pad: false });
        break;
      case 'dd':
        parts.push({ kind: 'day', pad: true });
        break;
      default:
        parts.push({ kind: 'day', pad: false });
    }
    last = index + match[0].length;
  }
  if (last < pattern.length) {
    parts.push({ kind: 'literal', text: pattern.slice(last) });
  }
  return parts;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Formats a Date with the given token pattern. `null`, `undefined` and
 * Invalid Date all format to `''` (an empty field), so this can be bound
 * directly to an input's value.
 */
export function formatDateText(
  date: Date | null | undefined,
  pattern: string = DEFAULT_DATE_TEXT_PATTERN,
): string {
  if (date == null || Number.isNaN(date.getTime())) {
    return '';
  }
  return tokenize(pattern)
    .map((part) => {
      switch (part.kind) {
        case 'literal':
          return part.text;
        case 'year':
          return String(date.getFullYear()).padStart(4, '0');
        case 'month':
          return part.pad ? pad2(date.getMonth() + 1) : String(date.getMonth() + 1);
        case 'day':
          return part.pad ? pad2(date.getDate()) : String(date.getDate());
      }
    })
    .join('');
}

/**
 * Parses typed text with the given token pattern, then validates it against
 * the optional bounds / disabled matchers.
 *
 * - Empty / whitespace-only text → `{ date: null, error: null }` (an empty
 *   field is not an error here; "required" is the form's job).
 * - Text not matching the pattern, or an impossible date (2026/02/30,
 *   2026/13/01) → `'invalid'`.
 * - Earlier than `min` → `'min'`; later than `max` → `'max'`; hits `disabled`
 *   → `'disabled'` (checked in that order).
 *
 * Leading/trailing whitespace is ignored. The pattern must contain `yyyy`,
 * an `M`/`MM` and a `d`/`dd` token exactly once each; any other pattern throws
 * (a programming error, not a user-input error).
 */
export function parseDateText(
  text: string | null | undefined,
  pattern: string = DEFAULT_DATE_TEXT_PATTERN,
  options: DateTextParseOptions = {},
): DateTextParseResult {
  const parts = tokenize(pattern);
  const count = (kind: PatternPart['kind']) => parts.filter((p) => p.kind === kind).length;
  if (count('year') !== 1 || count('month') !== 1 || count('day') !== 1) {
    throw new Error(
      `Unsupported date text pattern "${pattern}": needs exactly one yyyy, one M/MM and one d/dd`,
    );
  }

  const trimmed = (text ?? '').trim();
  if (trimmed === '') {
    return { date: null, error: null };
  }

  const isNumeric = (part: PatternPart | undefined) =>
    part !== undefined && part.kind !== 'literal';
  const order: PatternPart['kind'][] = [];
  const source = parts
    .map((part, i) => {
      if (part.kind === 'literal') {
        return escapeRegExp(part.text);
      }
      order.push(part.kind);
      if (part.kind === 'year') {
        return '(\\d{4})';
      }
      const touchesNumeric = isNumeric(parts[i - 1]) || isNumeric(parts[i + 1]);
      return part.pad && touchesNumeric ? '(\\d{2})' : '(\\d{1,2})';
    })
    .join('');

  const match = new RegExp(`^${source}$`).exec(trimmed);
  if (match === null) {
    return { date: null, error: 'invalid' };
  }

  const value = (kind: PatternPart['kind']) => Number(match[order.indexOf(kind) + 1]);
  const year = value('year');
  const month = value('month');
  const day = value('day');

  // setFullYear() (not the Date constructor) so years 0–99 aren't mapped to
  // 1900–1999. Neither rejects overflow (2026-02-30 → 2026-03-02), so check
  // every component round-trips.
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return { date: null, error: 'invalid' };
  }

  if (!isWithinBounds(date, options.min, null)) {
    return { date: null, error: 'min' };
  }
  if (!isWithinBounds(date, null, options.max)) {
    return { date: null, error: 'max' };
  }
  if (options.disabled !== undefined && isDisabledByAny(date, options.disabled)) {
    return { date: null, error: 'disabled' };
  }
  return { date, error: null };
}
