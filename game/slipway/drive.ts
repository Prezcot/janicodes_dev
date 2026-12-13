import { HANDLING as h, SLIPWAY, STEERING, STEP, type Handling } from "../sim/tuning";
import { angle, roads } from "./route";

const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));
const follow = (v: number, target: number, rate: number) => v + (target - v) * (1 - Math.exp(-STEP * rate));

/** Fixed steps. Bearing is the direction of motion relative to the road.
 * Slip is the additional angle of the body. Releasing the handbrake restores rear grip gradually. */
export function createDrive(car: number, map: number) {
  const spec = SLIPWAY.cars[car];
  const road = roads[map];
  const limit = road.width / 2 - h.edge;
  let scraping = false;
  let impact = 0;
  const parked = { speed: 0, offset: 0, slip: 0, bearing: 0, steer: 0, loose: 0 };
  return {
    road, distance: 0, handling: "Balanced" as Handling, ...parked,
    reset() {
      Object.assign(this, parked);
      scraping = false;
      impact = 0;
    },
    // Keep first contact until the next frame, even if several physics steps run together.
    takeImpact() {
      const side = impact;
      impact = 0;
      return side;
    },
    step(steer: number, gas: boolean, brake: boolean, handbrake: boolean) {
      const tune = STEERING[this.handling];
      const thrust = gas ? spec.power * (1 - (this.speed / spec.limit) ** 2) : -SLIPWAY.resistance;
      const drag = Math.abs(this.slip) * tune.driftDrag + (handbrake ? tune.handBrakeDrag : 0);
      this.speed = Math.max(0, this.speed + ((brake ? -SLIPWAY.brake : thrust) - drag) * STEP);
      const reversing = steer * this.steer < 0;
      const response = tune.steerRate * (reversing ? tune.reverseRate : 1);
      this.steer = follow(this.steer, steer, response * spec.steering);
      const pace = Math.max(0, Math.min(1, (this.speed - h.startSlide) / (h.fullSlide - h.startSlide)));
      this.loose = handbrake ? 1 : follow(this.loose, 0, h.hold);
      const swing = (gas ? tune.drift : tune.drift * 0.5) + this.loose * h.kick;
      const target = clamp(this.steer * pace * swing * spec.swing, h.kick);
      const rate = handbrake ? tune.steerRate : steer ? tune.grip : h.settle;
      this.slip = follow(this.slip, target, rate * spec.steering);

      const travel = this.speed * STEP;
      const along = travel * Math.cos(this.bearing);
      const turn = angle(road.at(this.distance + along).heading - road.at(this.distance).heading);
      // A tap helps rotate into the bend. At parking speed the rear tyres stay planted.
      const rotation = 1 + tune.extraTurn * this.loose * pace;
      const yaw = this.steer * spec.steering * h.turn * Math.min(1, this.speed / h.fullSlide) * rotation;
      // Restore some grip near the verge. Ease back onto the road as the driver releases the keys.
      const verge = (this.offset / limit) ** 3;
      const correction = h.rebound * verge * (1 - 0.7 * Math.abs(this.steer));
      const assist = this.handling === "Original" ? h.originalAssist : road.assist;
      this.bearing += (yaw - correction) * STEP - turn * (1 - assist);
      // Catch the slide sooner when steering against the direction of travel.
      const counter = steer * this.bearing < 0 ? tune.counterGrip : 0;
      this.bearing = clamp(follow(this.bearing, 0, h.hold + tune.damping * this.loose + counter), h.maxHeading);
      this.distance = (this.distance + along) % road.length;
      this.offset += travel * Math.sin(this.bearing);
      if (Math.abs(this.offset) > limit) {
        if (!scraping) impact = Math.sign(this.offset);
        scraping = true;
        this.offset = clamp(this.offset, limit);
        this.bearing *= -h.scrub;
        this.speed *= 1 - h.scrub * STEP;
      } else if (Math.abs(this.offset) < limit - h.scrapeRelease) {
        scraping = false;
      }
    },
  };
}
