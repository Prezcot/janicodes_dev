import type { createDrive } from "./drive";

export type Action = "gas" | "brake" | "left" | "right" | "drift";

/** Keep keyboard and touch independent. Even a tap shorter than a frame reaches a physics step. */
export function controls() {
  const held = new Map<string | number, Action>();
  const tapped = new Set<Action>();
  function has(action: Action) {
    if (tapped.has(action)) return true;
    for (const key of held.values()) if (key === action) return true;
    return false;
  }
  // Map insertion order remembers which direction was pressed last. Include taps
  // that ended before the physics tick. Auto-repeat must not steal priority.
  function steering() {
    let side = 0;
    for (const keys of [held.values(), tapped.values()]) {
      for (const action of keys) {
        if (action === "left") side = -1;
        if (action === "right") side = 1;
      }
    }
    return side;
  }
  return {
    has,
    press(source: string | number, action: Action) {
      if (held.has(source)) return;
      held.set(source, action);
      tapped.delete(action);
      tapped.add(action);
    },
    release(source: string | number) { held.delete(source); },
    clear() {
      held.clear();
      tapped.clear();
    },
    advance(drive: ReturnType<typeof createDrive>) {
      const side = drive.handling === "Original" ? Number(has("right")) - Number(has("left")) : steering();
      drive.step(side, has("gas"), has("brake"), has("drift"));
      tapped.clear();
    },
  };
}
