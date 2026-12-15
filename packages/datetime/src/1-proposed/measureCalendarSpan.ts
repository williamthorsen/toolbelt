import { type CalendarDay, countDaysInMonth, countEpochDays, parseDay } from '../internal/calendarDays.ts';

/**
 * Measures the span from `startDay` to `endDay`, both `YYYY-MM-DD` days in the proleptic Gregorian calendar, as the
 * most whole years, then whole months, that fit, followed by the remaining days. A month added to a day past the end
 * of the target month lands on that month's last day, as `Temporal.PlainDate.add` does with `overflow: 'constrain'`,
 * so 2024-01-31 to 2024-02-29 is one month. Years and months are added to `startDay` in a single step, as Temporal
 * adds them. This differs from `Temporal.PlainDate.until`, which does not count a month that clamping alone
 * completes: It measures 2002-12-31 to 2003-02-28 as 1 month and 28 days.
 *
 * @example
 * measureCalendarSpan('2024-01-15', '2025-03-20'); // { years: 1, months: 2, days: 5 }
 * measureCalendarSpan('2024-01-31', '2024-03-01'); // { years: 0, months: 1, days: 1 }
 *
 * @category DateTime
 * @experimental
 * @stage proposed
 * @throws A `RangeError` if either day is not a valid `YYYY-MM-DD` date, or if `endDay` is before `startDay`.
 */
export function measureCalendarSpan(startDay: string, endDay: string): CalendarSpan {
  const start = parseDay(startDay, 'startDay');
  const end = parseDay(endDay, 'endDay');
  const endEpochDay = countEpochDays(end);

  if (endEpochDay < countEpochDays(start)) {
    throw new RangeError(`endDay must not be before startDay, but ${endDay} is before ${startDay}.`);
  }

  let totalMonths = (end.year - start.year) * 12 + (end.month - start.month);
  let anchor = addMonths(start, totalMonths);
  if (countEpochDays(anchor) > endEpochDay) {
    totalMonths -= 1;
    anchor = addMonths(start, totalMonths);
  }

  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days: endEpochDay - countEpochDays(anchor),
  };
}

/** A span between two calendar days, in whole years, months, and days. */
export interface CalendarSpan {
  years: number;
  months: number;
  days: number;
}

// region | Helpers

/**
 * Advances a day by a non-negative number of months, clamping the day of the month to the target month's length.
 */
function addMonths(date: CalendarDay, months: number): CalendarDay {
  const monthIndex = date.month - 1 + months;
  const year = date.year + Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;

  return { year, month, day: Math.min(date.day, countDaysInMonth(year, month)) };
}

// endregion | Helpers
