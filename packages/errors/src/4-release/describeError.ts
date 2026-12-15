import { isError } from './isError.ts';

/**
 * Returns a human-readable description of a thrown value: an `Error`'s message, or the value stringified.
 *
 * For an `Error` with no message, the description is its stringification -- `Error`, or the class's own `name`
 * if it sets one -- so a caller composing a longer message never interpolates an empty string.
 *
 * `describeError` never throws, because a describer that fails inside a catch block discards the very error that
 * it was called to report. A value that `String` cannot convert, such as a null-prototype object or one whose
 * `toString` throws, is described by its object tag (`[object Object]`), as an ordinary object is; a value
 * whose tag cannot be read either is described as `[unstringifiable value]`.
 *
 * @example
 * describeError(new Error('connection refused')); // 'connection refused'
 * describeError('connection refused'); // 'connection refused'
 *
 * @category Errors
 * @stage release
 */
export function describeError(error: unknown): string {
  try {
    if (isError(error) && typeof error.message === 'string' && error.message !== '') {
      return error.message;
    }

    return String(error);
  } catch {
    return describeByTag(error);
  }
}

// region | Helpers

/** Returns the object tag of a value, or a placeholder when reading the tag throws. */
function describeByTag(value: unknown): string {
  try {
    return Object.prototype.toString.call(value);
  } catch {
    return '[unstringifiable value]';
  }
}

// endregion | Helpers
