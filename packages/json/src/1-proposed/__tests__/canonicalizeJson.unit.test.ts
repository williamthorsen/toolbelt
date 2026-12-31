import { describe, expect, it } from 'vitest';

import { canonicalizeJson } from '../canonicalizeJson.ts';

const HIGHEST_BMP_CHARACTER = '\u{FFFF}';
const LINE_SEPARATOR = '\u{2028}';

describe(canonicalizeJson, () => {
  it('sorts the keys of every object at every level and keeps array order', () => {
    const value = { b: 1, a: { d: [{ f: 1, e: 2 }, 3], c: 'x' } };

    expect(canonicalizeJson(value)).toBe('{"a":{"c":"x","d":[{"e":2,"f":1},3]},"b":1}');
  });

  it('sorts integer-like keys by code unit rather than numerically', () => {
    expect(canonicalizeJson({ b: 1, '10': 2, '2': 3 })).toBe('{"10":2,"2":3,"b":1}');
  });

  it('sorts keys by UTF-16 code unit, which places a supplementary character before U+FFFF', () => {
    // U+1F600 is the surrogate pair D83D DE00, which sorts below U+FFFF although its code point is greater.
    expect(canonicalizeJson({ [HIGHEST_BMP_CHARACTER]: 1, '😀': 2 })).toBe(`{"😀":2,"${HIGHEST_BMP_CHARACTER}":1}`);
  });

  it('gives the same text for values that differ only in key order', () => {
    expect(canonicalizeJson({ x: { q: 1, p: 2 }, y: 0 })).toBe(canonicalizeJson({ y: 0, x: { p: 2, q: 1 } }));
  });

  it.each([
    { value: { a: 1, b: [true, null, 'two'] } },
    { value: [1, 'two', { a: null }] },
    { value: { a: `quote " and \\ and \n and ${LINE_SEPARATOR}` } },
    { value: { a: 1.5e300, b: -0, c: NaN, d: Infinity } },
    { value: { a: new Date(0), b: box(1), c: box('s'), d: box(false) } },
    { value: 'text' },
    { value: 42 },
    { value: null },
  ])('matches JSON.stringify for sorted input: $value', ({ value }) => {
    expect(canonicalizeJson(value)).toBe(JSON.stringify(value));
  });

  it('drops undefined, function, and symbol members, and writes them as null in arrays', () => {
    const value = { a: undefined, b: () => 1, c: Symbol('c'), d: [undefined, () => 1, Symbol('d'), 1] };

    expect(canonicalizeJson(value)).toBe('{"d":[null,null,null,1]}');
  });

  it('calls toJSON with the key under which the value is held', () => {
    const keys: string[] = [];
    const tracked = {
      toJSON(key: string) {
        keys.push(key);
        return { z: 1, y: 2 };
      },
    };

    expect(canonicalizeJson({ m: tracked, n: [tracked] })).toBe('{"m":{"y":2,"z":1},"n":[{"y":2,"z":1}]}');
    expect(keys).toStrictEqual(['m', '0']);
  });

  it('applies toJSON on a function, as JSON.stringify does', () => {
    const callable = Object.assign(() => 1, { toJSON: () => ({ z: 1, y: 2 }) });

    expect(canonicalizeJson({ a: callable })).toBe('{"a":{"y":2,"z":1}}');
    expect(canonicalizeJson(callable)).toBe('{"y":2,"z":1}');
  });

  it('writes raw JSON as its text', () => {
    expect(canonicalizeJson({ b: createRawJson('12345678901234567890'), a: 1 })).toBe(
      '{"a":1,"b":12345678901234567890}',
    );
  });

  it.each([
    { label: 'undefined', value: undefined },
    { label: 'a function', value: () => 1 },
    { label: 'a symbol', value: Symbol('s') },
  ])('throws a TypeError for $label at the root', ({ value }) => {
    expect(() => canonicalizeJson(value)).toThrow(TypeError);
  });

  it('throws a TypeError for a cycle', () => {
    const value: Record<string, unknown> = { a: 1 };
    value['self'] = { value };

    expect(() => canonicalizeJson(value)).toThrow(TypeError);
  });

  it('accepts the same object at two places that do not form a cycle', () => {
    const shared = { b: 1, a: 2 };

    expect(canonicalizeJson({ x: shared, y: [shared] })).toBe('{"x":{"a":2,"b":1},"y":[{"a":2,"b":1}]}');
  });

  it('throws a TypeError for a BigInt', () => {
    expect(() => canonicalizeJson({ a: 1n })).toThrow(TypeError);
    expect(() => canonicalizeJson({ a: box(1n) })).toThrow(TypeError);
  });
});

// region | Helpers

/** Wraps a primitive in its boxed object. */
function box(primitive: bigint | boolean | number | string): unknown {
  const boxed: unknown = new Object(primitive);
  return boxed;
}

/** Creates raw JSON through `JSON.rawJSON`, which Node provides and the TypeScript lib does not declare. */
function createRawJson(text: string): unknown {
  const rawJson: unknown = Reflect.get(JSON, 'rawJSON');
  if (typeof rawJson !== 'function') throw new TypeError('Expected the runtime to provide JSON.rawJSON');
  const result: unknown = Reflect.apply(rawJson, JSON, [text]);
  return result;
}

// endregion | Helpers
