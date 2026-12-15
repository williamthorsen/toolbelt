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
 * void queue.enqueue(() => saveDraft(draft));
 * void queue.enqueue(() => publishDraft(draft.id));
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
      const result = tail.then(() => task());
      tail = result.then(ignore, ignore);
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
/** Does nothing, so that the queue's tail settles whether a task succeeds or fails. */
function ignore(): void {}
// endregion | Helpers
