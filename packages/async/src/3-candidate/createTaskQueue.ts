/**
 * Returns a queue that runs tasks one at a time, in the order in which they were added.
 *
 * Each task starts once every earlier task has settled, and always after `enqueue` has returned, even when the queue
 * is empty. A task that fails, whether by rejecting or by throwing, rejects only its own `enqueue` promise; the tasks
 * after it still run.
 *
 * `idle()` resolves once every task added before the call has settled, and never rejects. It does not wait for a task
 * added after the call.
 *
 * @example
 * const queue = createTaskQueue();
 * queue.enqueue(() => saveDraft(draft)).catch(console.error);
 * queue.enqueue(() => publishDraft(draft.id)).catch(console.error);
 * await queue.idle();
 *
 * @category Async
 * @experimental
 * @stage candidate
 */
export function createTaskQueue(): TaskQueue {
  let tail: Promise<void> = Promise.resolve();

  return {
    enqueue<T>(task: () => T | PromiseLike<T>): Promise<T> {
      const result = runAfter(tail, task);
      tail = settle(result);
      return result;
    },
    idle(): Promise<void> {
      return tail;
    },
  };
}

/** A queue that runs asynchronous tasks one at a time. */
export interface TaskQueue {
  /** Runs `task` after every earlier task has settled, and settles as the task does. */
  enqueue<T>(task: () => T | PromiseLike<T>): Promise<T>;
  /** Resolves once every task added so far has settled. */
  idle(): Promise<void>;
}

// region | Helpers
/** Runs `task` once `previous` has settled, turning a synchronous throw into a rejection. */
async function runAfter<T>(previous: Promise<void>, task: () => T | PromiseLike<T>): Promise<T> {
  await previous;
  return task();
}

/** Resolves once `promise` settles, whether it fulfills or rejects. */
async function settle(promise: Promise<unknown>): Promise<void> {
  try {
    await promise;
  } catch {
    // A failed task rejects its own caller's promise and does not stop the queue.
  }
}
// endregion | Helpers
