import { Vector3, type Scene } from "three";
import { coast as c } from "../../theme/theme";
import { bridge, gallery, lighthouse, shift } from "./landmarks";
import { scenery, type Scenery } from "./shapes";
import type { Road } from "./route";

function tree(s: Scenery, p: Vector3, height: number, pine: boolean, random: () => number) {
  const crown = shift(p, 0, height * 0.61, 0);
  s.beam(shift(p, 0, -3, 0), crown, c.bark, height * 0.056);
  for (let j = 0; j < 3; j++) {
    if (pine) {
      const w = height * (0.56 - j * 0.09);
      s.add(s.cone, shift(crown, 0, height * (j - 1) * 0.18, 0), c.pine[j], w, height * 0.61, w, j);
    } else {
      const x = height * (j - 1) * 0.31;
      const leaf = shift(crown, x, (j === 1 ? 0.22 : 0.07) * height, height * (random() - 0.5) * 0.5);
      s.beam(shift(crown, 0, -height * 0.23, 0), leaf, c.bark, height * 0.035);
      s.add(s.rock, leaf, c.leaves[j], height * 0.84, height * 0.34, height * 0.82, j);
      s.add(s.rock, shift(leaf, -1, 1, -1), c.leaves[j + 1], height * 0.45, height * 0.27, height * 0.57, j);
    }
  }
}

function lamps(s: Scenery, p: Vector3, h: number, side: number) {
  const top = shift(p, 0, 7.5, 0);
  const bulb = shift(top, -2.5 * side * Math.cos(h), 0.3, -2.5 * side * Math.sin(h));
  s.beam(p, top, c.bridge, 0.19);
  s.beam(top, bulb, c.nightRail, 0.14);
  s.add(s.light, bulb, c.light, 1.1, 0.23, 0.48, h);
}

export function decorate(scene: Scene, road: Road, map: number) {
  const kit = scenery(scene);
  let seed = 853;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const night = map === 2;
  const edge = road.width / 2;
  const count = Math.ceil(road.length / 5);
  if (night) bridge(kit);
  if (map === 0) {
    lighthouse(kit, road);
    gallery(kit, road);
    // Frame the approach to the lighthouse without hiding its lantern.
    tree(kit, road.at(15, 13).point, 10.4, false, random);
  }
  for (let i = 0; i < count; i++) {
    const d = i / count * road.length;
    const { heading } = road.at(d);
    for (const side of [-1, 1]) {
      const x = side * (edge + 0.45);
      const { point } = road.at(d, x);
      if (night || side < 0 || map === 1) {
        const next = road.at((i + 1) / count * road.length, x).point;
        kit.beam(shift(point, 0, 0.67, 0), shift(next, 0, 0.67, 0), night ? c.nightRail : c.rail, 0.23);
        kit.add(kit.box, shift(point, 0, 0.32, 0), night ? c.bridge : c.post, 0.16, 0.85, 0.19, heading);
        if (i % 3 === 0) kit.add(kit.light, shift(point, 0, 0.84, 0), night ? c.light : c.chalk, 0.16, 0.15, 0.16);
      }
      if (night) {
        if (i % 6 === 0) lamps(kit, point, heading, side);
        continue;
      }
      if (side < 0 && map === 0) continue;
      const bank = road.at(d, side * (edge + 7 + random() * 3)).point;
      const h = 3 + random() * 5;
      kit.add(kit.rock, bank, random() < 0.56 ? c.cliff[map] : c.grass[map], 8, h, 9, random());
      const planted = map === 1 || d > 112 && random() < 0.51;
      if (planted) tree(kit, shift(bank, 0, 2.5, 0), 5 + random() * 9, map === 1, random);
      if (map === 1) {
        tree(kit, shift(road.at(d, side * (edge + 12)).point, 0, 3, 0), 13 + random() * 11, true, random);
      }
      const bush = road.at(d, side * (edge + 3.2)).point;
      kit.add(kit.rock, shift(bush, 0, 0.5, 0), c.leaves[i % 4], 2 + random(), 1.1 + random(), 2.5);
      for (let j = 0; j < 6; j++) {
        const flower = road.at(d + random() * 5, side * (edge + 0.55 + random() * 1.6)).point;
        kit.add(kit.cone, shift(flower, 0, 0.16, 0), c.meadow, 0.22, 0.67, 0.2);
        kit.add(kit.box, shift(flower, 0, 0.45, 0), c.wildflower[j % 3], 0.14, 0.13, 0.14);
      }
    }
  }
  kit.finish();
}
