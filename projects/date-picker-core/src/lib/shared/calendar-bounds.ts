import { startOfDay } from 'date-fns/startOfDay';

/**
 * Is `date` inside the inclusive [min, max] day window?
 *
 * Day-granularity, same as the DisabledInput matchers: time-of-day on any of
 * the three arguments is ignored (a `max` of 2026-03-10 23:59 and one of
 * 2026-03-10 00:00 mean the same thing). A `null`/`undefined` bound is
 * unbounded on that side — with both bounds absent every date is in range
 * (Zero-default, mirrors I4 / constitution §9 "Zero Opinion").
 *
 * If `min` is after `max` nothing is in range; this is not normalized (unlike
 * a reversed DateInterval) because a crossed min/max is almost always a
 * consumer bug that should surface as "nothing selectable", not be guessed at.
 */
export function isWithinBounds(
  date: Date,
  min: Date | null | undefined,
  max: Date | null | undefined,
): boolean {
  const day = startOfDay(date).getTime();
  if (min != null && day < startOfDay(min).getTime()) {
    return false;
  }
  if (max != null && day > startOfDay(max).getTime()) {
    return false;
  }
  return true;
}

/**
 * Clamps `date` into the inclusive [min, max] day window. Returns `date` itself
 * (same reference) when already inside; otherwise returns the violated bound,
 * normalized to midnight. With min after max, `min` wins (deterministic, and
 * the caller's isDateDisabled() will still report the result as disabled).
 */
export function clampToBounds(
  date: Date,
  min: Date | null | undefined,
  max: Date | null | undefined,
): Date {
  const day = startOfDay(date).getTime();
  if (min != null && day < startOfDay(min).getTime()) {
    return startOfDay(min);
  }
  if (max != null && day > startOfDay(max).getTime()) {
    return startOfDay(max);
  }
  return date;
}
