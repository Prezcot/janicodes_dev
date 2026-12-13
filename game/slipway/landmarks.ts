import * as T from "three";
import { coast as c } from "../../theme/theme";
import type { Scenery } from "./shapes";
import type { Road } from "./route";

export const shift = (p: T.Vector3, x: number, y: number, z: number) => new T.Vector3(p.x + x, p.y + y, p.z + z);

export function lighthouse(s: Scenery, road: Road) {
  const base = road.at(87, 17).point;
  const p = (y: number) => shift(base, 0, y, 0);
  s.add(s.rock, p(-4), c.grass[0], 19, 14, 23);
  for (let i = 0; i < 6; i++) {
    const width = 6.4 - i * 0.46;
    s.add(new T.CylinderGeometry((width - 0.46) / 2, width / 2, 2.8, 18), p(3.4 + i * 2.8), c.chalk, 1, 1, 1);
    s.add(s.box, shift(p(3.5 + i * 2.8), 0, 0, width / 2 - 0.1), c.trim, 0.55, 1.05, 0.25);
  }
  s.add(new T.CylinderGeometry(0.5, 0.5, 1, 16), p(19), c.red, 5, 0.6, 5);
  s.add(s.light, p(20.25), c.lamp, 2.8, 2.4, 2.8);
  for (let i = 0; i < 12; i++) {
    const x = Math.cos(i * Math.PI / 6);
    const z = Math.sin(i * Math.PI / 6);
    s.add(s.box, shift(p(20.2), 1.75 * x, 0, 1.75 * z), c.trim, 0.15, 2.6, 0.15);
  }
  s.add(s.cone, p(22.6), c.red, 5.6, 2.4, 5.6);
  s.add(s.box, p(24.2), c.trim, 0.12, 1.6, 0.12);
  s.add(s.box, shift(base, 5, 3, 1), c.chalk, 8, 5, 5);
  s.add(s.box, shift(base, 5, 5.7, 1), c.red, 9, 0.6, 6);
}

export function bridge(s: Scenery) {
  const point = (d: number, y: number, side: number) => new T.Vector3(d, y, -84 - d * 0.35 + side * 6);
  s.add(s.box, point(-20, 34, 0), c.bridge, 590, 2.6, 12, -Math.atan(0.35));
  for (const x of [-240, -40, 160]) {
    for (const side of [-1, 1]) s.beam(point(x, -12, side), point(x, 92, side), c.bridge, 3);
    for (const y of [18, 68, 87]) s.beam(point(x, y, -1), point(x, y, 1), c.bridge, 2.5);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 80; i++) {
      const at = (t: number) => point(t * 5 - 240, 42 + 49 * ((t % 40 - 20) / 20) ** 2, side);
      const post = point(i * 5 - 240, 36, side);
      const a = point(i * 5 - 240, i % 2 ? 31 : 35, side);
      const b = point(i * 5 - 235, i % 2 ? 35 : 31, side);
      s.beam(a, b, c.bridge, 0.6);
      s.beam(at(i), at(i + 1), c.nightRail, 0.65);
      s.beam(at(i), post, c.nightRail, 0.24);
      s.add(s.light, at(i), c.light, 0.6, 0.6, 0.6);
      s.add(s.light, post, c.light, 0.36, 0.36, 0.36);
    }
  }
}

export function gallery(s: Scenery, road: Road) {
  const side = road.width / 2 + 0.8;
  for (let i = 0; i < 16; i++) {
    const d = road.length * 0.51 + i * 5;
    const { point, heading } = road.at(d);
    s.add(s.box, shift(point, 0, 7.9, 0), c.stone[1], side * 2 + 3, 1.6, 6.4, heading);
    for (const sign of [-1, 1]) {
      const foot = road.at(d, side * sign).point;
      s.add(s.box, shift(foot, 0, 3, 0), c.cliff[0], 1.2, 9, sign === -1 ? 1.4 : 5.9, heading);
      s.add(s.light, shift(road.at(d, sign * 6).point, 0, 6.9, 0), c.lamp, 0.6, 0.16, 2.3, heading);
    }
  }
}
