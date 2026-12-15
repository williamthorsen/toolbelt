import { countEpochDays, parseDay } from '../internal/calendarDays.ts';

/**
 * Counts the days from 1970-01-01 to a `YYYY-MM-DD` day of the proleptic Gregorian calendar, negative before it,
 * independent of any time zone, so that the days between two days are a subtraction.
 *
 * @example
 * countDaysSinceEpoch('1970-01-02'); // 1
 * countDaysSinceEpoch('2026-12-25') - countDaysSinceEpoch('2026-12-14'); // 11
 *
 * @category DateTime
 * @experimental
 * @stage proposed
 * @throws A `RangeError` if `dayKey` is not a valid `YYYY-MM-DD` date, such as `2025-02-30`.
 */
export function countDaysSinceEpoch(dayKey: string): number {
  return countEpochDays(parseDay(dayKey, 'dayKey'));
}
