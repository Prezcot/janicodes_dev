import { expect, test } from "vitest";
import { createRevs } from "./revs";

test("under steady throttle the engine climbs, dips on each upshift and settles at cruising speed", () => {
  const engine = createRevs();
  const pulls = Array.from({ length: 101 }, (_, i) => engine.update(i / 100, true, 0));
  const shifts = pulls.filter((sound, i) => i > 0 && sound.pitch < pulls[i - 1].pitch);
  expect(shifts).toHaveLength(3);
  expect(pulls[25].pitch).toBeGreaterThan(pulls[0].pitch * 2);
  expect(shifts.every(sound => sound.shift)).toBe(true);
  for (let i = 0; i < 50; i++) expect(engine.update(1, true, 0).shift).toBe(false);
});

test("small speed changes during a drift do not keep changing gear, slowing down still does", () => {
  const engine = createRevs();
  engine.update(0.4, true, 0);
  for (const pace of [0.35, 0.37, 0.33, 0.36]) expect(engine.update(pace, true, 0.48).shift).toBe(false);
  expect(engine.update(0.22, false, 0).shift).toBe(true);
  expect(engine.update(0.22, false, 0).shift).toBe(false);
});

test("a throttle lift releases boost once, with no false hiss on pause or reset", () => {
  const engine = createRevs();
  engine.update(0.1, true, 0);
  expect(engine.update(0.1, false, 0).release).toBe(false);
  engine.update(0.75, true, 0.5);
  expect(engine.update(0.74, false, 0.45).release).toBe(true);
  expect(engine.update(0.73, false, 0.4).release).toBe(false);
  engine.update(0.77, true, 0);
  engine.pause();
  expect(engine.update(0.77, false, 0).release).toBe(false);
  engine.update(0.81, true, 0);
  engine.reset();
  expect(engine.update(0, false, 0)).toMatchObject({ shift: false, release: false });
});
