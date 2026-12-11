import * as THREE from "three";
import { alpha, theme } from "../../theme/theme";
import type { GameMap, Solid } from "../sim";
import { glider, paint, polygon, rect, stripes } from "./paper";

const C = theme.game;
const SUN = new THREE.Vector3(16, 30, -13);
const WIDTH = 4096;
const BASE = 512;

/** The panorama wraps horizontally. Draw the folds that cross the join on both ends. */
function panorama(g: CanvasRenderingContext2D) {
  const wrap = (x: number, radius: number, draw: (x: number) => void) => {
    draw(x);
    if (x - radius < 0) draw(x + WIDTH);
    if (x + radius > WIDTH) draw(x - WIDTH);
  };
  // Keep the cutouts identical on each visit without changing the game's random sequence.
  let seed = 89048;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  g.fillStyle = C.sun;
  g.beginPath();
  g.arc(530, 165, 59, 0, Math.PI * 2);
  g.fill();

  for (let i = 0; i < 18; i++) {
    const y = 86 + random() * 170;
    const w = 42 + random() * 155;
    wrap(i * 235 + 40, w, (x) => {
      polygon(g, C.cloud, [x - w * 0.52, y], [x - w * 0.32, y - 11], [x - w * 0.15, y - 11], [x - w * 0.04, y - 28],
        [x + w * 0.13, y - 28], [x + w * 0.23, y - 16], [x + w * 0.35, y - 16], [x + w * 0.55, y]);
      polygon(g, C.cloudFold, [x - w * 0.4, y], [x + w * 0.25, y + 9], [x + w * 0.56, y]);
    });
  }
  for (const [layer, colours] of C.mountains.entries()) {
    for (let peak = 40; peak < WIDTH; peak += 126 + random() * 164) {
      const w = 100 + random() * 180;
      const y = 305 + layer * 50 - random() * (layer === 0 ? 92 : 58);
      const fold = random() * w * 0.85;
      wrap(peak, w, (x) => {
        polygon(g, colours.shade, [x - w, BASE], [x, y], [x + w, BASE]);
        polygon(g, colours.light, [x - w, BASE], [x, y], [x - fold, BASE]);
        polygon(g, alpha(C.snow, 0.12), [x - w, BASE], [x, y], [x - w * 0.41, BASE]);
        if (layer === 0 && y < 269) {
          const snowline = y + (BASE - y) * 0.24;
          polygon(g, C.snow, [x - w * 0.24, snowline], [x, y], [x + w * 0.24, snowline],
            [x + w * 0.06, y + 46], [x - w * 0.04, y + 67], [x - w * 0.1, y + 52]);
        }
      });
    }
  }
  for (let i = 0; i < 4; i++) glider(g, i * 1024 + 185, 150 + random() * 75, 0.49);
}

export function addDaylight(world: THREE.Group) {
  const map = paint(WIDTH, BASE, 0.5, C.sky, panorama);
  map.wrapS = THREE.RepeatWrapping;
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 55, 128, 1, true), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide }));
  sky.rotation.y = 0.22;
  sky.position.y = 20.625;
  const sun = new THREE.DirectionalLight(C.light.sun, 1.08);
  sun.position.copy(SUN);
  world.add(sky, sun, new THREE.HemisphereLight(C.light.sky, C.light.ground, 2.58));
}

/** Project the static boxes onto the two floors once, using the direction of the daylight. */
function shade(g: CanvasRenderingContext2D, solid: Solid, floor: number) {
  if (solid.ramp || solid.min[1] > floor || solid.max[1] <= floor) return;
  const [x, , z] = solid.min;
  const [x2, height, z2] = solid.max;
  const dx = -(height - floor) * SUN.x / SUN.y;
  const dz = -(height - floor) * SUN.z / SUN.y;
  polygon(g, alpha(C.shadow, 0.2), [x, z], [x + dx, z + dz], [x + dx, z2 + dz], [x2 + dx, z2 + dz], [x2, z2], [x2, z]);
  g.save();
  g.shadowColor = alpha(C.edge, 0.65);
  g.shadowBlur = 5;
  rect(g, alpha(C.trim, 0.5), x - 0.02, z - 0.02, x2 - x + 0.04, z2 - z + 0.04);
  g.restore();
}

export function floorPrint(map: GameMap, floor: Pick<Solid, "min" | "max">) {
  const deck = floor.max[1] > 0;
  const unit = 48;
  const w = (floor.max[0] - floor.min[0]) * unit;
  const h = (floor.max[2] - floor.min[2]) * unit;
  return paint(w, h, 0.5, deck ? C.deck : C.floor, (g) => {
    const line = alpha(deck ? C.deckInk : C.print, 0.27);
    const mark = alpha(C.print, 0.25);
    const tile = 2 * unit;
    for (let x = 0; x <= w; x += tile) {
      rect(g, line, x, 0, 1.5, h);
      for (let y = 0; y <= h; y += tile) {
        rect(g, mark, x - 4, y - 0.5, 9, 1);
        rect(g, mark, x - 0.5, y - 4, 1, 9);
      }
    }
    for (let y = 0; y <= h; y += tile) rect(g, line, 0, y, w, 1.5);
    if (deck) {
      rect(g, C.paper, 3, 0, 6, h);
      stripes(g, alpha(C.deckInk, 0.5), 13, 0, 9, h, 12);
    }
    g.scale(unit, unit);
    g.translate(-floor.min[0], -floor.min[2]);
    for (const solid of map.solids) shade(g, solid, floor.max[1]);
  });
}
