import { REVS as r } from "../sim/tuning";

export function createRevs() {
  let gear = 0;
  let boosted = false;
  function update(pace: number, gas: boolean, slide: number) {
    const before = gear;
    while (gear < r.gears.length - 1 && pace >= r.gears[gear]) gear++;
    while (gear > 0 && pace < r.gears[gear - 1] * r.downshift) gear--;
    const pitch = r.idle + r.range * pace / r.gears[gear] + (gas ? r.throttle : 0) + slide * r.slip;
    const release = boosted && (!gas || gear > before);
    boosted = gas && pace > r.boostFrom;
    return { pitch: Math.min(r.ceiling, pitch), shift: gear !== before, release };
  }
  return {
    update,
    pause() { boosted = false; },
    reset() {
      gear = 0;
      boosted = false;
    },
  };
}
