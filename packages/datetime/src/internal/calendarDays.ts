const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/u;
const THIRTY_DAY_MONTHS: ReadonlySet<number> = new Set([4, 6, 9, 11]);

/** A day of the proleptic Gregorian calendar, with a one-based month and day of the month. */
export interface CalendarDay {
  year: number;
  month: number;
  day: number;
}

/**
 * Converts a count of days from 1970-01-01 back to the calendar day, by the inverse of the era arithmetic in
 * `countEpochDays`.
 *
 * @internal
 */
export function buildCalendarDay(epochDays: number): CalendarDay {
  const shifted = epochDays + 719_468;
  const era = Math.floor(shifted / 146_097);
  const dayOfEra = shifted - era * 146_097;
  const yearOfEra = Math.floor(
    (dayOfEra - Math.floor(dayOfEra / 1460) + Math.floor(dayOfEra / 36_524) - Math.floor(dayOfEra / 146_096)) / 365,
  );
  const dayOfYear = dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthFromMarch = Math.floor((5 * dayOfYear + 2) / 153);
  const month = monthFromMarch < 10 ? monthFromMarch + 3 : monthFromMarch - 9;
  const marchYear = yearOfEra + era * 400;

  return {
    year: month <= 2 ? marchYear + 1 : marchYear,
    month,
    day: dayOfYear - Math.floor((153 * monthFromMarch + 2) / 5) + 1,
  };
}

/**
 * Returns the number of days in a month of the proleptic Gregorian calendar.
 *
 * @internal
 */
export function countDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return THIRTY_DAY_MONTHS.has(month) ? 30 : 31;
}

/**
 * Counts the days from 1970-01-01 to the given day, negative before it, by integer arithmetic on the proleptic
 * Gregorian calendar. Each 400-year era is 146,097 days, and counting each year from March puts the leap day last.
 *
 * @internal
 */
export function countEpochDays({ year, month, day }: CalendarDay): number {
  const marchYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(marchYear / 400);
  const yearOfEra = marchYear - era * 400;
  const monthFromMarch = (month + 9) % 12;
  const dayOfYear = Math.floor((153 * monthFromMarch + 2) / 5) + day - 1;
  const dayOfEra = yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;

  return era * 146_097 + dayOfEra - 719_468;
}

/**
 * Parses a `YYYY-MM-DD` day, throwing a `RangeError` that names the argument `name` for a string of another form or one
 * that names a date that the calendar lacks.
 *
 * @internal
 */
export function parseDay(value: string, name: string): CalendarDay {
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

// region | Helpers

/**
 * Reports whether a year of the proleptic Gregorian calendar has a February 29.
 */
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

// endregion | Helpers
