import { describe, expect, it } from 'vitest';

import { countDaysSinceEpoch } from '../countDaysSinceEpoch.ts';

describe(countDaysSinceEpoch, () => {
  it('counts 1970-01-01 as zero and earlier days as negative', () => {
    expect(countDaysSinceEpoch('1970-01-01')).toBe(0);
    expect(countDaysSinceEpoch('1970-01-02')).toBe(1);
    expect(countDaysSinceEpoch('1969-12-31')).toBe(-1);
  });

  it('agrees with the UTC day of a Date', () => {
    expect(countDaysSinceEpoch('2026-12-14')).toBe(Date.UTC(2026, 11, 14) / 86_400_000);
    expect(countDaysSinceEpoch('1601-03-01')).toBe(Date.UTC(1601, 2, 1) / 86_400_000);
  });

  it.each([
    { startDay: '2024-01-31', endDay: '2024-02-01', expected: 1 },
    { startDay: '2024-02-28', endDay: '2024-03-01', expected: 2 },
    { startDay: '2023-02-28', endDay: '2023-03-01', expected: 1 },
    { startDay: '1900-02-28', endDay: '1900-03-01', expected: 1 },
    { startDay: '2000-02-28', endDay: '2000-03-01', expected: 2 },
    { startDay: '2026-12-31', endDay: '2027-01-01', expected: 1 },
    { startDay: '2028-01-01', endDay: '2029-01-01', expected: 366 },
  ])('counts $expected days from $startDay to $endDay', ({ startDay, endDay, expected }) => {
    expect(countDaysSinceEpoch(endDay) - countDaysSinceEpoch(startDay)).toBe(expected);
  });

  it.each(['2026-1-05', '2026-12-13T00:00Z', '', '20261213'])('rejects the malformed key %j', (dayKey) => {
    expect(() => countDaysSinceEpoch(dayKey)).toThrow(RangeError);
  });

  it.each(['2025-02-30', '2027-02-29', '1900-02-29', '2026-13-01', '2026-00-10', '2026-04-31', '2026-05-00'])(
    'rejects the impossible date %s',
    (dayKey) => {
      expect(() => countDaysSinceEpoch(dayKey)).toThrow(RangeError);
    },
  );
});
