/* eslint unicorn/error-message: off -- the message-less `Error` is the subject of the empty-message tests. */

import vm from 'node:vm';

import { describe, expect, it } from 'vitest';

import { describeError } from '../describeError.ts';

describe(describeError, () => {
  it('returns the message of an Error', () => {
    expect(describeError(new Error('connection refused'))).toBe('connection refused');
  });

  it('returns the message of an Error thrown in another realm', () => {
    const foreignError: unknown = vm.runInNewContext('new Error("connection refused")');

    expect(describeError(foreignError)).toBe('connection refused');
  });

  it('describes an Error with no message by its name', () => {
    expect(describeError(new Error())).toBe('Error');
  });

  it('describes a message-less subclass by the name that it assigns', () => {
    /** An `Error` subclass that names itself. */
    class ConfigError extends Error {
      override name = 'ConfigError';
    }

    expect(describeError(new ConfigError())).toBe('ConfigError');
  });

  it('stringifies a value that is not an Error', () => {
    const descriptions = [
      describeError('plain string'),
      describeError(42),
      describeError(undefined),
      describeError(null),
    ];

    expect(descriptions).toStrictEqual(['plain string', '42', 'undefined', 'null']);
  });

  it('stringifies an Error whose message is not a string', () => {
    const error = new Error();
    Object.defineProperty(error, 'message', { value: { code: 500 } });

    expect(describeError(error)).toBe('Error: [object Object]');
  });

  it('describes a null-prototype object, which cannot be coerced to a primitive, by its object tag', () => {
    expect(describeError(Object.create(null))).toBe('[object Object]');
  });

  it('describes an Error whose message accessor throws by its object tag', () => {
    /** An `Error` whose `message` accessor throws. */
    class LazyError extends Error {
      override get message(): string {
        throw new Error('accessor failed');
      }
    }

    expect(describeError(new LazyError())).toBe('[object Error]');
  });

  it('describes a value whose toString throws by its object tag', () => {
    const hostile = {
      toString(): string {
        throw new Error('boom');
      },
    };

    expect(describeError(hostile)).toBe('[object Object]');
  });

  it('describes a value whose object tag cannot be read as unstringifiable', () => {
    const hostile = new Proxy(
      {},
      {
        get(): never {
          throw new Error('trap failed');
        },
      },
    );

    expect(describeError(hostile)).toBe('[unstringifiable value]');
  });
});
