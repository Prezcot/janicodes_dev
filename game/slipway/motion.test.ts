import { expect, test } from "vitest";
import { STEP } from "../sim/tuning";
import { createMotion } from "./motion";

test("the car moves between simulation steps on a 120 Hz display", () => {
  const { input, advance, pose } = createMotion(0, 0);
  input.press("gas", "gas");
  for (let i = 0; i < 120; i++) advance(STEP);
  input.press("turn", "left");
  advance(STEP);
  const start = { ...pose };
  advance(STEP / 2);
  expect(pose.distance).toBeGreaterThan(start.distance);
  expect(pose.offset).toBeLessThan(start.offset);
  expect(pose.steer).toBeLessThan(start.steer);
  const middle = { ...pose };
  advance(STEP / 2);
  expect(middle.distance).toBeCloseTo((start.distance + pose.distance) / 2, 7);
  expect(middle.slip).toBeCloseTo((start.slip + pose.slip) / 2, 7);
});

test("a 144 Hz camera follows the car forward across the finish line", () => {
  const { drive, input, advance, pose } = createMotion(0, 0);
  input.press("gas", "gas");
  let last = 0;
  let wrapped = false;
  for (let i = 0; i < 8000; i++) {
    advance(1 / 144);
    const movement = pose.distance - last;
    const forward = movement < 0 ? movement + drive.road.length : movement;
    if (forward < 0 || forward > 0.29) throw Error("Camera jumped " + forward + " m");
    if (movement < 0) {
      wrapped = true;
      break;
    }
    last = pose.distance;
  }
  expect(wrapped).toBe(true);
});

test("reset during a drift drops the old pose and retains the current section of road", () => {
  const motion = createMotion(0, 1);
  motion.input.press("gas", "gas");
  for (let i = 0; i < 130; i++) motion.advance(STEP);
  motion.input.press("left", "left");
  motion.input.press("slide", "drift");
  motion.advance(STEP * 9.5);
  expect(motion.pose.slip).toBeLessThan(-0.1);
  const at = motion.drive.distance;
  motion.input.clear();
  motion.reset();
  motion.advance(STEP / 2);
  expect(motion.pose).toEqual({ distance: at, offset: 0, steer: 0, slip: 0, speed: 0, bearing: 0 });
});

test("brief handbrake taps light the brakes and leave tracks only during the slide", () => {
  const motion = createMotion(0, 0);
  const { input, advance } = motion;
  input.press("gas", "gas");
  for (let i = 0; i < 140; i++) advance(STEP);
  input.press("right", "right");
  for (let i = 0; i < 20; i++) advance(STEP);
  expect(motion.skid).toBe(0);
  input.press("Space", "drift");
  input.release("Space");
  for (let i = 0; i < 6; i++) advance(STEP);
  expect(motion.braking).toBe(true);
  expect(motion.skid).toBeGreaterThan(0.25);
  input.clear();
  for (let i = 0; i < 60; i++) advance(STEP);
  expect(motion.skid).toBe(0);
  expect(motion.braking).toBe(false);
});

test("Original keeps the earlier gradual turn-in and overlapping directions cancel", () => {
  const { drive, input, advance } = createMotion(0, 0);
  drive.handling = "Original";
  drive.speed = 24;
  input.press("W", "gas");
  input.press("A", "left");
  input.press("D", "right");
  advance(STEP);
  expect(drive.steer).toBe(0);
  input.release("D");
  for (let i = 0; i < 30; i++) advance(STEP);
  expect(drive.slip).toBeLessThan(-0.28);
  input.release("A");
  input.press("D", "right");
  for (let i = 0; i < 12; i++) advance(STEP);
  expect(drive.slip).toBeLessThan(0);
  for (let i = 0; i < 8; i++) advance(STEP);
  expect(drive.slip).toBeGreaterThan(0);
});
