import { describe, expect, it } from 'vitest';

import { measureCalendarSpan } from '../measureCalendarSpan.ts';

describe(measureCalendarSpan, () => {
  describe('breakdown', () => {
    it.each([
      { startDay: '2024-05-10', endDay: '2024-05-10', expected: { years: 0, months: 0, days: 0 } },
      { startDay: '2024-05-10', endDay: '2024-05-25', expected: { years: 0, months: 0, days: 15 } },
      { startDay: '2024-05-10', endDay: '2024-06-10', expected: { years: 0, months: 1, days: 0 } },
      { startDay: '2024-05-10', endDay: '2024-06-09', expected: { years: 0, months: 0, days: 30 } },
      { startDay: '2024-01-15', endDay: '2025-01-15', expected: { years: 1, months: 0, days: 0 } },
      { startDay: '2024-01-15', endDay: '2025-03-20', expected: { years: 1, months: 2, days: 5 } },
      { startDay: '2020-03-01', endDay: '2026-02-28', expected: { years: 5, months: 11, days: 27 } },
    ])('measures $startDay to $endDay', ({ startDay, endDay, expected }) => {
      expect(measureCalendarSpan(startDay, endDay)).toStrictEqual(expected);
    });

    it.each([
      { startDay: '2024-12-20', endDay: '2025-01-05', expected: { years: 0, months: 0, days: 16 } },
      { startDay: '2024-11-30', endDay: '2025-01-30', expected: { years: 0, months: 2, days: 0 } },
    ])('measures across a year boundary from $startDay to $endDay', ({ startDay, endDay, expected }) => {
      expect(measureCalendarSpan(startDay, endDay)).toStrictEqual(expected);
    });
  });

  describe('month-end clamping', () => {
    it.each([
      { startDay: '2024-01-31', endDay: '2024-02-29', expected: { years: 0, months: 1, days: 0 } },
      { startDay: '2023-01-31', endDay: '2023-02-28', expected: { years: 0, months: 1, days: 0 } },
      { startDay: '2024-01-31', endDay: '2024-03-01', expected: { years: 0, months: 1, days: 1 } },
      { startDay: '2024-01-31', endDay: '2024-03-30', expected: { years: 0, months: 1, days: 30 } },
      { startDay: '2024-01-31', endDay: '2024-03-31', expected: { years: 0, months: 2, days: 0 } },
      { startDay: '2024-03-31', endDay: '2024-04-30', expected: { years: 0, months: 1, days: 0 } },
      { startDay: '2024-01-29', endDay: '2024-02-28', expected: { years: 0, months: 0, days: 30 } },
      { startDay: '2024-01-31', endDay: '2025-03-05', expected: { years: 1, months: 1, days: 5 } },
    ])('measures $startDay to $endDay', ({ startDay, endDay, expected }) => {
      expect(measureCalendarSpan(startDay, endDay)).toStrictEqual(expected);
    });
  });

  describe('leap days', () => {
    it.each([
      { startDay: '2024-02-29', endDay: '2025-02-28', expected: { years: 1, months: 0, days: 0 } },
      { startDay: '2024-02-29', endDay: '2028-02-29', expected: { years: 4, months: 0, days: 0 } },
      { startDay: '2024-02-28', endDay: '2024-03-01', expected: { years: 0, months: 0, days: 2 } },
      { startDay: '2023-02-28', endDay: '2023-03-01', expected: { years: 0, months: 0, days: 1 } },
      { startDay: '1900-02-28', endDay: '1900-03-01', expected: { years: 0, months: 0, days: 1 } },
      { startDay: '2000-02-28', endDay: '2000-03-01', expected: { years: 0, months: 0, days: 2 } },
    ])('measures $startDay to $endDay', ({ startDay, endDay, expected }) => {
      expect(measureCalendarSpan(startDay, endDay)).toStrictEqual(expected);
    });

    it('adds years and months in one step, clamping the day once', () => {
      // Adding 1 year and then 1 month to 2024-02-29 would reach 2025-03-28 and leave 1 day; adding 13 months
      // reaches 2025-03-29 directly.
      expect(measureCalendarSpan('2024-02-29', '2025-03-29')).toStrictEqual({ years: 1, months: 1, days: 0 });
    });
  });

  it('measures days in the first century without mapping them onto the 1900s', () => {
    expect(measureCalendarSpan('0004-02-28', '0004-03-01')).toStrictEqual({ years: 0, months: 0, days: 2 });
  });

  describe('validation', () => {
    it.each(['2024-1-05', '24-01-05', '2024/01/05', '2024-01-05T00:00', ' 2024-01-05', ''])(
      'rejects %j as malformed',
      (day) => {
        expect(() => measureCalendarSpan(day, '2030-01-01')).toThrow(RangeError);
        expect(() => measureCalendarSpan('2000-01-01', day)).toThrow(RangeError);
      },
    );

    it.each(['2023-02-29', '2024-13-01', '2024-00-10', '2024-04-31', '2024-01-00', '2024-01-32'])(
      'rejects the impossible date %s',
      (day) => {
        expect(() => measureCalendarSpan(day, '2030-01-01')).toThrow(RangeError);
      },
    );

    it('names the offending argument', () => {
      expect(() => measureCalendarSpan('2024-01-01', '2024-02-30')).toThrow(/^endDay must be a valid/u);
    });

    it('rejects an endDay before startDay', () => {
      expect(() => measureCalendarSpan('2024-05-10', '2024-05-09')).toThrow(RangeError);
    });
  });
});
