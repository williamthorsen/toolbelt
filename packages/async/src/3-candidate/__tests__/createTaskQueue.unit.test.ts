import { describe, expect, it } from 'vitest';

import { createTaskQueue } from '../createTaskQueue.ts';

describe(createTaskQueue, () => {
  it('runs tasks one at a time, in the order in which they were added', async () => {
    const queue = createTaskQueue();
    const events: string[] = [];
    const first = Promise.withResolvers<undefined>();

    void queue.enqueue(async () => {
      events.push('first:start');
      await first.promise;
      events.push('first:end');
    });
    void queue.enqueue(() => {
      events.push('second');
    });
    await settleMicrotasks();

    expect(events).toStrictEqual(['first:start']);

    first.resolve(undefined);
    await queue.idle();

    expect(events).toStrictEqual(['first:start', 'first:end', 'second']);
  });

  it("resolves with the task's own value", async () => {
    const queue = createTaskQueue();

    await expect(queue.enqueue(() => 'sync')).resolves.toBe('sync');
    await expect(queue.enqueue(() => Promise.resolve('async'))).resolves.toBe('async');
  });

  it('does not start a task before enqueue returns, even on an empty queue', async () => {
    const queue = createTaskQueue();
    let hasStarted = false;

    const result = queue.enqueue(() => {
      hasStarted = true;
    });

    expect(hasStarted).toBe(false);

    await result;

    expect(hasStarted).toBe(true);
  });

  it('rejects only the promise of a task that rejects, and runs the tasks after it', async () => {
    const queue = createTaskQueue();
    const error = new Error('rejected');

    const failed = queue.enqueue(() => Promise.reject(error));
    const next = queue.enqueue(() => 'next');

    await expect(failed).rejects.toBe(error);
    await expect(next).resolves.toBe('next');
  });

  it('treats a task that throws synchronously as a failed task', async () => {
    const queue = createTaskQueue();
    const error = new Error('thrown');

    const failed = queue.enqueue(() => {
      throw error;
    });
    const next = queue.enqueue(() => 'next');

    await expect(failed).rejects.toBe(error);
    await expect(next).resolves.toBe('next');
  });

  describe('idle', () => {
    it('resolves on an empty queue', async () => {
      await expect(createTaskQueue().idle()).resolves.toBeUndefined();
    });

    it('resolves once every earlier task has settled, without rejecting when one failed', async () => {
      const queue = createTaskQueue();
      const events: string[] = [];

      const failed = queue.enqueue(() => {
        events.push('failed');
        throw new Error('rejected');
      });
      // Handle the rejection at once, so that awaiting idle() first does not leave it unhandled.
      void Promise.allSettled([failed]);
      void queue.enqueue(() => {
        events.push('succeeded');
      });

      await expect(queue.idle()).resolves.toBeUndefined();
      expect(events).toStrictEqual(['failed', 'succeeded']);
      await expect(failed).rejects.toThrow('rejected');
    });

    it('does not wait for a task added after the call', async () => {
      const queue = createTaskQueue();
      const later = Promise.withResolvers<undefined>();
      void queue.enqueue(() => undefined);

      const idle = queue.idle();
      void queue.enqueue(() => later.promise);

      await expect(idle).resolves.toBeUndefined();

      later.resolve(undefined);
      await queue.idle();
    });
  });
});

// region | Helpers
/** Lets the promise jobs that are already queued run, so that a task that could start has started. */
async function settleMicrotasks(): Promise<void> {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}
// endregion | Helpers
