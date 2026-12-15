import type { TimeoutId } from '../internal/types.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Callback = (...args: any[]) => void;

interface DebounceOptions {
  noInitialDelay?: boolean;
  maxWaitMs?: number;
}

/**
 * Returns a function that runs `callback` once calls stop: `delayMs` after the latest call, with
 * that call's arguments.
 *
 * With `noInitialDelay`, the first call of a burst runs at once, and a trailing call runs only if
 * further calls follow it. A burst ends once `delayMs` passes without a call.
 *
 * With `maxWaitMs`, a pending call runs no later than `maxWaitMs` after the first call that has not
 * run yet, so a continuous burst runs the callback at least once every `maxWaitMs`. Without it, a
 * continuous burst defers the callback until the calls stop.
 *
 * `flush()` runs a pending call at once with its latest arguments, and does nothing when no call is
 * pending. `cancel()` drops a pending call without running it.
 *
 * @category Async
 * @experimental
 * @stage candidate
 */
export function debounce<T extends Callback>(
  callback: T,
  delayMs: number,
  { noInitialDelay = false, maxWaitMs }: DebounceOptions = {},
): DebouncedFunction<T> {
  let lastCallAt: number | undefined;
  let pendingArgs: Parameters<T> | undefined;
  let pendingSince: number | undefined;
  let timeoutId: TimeoutId | undefined;

  /** Schedules the callback with the latest arguments, replacing any pending invocation. */
  function debouncedFunction(...args: Parameters<T>): void {
    const now = Date.now();
    const isBurstStart = lastCallAt === undefined || now - lastCallAt >= delayMs;
    lastCallAt = now;

    if (noInitialDelay && isBurstStart && pendingArgs === undefined) {
      callback(...args);
      return;
    }

    pendingArgs = args;
    pendingSince ??= now;
    clearTimeout(timeoutId);

    const untilCapMs = maxWaitMs === undefined ? Infinity : pendingSince + maxWaitMs - now;
    timeoutId = setTimeout(runPending, Math.max(0, Math.min(delayMs, untilCapMs)));
  }

  /** Runs the pending call, if any, after clearing the pending state so that the callback can schedule a new one. */
  function runPending(): void {
    const args = pendingArgs;
    clearPending();
    if (args !== undefined) {
      callback(...args);
    }
  }

  /** Clears the timer and the pending call. */
  function clearPending(): void {
    clearTimeout(timeoutId);
    timeoutId = undefined;
    pendingArgs = undefined;
    pendingSince = undefined;
  }

  return Object.assign(debouncedFunction, {
    cancel(): void {
      clearPending();
      lastCallAt = undefined;
    },
    flush: runPending,
  });
}

export interface DebouncedFunction<T extends Callback> {
  (...args: Parameters<T>): void;
  cancel(): void;
  flush(): void;
}
