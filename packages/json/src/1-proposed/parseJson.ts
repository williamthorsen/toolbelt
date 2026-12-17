/**
 * Parses JSON text and returns the value as `unknown`, for the caller to narrow; throws the `SyntaxError` from
 * `JSON.parse` on invalid input.
 *
 * @category JSON
 * @stage proposed
 */
export function parseJson(text: string): unknown {
  return JSON.parse(text);
}
