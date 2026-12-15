import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { debounce, type DebouncedFunction } from '../debounce.ts';

describe(debounce, () => {
  let fn: (id?: number) => void;
  let debouncedFn: DebouncedFunction<typeof fn>;

  beforeEach(() => {
    fn = vi.fn<(id?: number) => void>();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('delays the execution of the function', () => {
    debouncedFn = debounce(fn, 1000);

    debouncedFn();

    expect(fn).not.toHaveBeenCalled();

    vi.runAllTimers();

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('cancels the previous timeout if called again', () => {
    debouncedFn = debounce(fn, 500);
    debouncedFn(1);
    debouncedFn(2);
    debouncedFn(3);

    expect(fn).not.toHaveBeenCalled();

    vi.runAllTimers();

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(3);
  });

  it('runs once, delayMs after the last of a run of closely spaced calls', () => {
    debouncedFn = debounce(fn, 250);

    for (let id = 0; id < 50; id++) {
      debouncedFn(id);
      vi.advanceTimersByTime(20);
    }
    // The last call was at 980 ms; the clock is now at 1000 ms.
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(229);
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(49);

    vi.runAllTimers();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('cancels the function if cancel() is called', () => {
    debouncedFn = debounce(fn, 1000);
    debouncedFn();

    debouncedFn.cancel();

    vi.runAllTimers();

    expect(fn).not.toHaveBeenCalled();
  });

  it('executes the first call of each burst immediately if noInitialDelay is true', () => {
    debouncedFn = debounce(fn, 1000, { noInitialDelay: true });

    debouncedFn(1);
    expect(fn).toHaveBeenCalledWith(1);

    debouncedFn(2);
    debouncedFn(3);
    vi.runAllTimers();

    expect(fn).not.toHaveBeenCalledWith(2);
    expect(fn).toHaveBeenCalledWith(3);

    // 1000 ms have passed since the last call, so a new burst starts.
    debouncedFn(4);
    expect(fn).toHaveBeenLastCalledWith(4);

    // Within delayMs of the last call, the burst continues.
    vi.advanceTimersByTime(500);
    debouncedFn(5);
    expect(fn).not.toHaveBeenCalledWith(5);

    vi.runAllTimers();
    expect(fn).toHaveBeenLastCalledWith(5);
    expect(fn).toHaveBeenCalledTimes(4);
  });

  it('runs an isolated call only once if noInitialDelay is true', () => {
    debouncedFn = debounce(fn, 1000, { noInitialDelay: true });

    debouncedFn(1);
    vi.runAllTimers();

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('waits no more than maxWaitInMs to invoke the function', () => {
    debouncedFn = debounce(fn, 500, { maxWaitMs: 750 });

    debouncedFn(1);
    vi.advanceTimersByTime(250);

    debouncedFn(2);
    vi.advanceTimersByTime(250);

    expect(fn).not.toHaveBeenCalledWith(2);

    debouncedFn(3);
    vi.advanceTimersByTime(250);

    // called after 750 ms (maxWaitMs), even though the most recent call was only 250 ms ago
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(3);
  });

  it('runs at least once every maxWaitMs during a long burst, never with a negative timeout', () => {
    using setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    debouncedFn = debounce(fn, 250, { maxWaitMs: 300 });

    for (let id = 0; id < 50; id++) {
      debouncedFn(id);
      vi.advanceTimersByTime(20);
    }

    // The burst lasts 1000 ms, so a 300 ms cap runs the callback three times within it.
    expect(fn).toHaveBeenCalledTimes(3);
    for (const [, timeoutMs] of setTimeoutSpy.mock.calls) {
      expect(timeoutMs).toBeGreaterThanOrEqual(0);
    }
  });

  it('runs a pending call at once with its latest arguments if flush() is called', () => {
    debouncedFn = debounce(fn, 1000);
    debouncedFn(1);
    debouncedFn(2);

    debouncedFn.flush();

    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(2);

    vi.runAllTimers();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('does nothing if flush() is called with nothing pending', () => {
    debouncedFn = debounce(fn, 1000);

    debouncedFn.flush();
    expect(fn).not.toHaveBeenCalled();

    debouncedFn(1);
    debouncedFn.cancel();
    debouncedFn.flush();
    expect(fn).not.toHaveBeenCalled();
  });
});
