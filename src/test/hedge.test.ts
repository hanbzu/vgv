import { describe, it, expect, vi, afterEach } from "vitest";
import { hedge } from "src/lib/hedge";

/** A task that resolves (or rejects) with `value` after `ms`, recording when it started and if it was aborted */
function task(ms: number, value: string, log: string[], fail = false) {
  return (signal: AbortSignal) =>
    new Promise<string>((resolve, reject) => {
      log.push(`start ${value}`);
      const t = setTimeout(() => (fail ? reject(new Error(value)) : resolve(value)), ms);
      signal.addEventListener("abort", () => {
        clearTimeout(t);
        log.push(`abort ${value}`);
        reject(new Error("aborted"));
      });
    });
}

afterEach(() => vi.useRealTimers());

describe("hedge", () => {
  it("does not start backups when the first task answers in time", async () => {
    vi.useFakeTimers();
    const log: string[] = [];
    const p = hedge([task(1000, "a", log), task(10, "b", log)], 4000);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(p).resolves.toBe("a");
    expect(log).toEqual(["start a"]);
  });

  it("starts a backup after the delay and takes whichever answers first, aborting the other", async () => {
    vi.useFakeTimers();
    const log: string[] = [];
    const p = hedge([task(20_000, "a", log), task(1000, "b", log)], 4000);
    await vi.advanceTimersByTimeAsync(5000);
    await expect(p).resolves.toBe("b");
    expect(log).toEqual(["start a", "start b", "abort a"]);
  });

  it("starts the next task at once when one fails, and rejects with every error if all fail", async () => {
    vi.useFakeTimers();
    const log: string[] = [];
    const p = hedge([task(10, "a", log, true), task(10, "b", log, true)], 4000);
    const assertion = expect(p).rejects.toThrow(/a[\s\S]*b/);
    await vi.advanceTimersByTimeAsync(100);
    await assertion;
    expect(log).toEqual(["start a", "start b"]);
  });
});
