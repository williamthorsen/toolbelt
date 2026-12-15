import { describeError } from '../4-release/describeError.ts';
import { isError } from '../4-release/isError.ts';

/**
 * Returns a thrown value as an `Error`: an `Error` unchanged, and any other value wrapped in one.
 *
 * An `Error` from another realm is recognized as one and returned unchanged. The wrapper's message is
 * `describeError(value)`, and its `cause` is the original value, so a handler further up can still inspect what
 * was actually thrown. `toError` never throws.
 *
 * @example
 * toError(new Error('connection refused')); // the same Error
 * toError('connection refused'); // Error: connection refused
 *
 * @category Errors
 * @experimental
 * @stage candidate
 */
export function toError(value: unknown): Error {
  if (isError(value)) return value;

  const error = new Error(describeError(value), { cause: value });

  // eslint-disable-next-line unicorn/no-nonstandard-builtin-properties -- V8-only, and guarded because this package imports no `node:` builtin, which lets it run on a runtime without `captureStackTrace`.
  if (typeof Error.captureStackTrace === 'function') Error.captureStackTrace(error, toError);

  return error;
}
