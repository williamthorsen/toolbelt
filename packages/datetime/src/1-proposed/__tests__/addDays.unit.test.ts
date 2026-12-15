import { describe, expect, it } from 'vitest';

import { addDays } from '../addDays.ts';

describe(addDays, () => {
  it.each([
    { dayKey: '2026-01-31', count: 1, expected: '2026-02-01' },
    { dayKey: '2026-04-30', count: 1, expected: '2026-05-01' },
    { dayKey: '2024-02-28', count: 1, expected: '2024-02-29' },
    { dayKey: '2024-02-29', count: 1, expected: '2024-03-01' },
    { dayKey: '2027-02-28', count: 1, expected: '2027-03-01' },
    { dayKey: '1900-02-28', count: 1, expected: '1900-03-01' },
    { dayKey: '2100-02-28', count: 1, expected: '2100-03-01' },
    { dayKey: '2000-02-28', count: 1, expected: '2000-02-29' },
    { dayKey: '2026-12-25', count: 7, expected: '2027-01-01' },
    { dayKey: '2028-01-01', count: 366, expected: '2029-01-01' },
  ])('adds $count to $dayKey', ({ dayKey, count, expected }) => {
    expect(addDays(dayKey, count)).toBe(expected);
  });

  it.each([
    { dayKey: '2027-01-01', count: -1, expected: '2026-12-31' },
    { dayKey: '2024-03-01', count: -1, expected: '2024-02-29' },
    { dayKey: '1970-01-01', count: -1, expected: '1969-12-31' },
    { dayKey: '2026-12-14', count: -365, expected: '2025-12-14' },
  ])('subtracts with the negative count $count from $dayKey', ({ dayKey, count, expected }) => {
    expect(addDays(dayKey, count)).toBe(expected);
  });

  it('returns the same day for a zero count', () => {
    expect(addDays('2026-12-13', 0)).toBe('2026-12-13');
  });

  it('pads the year, month, and day of an early date', () => {
    expect(addDays('0001-01-01', -1)).toBe('0000-12-31');
  });

  it.each(['2026-1-05', '2025-02-30', '2027-02-29'])('rejects the key %s', (dayKey) => {
    expect(() => addDays(dayKey, 1)).toThrow(RangeError);
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53])('rejects the count %d', (count) => {
    expect(() => addDays('2026-12-13', count)).toThrow(RangeError);
  });

  it('rejects a result outside the years 0000 to 9999', () => {
    expect(addDays('9999-12-31', 0)).toBe('9999-12-31');
    expect(() => addDays('9999-12-31', 1)).toThrow(RangeError);
    expect(addDays('0000-01-01', 0)).toBe('0000-01-01');
    expect(() => addDays('0000-01-01', -1)).toThrow(RangeError);
  });
});
