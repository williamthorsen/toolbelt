const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/u;
const THIRTY_DAY_MONTHS: ReadonlySet<number> = new Set([4, 6, 9, 11]);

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

interface CalendarDay {
  year: number;
  month: number;
  day: number;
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

/**
 * Returns the number of days in a month of the proleptic Gregorian calendar.
 */
function countDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return THIRTY_DAY_MONTHS.has(month) ? 30 : 31;
}

/**
 * Counts the days from 1970-01-01 to the given day, negative before it, by integer arithmetic on the proleptic
 * Gregorian calendar. Each 400-year era is 146,097 days, and counting each year from March puts the leap day last.
 */
function countEpochDays({ year, month, day }: CalendarDay): number {
  const marchYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(marchYear / 400);
  const yearOfEra = marchYear - era * 400;
  const monthFromMarch = (month + 9) % 12;
  const dayOfYear = Math.floor((153 * monthFromMarch + 2) / 5) + day - 1;
  const dayOfEra = yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;

  return era * 146_097 + dayOfEra - 719_468;
}

/**
 * Reports whether a year of the proleptic Gregorian calendar has a February 29.
 */
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Parses a `YYYY-MM-DD` day, rejecting a string of another form or one that names a date the calendar lacks.
 */
function parseDay(value: string, name: string): CalendarDay {
  const match = DAY_PATTERN.exec(value);
  const [, yearDigits = '', monthDigits = '', dayDigits = ''] = match ?? [];
  const year = Number(yearDigits);
  const month = Number(monthDigits);
  const day = Number(dayDigits);

  if (match === null || month < 1 || month > 12 || day < 1 || day > countDaysInMonth(year, month)) {
    throw new RangeError(`${name} must be a valid YYYY-MM-DD date, but was ${JSON.stringify(value)}.`);
  }

  return { year, month, day };
}

// endregion | Helpers
