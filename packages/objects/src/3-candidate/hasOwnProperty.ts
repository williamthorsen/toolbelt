/**
 * Returns true if the target has an own property with the key, narrowing the target to a type that has it.
 *
 * @category Type Guards
 * @experimental
 * @stage candidate
 */
export function hasOwnProperty<T, K extends PropertyKey>(
  target: T,
  key: K,
  // Distribute over a union target, because `keyof` a union holds only its common keys.
): target is T extends unknown ? T & Record<K, K extends keyof T ? T[K] : never> : never {
  if (!target) return false;
  if (typeof target !== 'object' && typeof target !== 'function') return false;

  return Object.hasOwn(target, key);
}
