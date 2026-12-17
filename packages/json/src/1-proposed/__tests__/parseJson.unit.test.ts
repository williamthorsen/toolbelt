import { describe, expect, expectTypeOf, it } from 'vitest';

import { parseJson } from '../parseJson.ts';

describe(parseJson, () => {
  it.each([
    { text: '{"a":1,"b":[true,null]}', expected: { a: 1, b: [true, null] } },
    { text: '[1,"two"]', expected: [1, 'two'] },
    { text: '"text"', expected: 'text' },
    { text: '42', expected: 42 },
    { text: 'null', expected: null },
  ])('parses $text', ({ text, expected }) => {
    expect(parseJson(text)).toStrictEqual(expected);
  });

  it('throws the SyntaxError that JSON.parse throws for invalid input', () => {
    const text = '{"a":';
    const expected = captureError(() => JSON.parse(text));

    expect(() => parseJson(text)).toThrow(SyntaxError);
    expect(() => parseJson(text)).toThrow(expected.message);
  });

  it('returns unknown', () => {
    expectTypeOf(parseJson).returns.toEqualTypeOf<unknown>();
  });
});

// region | Helpers

function captureError(callback: () => unknown): Error {
  try {
    callback();
  } catch (error) {
    if (error instanceof Error) return error;
  }
  throw new Error('Expected the callback to throw an Error');
}

// endregion | Helpers
