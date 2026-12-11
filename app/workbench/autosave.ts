const INTERVAL_MS = 300;

/** Save immediately after a pause. While typing, submit only the latest edit in each interval. */
export function createAutosave() {
  let last = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: (() => void) | undefined;

  function flush() {
    if (!pending) return;
    clearTimeout(timer);
    timer = undefined;
    const save = pending;
    pending = undefined;
    last = performance.now();
    save();
  }

  function schedule(save: () => void) {
    pending = save;
    if (timer !== undefined) return;
    const delay = INTERVAL_MS - (performance.now() - last);
    if (delay <= 0) flush();
    else timer = setTimeout(flush, delay);
  }

  return { schedule, flush };
}
