import type { CalendarSpan } from './measureCalendarSpan.ts';

const UNIT_LABELS: ReadonlyArray<{ key: keyof CalendarSpan; singular: string; plural: string }> = [
  { key: 'years', singular: 'year', plural: 'years' },
  { key: 'months', singular: 'month', plural: 'months' },
  { key: 'days', singular: 'day', plural: 'days' },
];

/**
 * Renders a calendar span in English, in the form of `Intl.DurationFormat`'s long style, omitting each zero
 * component. An empty span renders as `0 days`.
 *
 * @example
 * formatCalendarSpan({ years: 1, months: 2, days: 5 }); // '1 year, 2 months, 5 days'
 * formatCalendarSpan({ years: 0, months: 1, days: 0 }); // '1 month'
 * formatCalendarSpan({ years: 0, months: 0, days: 0 }); // '0 days'
 *
 * @category DateTime
 * @experimental
 * @stage proposed
 * @throws A `RangeError` if a component is not a non-negative safe integer.
 */
export function formatCalendarSpan(span: CalendarSpan): string {
  const parts: string[] = [];

  for (const { key, singular, plural } of UNIT_LABELS) {
    const count = span[key];
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError(`${key} must be a non-negative safe integer, but was ${count}.`);
    }
    if (count > 0) {
      parts.push(`${count} ${count === 1 ? singular : plural}`);
    }
  }

  return parts.length === 0 ? '0 days' : parts.join(', ');
}
