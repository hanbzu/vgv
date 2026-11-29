/** A unit of work that can be cancelled through the given signal */
export type Task<T> = (signal: AbortSignal) => Promise<T>;

/**
 * Hedged requests: start the first task; if it hasn't answered after `delayMs`
 * (or as soon as it fails), start the next one too, and so on. The first
 * success wins and every other running task is aborted.
 *
 *   t=0      a ─────────────────────▶ (aborted)
 *   t=delay       b ──────▶ ✓ wins
 *
 * Rejects with all the errors only if every task fails.
 */
export function hedge<T>(tasks: Task<T>[], delayMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const controllers: AbortController[] = [];
    const errors: string[] = [];
    let started = 0;
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    /** Starts the next task, if any, and schedules the one after it */
    const startNext = () => {
      clearTimeout(timer);
      if (settled || started >= tasks.length) return;
      const ctrl = new AbortController();
      controllers.push(ctrl);
      const run = tasks[started++];
      timer = setTimeout(startNext, delayMs);
      run(ctrl.signal).then(
        (value) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          for (const c of controllers) if (c !== ctrl) c.abort();
          resolve(value);
        },
        (e: Error) => {
          if (settled) return;
          errors.push(e.message);
          if (errors.length === tasks.length) {
            settled = true;
            clearTimeout(timer);
            reject(new Error(errors.join("\n")));
          } else startNext();
        },
      );
    };
    startNext();
  });
}
