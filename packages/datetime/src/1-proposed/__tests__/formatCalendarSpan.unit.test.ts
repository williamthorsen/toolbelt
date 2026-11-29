import { describe, expect, it } from 'vitest';

import { formatCalendarSpan } from '../formatCalendarSpan.ts';

describe(formatCalendarSpan, () => {
  it.each([
    { span: { years: 1, months: 2, days: 5 }, expected: '1 year, 2 months, 5 days' },
    { span: { years: 2, months: 1, days: 1 }, expected: '2 years, 1 month, 1 day' },
    { span: { years: 1, months: 0, days: 3 }, expected: '1 year, 3 days' },
    { span: { years: 0, months: 11, days: 0 }, expected: '11 months' },
    { span: { years: 0, months: 0, days: 1 }, expected: '1 day' },
    { span: { years: 10, months: 0, days: 0 }, expected: '10 years' },
  ])('renders $span as $expected', ({ span, expected }) => {
    expect(formatCalendarSpan(span)).toBe(expected);
  });

  it('renders an empty span as zero days', () => {
    expect(formatCalendarSpan({ years: 0, months: 0, days: 0 })).toBe('0 days');
  });

  it.each([
    { span: { years: -1, months: 0, days: 0 } },
    { span: { years: 0, months: 1.5, days: 0 } },
    { span: { years: 0, months: 0, days: Number.NaN } },
    { span: { years: 0, months: 0, days: Infinity } },
  ])('rejects $span', ({ span }) => {
    expect(() => formatCalendarSpan(span)).toThrow(RangeError);
  });
});
