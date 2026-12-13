import { HANDLING, STEERING, STEP } from "../sim/tuning";
import { controls } from "./controls";
import { createDrive } from "./drive";

const fields = ["distance", "offset", "speed", "bearing", "slip", "steer"] as const;

/** Keep physics at 60 Hz. The car and chase camera share a position between the last two steps. */
export function createMotion(car: number, map: number) {
  const drive = createDrive(car, map);
  const input = controls();
  const pose = { distance: 0, offset: 0, speed: 0, bearing: 0, slip: 0, steer: 0 };
  const previous = { ...pose };
  let remaining = 0;
  let flash = 0;

  function advance(dt: number) {
    remaining += dt;
    while (remaining >= STEP) {
      for (const key of fields) previous[key] = drive[key];
      flash = input.has("drift") || input.has("brake") ? HANDLING.brakeFlash : flash - STEP;
      input.advance(drive);
      if (drive.distance < previous.distance) previous.distance -= drive.road.length;
      remaining -= STEP;
    }
    const fraction = remaining / STEP;
    for (const key of fields) pose[key] = previous[key] + (drive[key] - previous[key]) * fraction;
    if (pose.distance < 0) pose.distance += drive.road.length;
  }
  function reset() {
    drive.reset();
    flash = 0;
    remaining = 0;
    for (const key of fields) previous[key] = pose[key] = drive[key];
  }
  return {
    drive, input, pose, advance, reset,
    get braking() { return flash > 0; },
    get skid() {
      const slip = Math.abs(pose.slip);
      return pose.speed >= HANDLING.skidSpeed && slip >= STEERING[drive.handling].skid ? slip : 0;
    },
  };
}
