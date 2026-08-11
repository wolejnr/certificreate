/** Each concurrent render is a live Chrome page, and a page is a renderer process
 *  with a real memory cost. Two at a time keeps throughput up without risking an
 *  OOM kill mid-render on a small container. */
export const MAX_CONCURRENT_RENDERS = 2;

export type Enqueue = <T>(task: () => Promise<T>) => Promise<T>;

/** A FIFO semaphore. Tasks past the limit wait their turn in arrival order. */
export function createRenderQueue(limit: number): Enqueue {
  let active = 0;
  const waiting: Array<() => void> = [];

  const acquire = (): Promise<void> => {
    if (active < limit) {
      active += 1;
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      waiting.push(resolve);
    });
  };

  const release = () => {
    const next = waiting.shift();
    if (next) {
      // Hand the slot straight to the next waiter instead of decrementing and
      // letting it re-acquire, which would leave a gap another caller could take
      // ahead of it and break FIFO order.
      next();
      return;
    }
    active -= 1;
  };

  return async function enqueue<T>(task: () => Promise<T>): Promise<T> {
    await acquire();
    try {
      return await task();
    } finally {
      // In a finally so a failed render frees its slot; otherwise a few errors
      // would deadlock every later export.
      release();
    }
  };
}
