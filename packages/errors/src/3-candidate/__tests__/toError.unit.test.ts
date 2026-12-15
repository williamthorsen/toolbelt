import vm from 'node:vm';

import { describe, expect, it } from 'vitest';

import { toError } from '../toError.ts';

describe(toError, () => {
  it('returns an Error unchanged', () => {
    const error = new Error('connection refused');

    expect(toError(error)).toBe(error);
  });

  it('returns an Error subclass unchanged', () => {
    const error = new TypeError('not a function');

    expect(toError(error)).toBe(error);
  });

  it('returns an Error thrown in another realm unchanged', () => {
    const foreignError: unknown = vm.runInNewContext('new Error("connection refused")');

    expect(toError(foreignError)).toBe(foreignError);
  });

  it('wraps a value that is not an Error, with the value stringified as the message', () => {
    const messages = ['connection refused', 42, undefined, null].map((value) => toError(value).message);

    expect(messages).toStrictEqual(['connection refused', '42', 'undefined', 'null']);
  });

  it('attaches the wrapped value as the cause', () => {
    const value = { code: 'ENOENT' };

    const error = toError(value);

    expect(error).toBeInstanceOf(Error);
    expect(error.cause).toBe(value);
  });

  it('wraps a null-prototype object without throwing, describing it by its object tag', () => {
    expect(toError(Object.create(null)).message).toBe('[object Object]');
  });

  it('wraps the value when the runtime does not implement captureStackTrace', () => {
    const descriptor = Object.getOwnPropertyDescriptor(Error, 'captureStackTrace');
    Reflect.deleteProperty(Error, 'captureStackTrace');

    try {
      expect(toError('boom').message).toBe('boom');
    } finally {
      if (descriptor !== undefined) Object.defineProperty(Error, 'captureStackTrace', descriptor);
    }
  });

  it('omits its own frame from the stack', () => {
    expect(toError('boom').stack).not.toContain('at toError');
  });
});
