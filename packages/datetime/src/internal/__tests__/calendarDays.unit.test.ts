import { describe, expect, it } from 'vitest';

import { buildCalendarDay, type CalendarDay, countDaysInMonth, countEpochDays } from '../calendarDays.ts';

const BOUNDARY_YEARS = [0, 1600, 1900, 1970, 2000, 2100, 9999];

describe(buildCalendarDay, () => {
  it.each(BOUNDARY_YEARS)('inverts countEpochDays for every day around the year %i', (year) => {
    const first = countEpochDays({ year: Math.max(year - 1, 0), month: 1, day: 1 });
    const last = countEpochDays({ year: Math.min(year + 1, 9999), month: 12, day: 31 });
    let previous = buildCalendarDay(first - 1);

    for (let epochDays = first; epochDays <= last; epochDays += 1) {
      const current = buildCalendarDay(epochDays);
      expect(current).toStrictEqual(findNextDay(previous));
      expect(countEpochDays(current)).toBe(epochDays);
      previous = current;
    }
  });

  it('places 1970-01-01 at zero', () => {
    expect(buildCalendarDay(0)).toStrictEqual({ year: 1970, month: 1, day: 1 });
  });
});

// region | Helpers

/** Returns the calendar day after a day, from month lengths alone. */
function findNextDay({ year, month, day }: CalendarDay): CalendarDay {
  if (day < countDaysInMonth(year, month)) return { year, month, day: day + 1 };
  if (month < 12) return { year, month: month + 1, day: 1 };
  return { year: year + 1, month: 1, day: 1 };
}

// endregion | Helpers
