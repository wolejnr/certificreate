import { describe, expect, it } from "vitest";
import { MAX_CONCURRENT_RENDERS, createRenderQueue } from "./queue";

function deferred<T = void>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Lets every already-runnable continuation settle before we assert. */
const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

/** A queue plus bookkeeping: how many tasks are running, the high-water mark, and
 *  the order tasks were let in. */
function harness(limit: number) {
  const enqueue = createRenderQueue(limit);
  const state = { active: 0, peak: 0, started: [] as number[] };

  const run = (id: number, until: Promise<unknown>) =>
    enqueue(async () => {
      state.active += 1;
      state.peak = Math.max(state.peak, state.active);
      state.started.push(id);
      try {
        await until;
        return id;
      } finally {
        state.active -= 1;
      }
    });

  return { run, state };
}

describe("createRenderQueue", () => {
  it("runs a single task and returns its value", async () => {
    const enqueue = createRenderQueue(2);
    await expect(enqueue(async () => "png")).resolves.toBe("png");
  });

  it("never exceeds the limit with five tasks queued", async () => {
    const { run, state } = harness(2);
    const gates = Array.from({ length: 5 }, () => deferred());
    const runs = gates.map((gate, i) => run(i, gate.promise));

    await flush();
    expect(state.active).toBe(2);
    expect(state.peak).toBe(2);

    // Release them one at a time; each hand-off must not overshoot the limit.
    for (const gate of gates) {
      gate.resolve();
      await flush();
      expect(state.active).toBeLessThanOrEqual(2);
      expect(state.peak).toBe(2);
    }

    await expect(Promise.all(runs)).resolves.toEqual([0, 1, 2, 3, 4]);
  });

  it("admits waiting tasks in arrival order", async () => {
    const { run, state } = harness(2);
    const gates = Array.from({ length: 6 }, () => deferred());
    const runs = gates.map((gate, i) => run(i, gate.promise));

    await flush();
    expect(state.started).toEqual([0, 1]);

    // Finish the second task first: the next admitted must still be task 2.
    gates[1].resolve();
    await flush();
    expect(state.started).toEqual([0, 1, 2]);

    gates[0].resolve();
    await flush();
    expect(state.started).toEqual([0, 1, 2, 3]);

    for (const gate of gates) gate.resolve();
    await Promise.all(runs);
    expect(state.started).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("releases the slot when a task rejects", async () => {
    const { run, state } = harness(2);
    const failing = deferred();
    const gates = Array.from({ length: 3 }, () => deferred());

    const rejected = run(0, failing.promise);
    const rest = gates.map((gate, i) => run(i + 1, gate.promise));

    await flush();
    expect(state.started).toEqual([0, 1]);

    failing.reject(new Error("Target closed"));
    await expect(rejected).rejects.toThrow("Target closed");
    await flush();

    // The failure must not strand its slot.
    expect(state.started).toEqual([0, 1, 2]);

    for (const gate of gates) gate.resolve();
    await expect(Promise.all(rest)).resolves.toEqual([1, 2, 3]);
  });

  it("keeps working after several consecutive failures", async () => {
    const enqueue = createRenderQueue(2);

    for (let i = 0; i < 5; i += 1) {
      await expect(
        enqueue(async () => {
          throw new Error(`boom ${i}`);
        }),
      ).rejects.toThrow(`boom ${i}`);
    }

    await expect(enqueue(async () => "still working")).resolves.toBe(
      "still working",
    );
  });

  it("propagates a synchronous throw and frees the slot", async () => {
    const enqueue = createRenderQueue(1);

    await expect(
      enqueue(() => {
        throw new Error("thrown before any await");
      }),
    ).rejects.toThrow("thrown before any await");

    await expect(enqueue(async () => "next")).resolves.toBe("next");
  });

  it("settles each task exactly once, whatever order they finish in", async () => {
    const { run } = harness(2);
    const gates = Array.from({ length: 4 }, () => deferred());
    const settled: number[] = [];

    const runs = gates.map((gate, i) =>
      run(i, gate.promise).then((id) => {
        settled.push(id);
        return id;
      }),
    );

    // Out of order on purpose.
    gates[1].resolve();
    await flush();
    gates[0].resolve();
    await flush();
    gates[3].resolve();
    gates[2].resolve();

    await Promise.all(runs);
    expect(settled).toHaveLength(4);
    expect([...settled].sort()).toEqual([0, 1, 2, 3]);
  });

  it("serialises completely at a limit of one", async () => {
    const { run, state } = harness(1);
    const gates = Array.from({ length: 3 }, () => deferred());
    const runs = gates.map((gate, i) => run(i, gate.promise));

    await flush();
    expect(state.peak).toBe(1);
    expect(state.started).toEqual([0]);

    for (const gate of gates) {
      gate.resolve();
      await flush();
      expect(state.peak).toBe(1);
    }

    await Promise.all(runs);
  });

  it("caps renders at two by default", () => {
    expect(MAX_CONCURRENT_RENDERS).toBe(2);
  });
});
