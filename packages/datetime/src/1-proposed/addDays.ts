import { buildCalendarDay, countEpochDays, parseDay } from '../internal/calendarDays.ts';

const MAX_YEAR = 9999;

/**
 * Returns the `YYYY-MM-DD` day `count` days after `dayKey` in the proleptic Gregorian calendar, or before it when
 * `count` is negative, independent of any time zone.
 *
 * @example
 * addDays('2024-02-28', 1); // '2024-02-29'
 * addDays('2027-01-01', -1); // '2026-12-31'
 *
 * @category DateTime
 * @experimental
 * @stage proposed
 * @throws A `RangeError` if `dayKey` is not a valid `YYYY-MM-DD` date, if `count` is not a safe integer, or if the
 * result falls outside the years 0000 to 9999, which a `YYYY-MM-DD` day cannot express.
 */
export function addDays(dayKey: string, count: number): string {
  const start = parseDay(dayKey, 'dayKey');
  if (!Number.isSafeInteger(count)) {
    throw new RangeError(`count must be a safe integer, but was ${count}.`);
  }

  const { year, month, day } = buildCalendarDay(countEpochDays(start) + count);
  if (year < 0 || year > MAX_YEAR) {
    throw new RangeError(`Adding ${count} days to ${dayKey} leaves the years 0000 to 9999.`);
  }

  return `${formatDigits(year, 4)}-${formatDigits(month, 2)}-${formatDigits(day, 2)}`;
}

// region | Helpers

/**
 * Formats a non-negative integer with leading zeros to a fixed width.
 */
function formatDigits(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

// endregion | Helpers
