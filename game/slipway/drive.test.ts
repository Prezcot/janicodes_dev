import { expect, test } from "vitest";
import { controls } from "./controls";
import { createDrive } from "./drive";

test("the fastback pulls away, coasts when released and can stop on the road", () => {
  const drive = createDrive(0, 0);
  for (let i = 0; i < 120; i++) drive.step(0, true, false, false);
  const cruising = drive.speed;
  expect(cruising).toBeGreaterThan(12);
  expect(drive.distance).toBeGreaterThan(12);
  for (let i = 0; i < 30; i++) drive.step(0, false, false, false);
  expect(drive.speed).toBeLessThan(cruising);
  expect(drive.speed).toBeGreaterThan(cruising * 0.8);
  for (let i = 0; i < 120; i++) drive.step(0, false, true, false);
  expect(drive.speed).toBe(0);
});

test("a handbrake tap swings the tail out, then the car regains grip without stopping", () => {
  const drive = createDrive(0, 0);
  for (let i = 0; i < 120; i++) drive.step(0, true, false, false);
  for (let i = 0; i < 12; i++) drive.step(1, true, false, true);
  for (let i = 0; i < 8; i++) drive.step(1, true, false, false);
  expect(drive.slip).toBeGreaterThan(0.42);
  expect(drive.offset).toBeGreaterThan(0);
  for (let i = 0; i < 65; i++) drive.step(0, false, false, false);
  expect(Math.abs(drive.slip)).toBeLessThan(0.05);
  expect(drive.speed).toBeGreaterThan(12);
});

test("reset clears a slide in place, without sending the player back to the start", () => {
  const drive = createDrive(2, 1);
  for (let i = 0; i < 150; i++) drive.step(-1, true, false, i > 130);
  expect(drive.slip).toBeLessThan(-0.3);
  const at = drive.distance;
  drive.reset();
  drive.step(0, false, false, false);
  expect(drive.distance).toBe(at);
  expect([drive.offset, drive.slip, drive.speed]).toEqual([0, 0, 0]);
});

test.each([0, 1, 2])("each car can complete a lap of map %i and steer back from either edge", map => {
  for (let car = 0; car < 3; car++) {
    const drive = createDrive(car, map);
    let lap = false;
    for (let i = 0; i < 6000; i++) {
      const before = drive.distance;
      drive.step((Math.floor(i / 135) % 2) * 2 - 1, true, false, i % 135 < 12);
      if (Math.abs(drive.offset) > drive.road.width / 2 - 1) throw Error("Car went through the barrier");
      if (drive.distance < before) {
        lap = true;
        break;
      }
    }
    expect(lap).toBe(true);
    expect(drive.speed).toBeGreaterThan(15);
    expect(drive.road.at(0).point.distanceTo(drive.road.at(-0.1).point)).toBeLessThan(0.11);
    for (const dir of [-1, 1]) {
      for (let j = 0; j < 160; j++) drive.step(dir, true, false, false);
      expect(drive.offset * dir).toBeGreaterThan(3);
    }
  }
});

test("lifting the steering after a slide lets the car move off the edge", () => {
  const drive = createDrive(0, 0);
  for (let i = 0; i < 160; i++) drive.step(-1, true, false, false);
  const edge = drive.offset;
  expect(edge).toBeLessThan(-5);
  for (let i = 0; i < 65; i++) drive.step(0, true, false, false);
  expect(drive.offset).toBeGreaterThan(edge + 1);
});

test("a quick tap between frames initiates a slide, and pausing releases all controls", () => {
  const input = controls();
  const drive = createDrive(0, 0);
  input.press("KeyW", "gas");
  for (let i = 0; i < 140; i++) input.advance(drive);
  input.press("KeyD", "right");
  input.press("Space", "drift");
  input.release("Space");
  for (let i = 0; i < 25; i++) input.advance(drive);
  expect(drive.slip).toBeGreaterThan(0.39);
  input.press("touch1", "drift");
  input.clear();
  const speed = drive.speed;
  for (let i = 0; i < 80; i++) input.advance(drive);
  expect(drive.speed).toBeLessThan(speed);
  expect(Math.abs(drive.slip)).toBeLessThan(0.04);
});

test.each([-1, 1])("a scrape on side %i signals once, keeps moving and can happen again after pulling away", side => {
  const drive = createDrive(0, 0);
  for (let i = 0; i < 160; i++) drive.step(side, true, false, false);
  expect(drive.takeImpact()).toBe(side);
  const at = drive.distance;
  for (let i = 0; i < 30; i++) drive.step(side, true, false, false);
  expect(drive.takeImpact()).toBe(0);
  expect(drive.distance).toBeGreaterThan(at + 6);
  for (let i = 0; i < 65; i++) drive.step(0, true, false, false);
  for (let i = 0; i < 90; i++) drive.step(side, true, false, false);
  expect(drive.takeImpact()).toBe(side);
});

test("reset clears an impact that has not been drawn yet", () => {
  const drive = createDrive(0, 0);
  for (let i = 0; i < 160; i++) drive.step(1, true, false, false);
  drive.reset();
  expect(drive.takeImpact()).toBe(0);
});

test.each([0, 1, 2])("car %i can change the direction of a slide in a quarter second", car => {
  const drive = createDrive(car, 0);
  drive.speed = 24;
  for (let i = 0; i < 30; i++) drive.step(-1, true, false, i < 11);
  expect(drive.slip).toBeLessThan(-0.4);
  for (let i = 0; i < 15; i++) drive.step(1, true, false, false);
  expect(drive.slip).toBeGreaterThan(0);
  expect(drive.takeImpact()).toBe(0);
});

test.each([0, 1, 2])("car %i takes a tighter line with a tap and keeps its speed", car => {
  const grip = createDrive(car, 0);
  const drift = createDrive(car, 0);
  grip.speed = drift.speed = 24;
  for (let i = 0; i < 30; i++) {
    grip.step(1, true, false, false);
    drift.step(1, true, false, i < 12);
  }
  expect(drift.offset).toBeGreaterThan(grip.offset * 1.05);
  expect(drift.speed).toBeGreaterThan(grip.speed * 0.95);
  expect(drift.slip).toBeGreaterThan(0.4);
});

test.each([0, 1, 2])("car %i can cruise the coast but needs corrections on Pine Pass", car => {
  function lap(map: number, lookAhead: number | null) {
    const drive = createDrive(car, map);
    let hits = 0;
    let position = -1;
    let slowest = Infinity;
    let steer = 0;
    for (let i = 0; i < 5000 && drive.distance >= position; i++) {
      position = drive.distance;
      // Check three times a second. A late correction uses only the current position.
      if (lookAhead !== null && i % 20 === 0) {
        const line = drive.offset + lookAhead * drive.speed * Math.sin(drive.bearing);
        steer = Math.abs(line) > 3.1 ? -Math.sign(line) : 0;
      }
      drive.step(steer, true, false, false);
      if (drive.takeImpact()) hits++;
      if (i > 300) slowest = Math.min(slowest, drive.speed);
    }
    expect(drive.distance).toBeLessThan(position);
    expect(slowest).toBeGreaterThan(24);
    return hits;
  }
  expect(lap(0, null)).toBe(0);
  expect(lap(1, null)).toBeGreaterThan(0);
  expect(lap(1, 0)).toBeLessThanOrEqual(4);
  expect(lap(1, 0.3)).toBe(0);
});

test.each([0, 1, 2])("car %i can take a normal bend without breaking into a full drift", car => {
  const drive = createDrive(car, 0);
  drive.speed = 25;
  for (let i = 0; i < 42; i++) drive.step(1, true, false, false);
  expect(drive.slip).toBeLessThan(0.25);
  expect(drive.offset).toBeGreaterThan(1);
});

test("a new steering input wins over a held key, including brief touches and keyboard repeats", () => {
  const input = controls();
  const drive = createDrive(0, 0);
  input.press("KeyA", "left");
  input.press("KeyD", "right");
  input.press("KeyA", "left");
  input.advance(drive);
  expect(drive.steer).toBeGreaterThan(0);
  input.release("KeyD");
  input.advance(drive);
  expect(drive.steer).toBeLessThan(0);
  input.press(1, "right");
  input.release(1);
  input.advance(drive);
  expect(drive.steer).toBeGreaterThan(0);
  input.clear();
  drive.reset();
  input.advance(drive);
  expect(drive.steer).toBe(0);
});
