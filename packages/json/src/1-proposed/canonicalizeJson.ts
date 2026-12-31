/**
 * Serializes a value to compact JSON text with the keys of every object sorted in UTF-16 code-unit order, so that two
 * values that differ only in the order of their keys give byte-identical text in any runtime. Array order is kept, and
 * every other rule is that of `JSON.stringify`: `toJSON` is applied, boxed primitives are unwrapped, and an
 * `undefined`, function, or symbol is dropped as an object member and written as `null` as an array element.
 *
 * Throws a `TypeError` when the value itself has no JSON text (`undefined`, a function, or a symbol), when it contains
 * a cycle, and when it contains a `BigInt`.
 *
 * @category JSON
 * @stage proposed
 */
export function canonicalizeJson(value: unknown): string {
  const text = serializeValue('', value, []);
  if (text === undefined) throw new TypeError(`A value of type ${typeof value} has no JSON text`);
  return text;
}

// region | Helpers

/** The prototype of each boxed primitive, whose intrinsic `valueOf` reads the internal value in any realm. */
const boxedPrototypesByTag = new Map<string, object>([
  ['[object BigInt]', BigInt.prototype],
  ['[object Boolean]', Boolean.prototype],
  ['[object Number]', Number.prototype],
  ['[object String]', String.prototype],
]);

/** Calls the value's `toJSON` with its key, as `JSON.stringify` does, and returns the value unchanged without one. */
function applyToJson(key: string, value: unknown): unknown {
  const holder =
    typeof value === 'bigint' ? BigInt.prototype : isObject(value) || typeof value === 'function' ? value : undefined;
  if (holder === undefined) return value;
  const toJson: unknown = Reflect.get(holder, 'toJSON', value);
  if (typeof toJson !== 'function') return value;
  const result: unknown = Reflect.apply(toJson, value, [key]);
  return result;
}

/** Orders two strings by their UTF-16 code units, which is the order that every runtime agrees on. */
function compareCodeUnits(left: string, right: string): number {
  if (left < right) return -1;
  return left > right ? 1 : 0;
}

/** Reports whether the value is a non-null object, functions excluded. */
function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

/** Reports whether the value is raw JSON, on a runtime that has `JSON.isRawJSON`, which the TypeScript lib lacks. */
function isRawJson(value: object): boolean {
  const isRawJsonNative: unknown = Reflect.get(JSON, 'isRawJSON');
  return typeof isRawJsonNative === 'function' && Reflect.apply(isRawJsonNative, JSON, [value]) === true;
}

/** Writes an array's elements in order, with an element that has no JSON text written as `null`. */
function serializeArray(array: readonly unknown[], ancestors: object[]): string {
  const elements: string[] = [];
  for (let index = 0; index < array.length; index++) {
    elements.push(serializeValue(String(index), array[index], ancestors) ?? 'null');
  }
  return `[${elements.join(',')}]`;
}

/** Writes an object's own enumerable members in sorted key order, dropping a member that has no JSON text. */
function serializeObject(object: object, ancestors: object[]): string {
  const members: string[] = [];
  for (const key of Object.keys(object).toSorted(compareCodeUnits)) {
    const text = serializeValue(key, Reflect.get(object, key), ancestors);
    if (text !== undefined) members.push(`${JSON.stringify(key)}:${text}`);
  }
  return `{${members.join(',')}}`;
}

/** Returns the JSON text of the value held under `key`, or `undefined` when the value has none. */
function serializeValue(key: string, input: unknown, ancestors: object[]): string | undefined {
  const value = unwrapPrimitive(applyToJson(key, input));
  if (!isObject(value)) {
    // `JSON.stringify` writes leaves and throws for a `BigInt`; it returns `undefined` for the rest, untyped.
    const text: string | undefined = typeof value === 'function' ? undefined : JSON.stringify(value);
    return text;
  }
  if (isRawJson(value)) return JSON.stringify(value);
  if (ancestors.includes(value)) throw new TypeError('A cyclic structure has no JSON text');

  ancestors.push(value);
  try {
    return Array.isArray(value) ? serializeArray(value, ancestors) : serializeObject(value, ancestors);
  } finally {
    ancestors.pop();
  }
}

/** Unwraps a boxed `Number`, `String`, `Boolean`, or `BigInt` to its primitive, as `JSON.stringify` does. */
function unwrapPrimitive(value: unknown): unknown {
  if (!isObject(value)) return value;
  const prototype = boxedPrototypesByTag.get(Object.prototype.toString.call(value));
  const valueOf: unknown = prototype === undefined ? undefined : Reflect.get(prototype, 'valueOf');
  if (typeof valueOf !== 'function') return value;
  try {
    const primitive: unknown = Reflect.apply(valueOf, value, []);
    return primitive;
  } catch {
    // A tag set through `Symbol.toStringTag` can name a type that the object does not have.
    return value;
  }
}

// endregion | Helpers
