import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { theme } from "../../theme/theme";
import type { GameMap, Solid, Vec3 } from "../sim";
import { addDaylight, floorPrint } from "./landscape";
import { prints } from "./paper";

type Print = keyof typeof prints | "ground" | "deck";
type Bounds = Pick<Solid, "min" | "max">;

function sidePrint(solid: Solid, width: number, deck?: Solid): Print {
  switch (solid.kind) {
    case "low": return width > 2 ? "long" : "short";
    case "tall": return width > 3 ? "yard" : "pillar";
    case "crate": return "box";
    case "edge": return "fence";
    case "deck": return solid === deck ? "rim" : "step";
  }
}

function topPrint(solid: Solid, deck?: Solid): Print {
  switch (solid.kind) {
    case "low": return "cap";
    case "crate": return "lid";
    case "deck": return solid === deck ? "deck" : "step";
    case "edge":
    case "tall": return "pillar";
  }
}

/** The arrows always point up the slope. Use the plain edge of the print on the two triangular sides. */
function wedge(s: Solid) {
  const { axis, dir } = s.ramp!;
  const other = axis === 0 ? 2 : 0;
  const low = dir > 0 ? s.min[axis] : s.max[axis];
  const high = dir > 0 ? s.max[axis] : s.min[axis];
  const point = (u: number, y: number, v: number) => axis === 0 ? [u, y, v] : [v, y, u];
  const [y0, y1, v0, v1] = [s.min[1], s.max[1], s.min[other], s.max[other]];
  const a = point(low, y0, v0), b = point(low, y0, v1);
  const c = point(high, y0, v0), d = point(high, y0, v1);
  const e = point(high, y1, v0), f = point(high, y1, v1);
  const triangles = [a, b, f, a, f, e, c, e, f, c, f, d, a, e, c, b, d, f];
  const uv = triangles.flatMap((p, i) => i < 6 ? [(p[other] - v0) / (v1 - v0), (p[axis] - low) / (high - low)] : [0, 0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(triangles.flat(), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(triangles.map((_, i) => i));
  geo.computeVertexNormals();
  return geo;
}

/** Split level has one deck across the depth of the yard, plus a separate step and ramps. */
function floors(map: GameMap) {
  const [width, depth] = map.size;
  const deck = map.solids.find((s) => s.kind === "deck" && !s.ramp && s.max[2] - s.min[2] === depth);
  const yard: Bounds = { min: [-width / 2, 0, -depth / 2], max: [deck?.min[0] ?? width / 2, 0, depth / 2] };
  return { yard, deck };
}

/** Batch every face with the same print and draw all the ink outlines in one pass. */
export function buildWorld(map: GameMap) {
  const { yard, deck } = floors(map);
  const world = new THREE.Group();
  const batches = new Map<Print, THREE.BufferGeometry[]>();
  const lines: THREE.BufferGeometry[] = [];
  function add(key: Print, geometry: THREE.BufferGeometry) {
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key)!.push(geometry);
  }
  function top(key: Print, { min, max }: Bounds) {
    const plane = new THREE.PlaneGeometry(max[0] - min[0], max[2] - min[2]);
    add(key, plane.rotateX(-Math.PI / 2).translate((min[0] + max[0]) / 2, max[1], (min[2] + max[2]) / 2));
  }
  top("ground", yard);
  for (const solid of map.solids) {
    if (solid.ramp) {
      const slope = wedge(solid);
      add("ramp", slope);
      lines.push(new THREE.EdgesGeometry(slope, 20));
      continue;
    }
    const [x, y, z] = solid.min;
    const [x2, y2, z2] = solid.max;
    const w = x2 - x, h = y2 - y, d = z2 - z;
    const cx = x + w / 2, cy = y + h / 2, cz = z + d / 2;
    if (solid.kind !== "edge") {
      const box = new THREE.BoxGeometry(w, h, d).translate(cx, cy, cz);
      lines.push(new THREE.EdgesGeometry(box, 20));
    }
    top(topPrint(solid, deck), solid);
    const side = (length: number, angle: number, sx: number, sz: number) => {
      const key = sidePrint(solid, length, deck);
      const plane = new THREE.PlaneGeometry(length, h).rotateY(angle).translate(sx, cy, sz);
      if (key === "fence") {
        const uv = plane.attributes.uv;
        const repeat = Math.max(1, Math.round(length / 16));
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeat);
      }
      add(key, plane);
    };
    side(d, Math.PI / 2, x2, cz);
    side(d, -Math.PI / 2, x, cz);
    side(w, 0, cx, z2);
    side(w, Math.PI, cx, z);
  }
  for (const [key, faces] of batches) {
    const texture = key === "ground" ? floorPrint(map, yard) : key === "deck" ? floorPrint(map, deck!) : prints[key]();
    if (key === "fence") texture.wrapS = THREE.RepeatWrapping;
    const side = key === "ramp" ? THREE.DoubleSide : THREE.FrontSide;
    world.add(new THREE.Mesh(mergeGeometries(faces), new THREE.MeshLambertMaterial({ map: texture, side })));
  }
  if (lines.length) world.add(new THREE.LineSegments(mergeGeometries(lines), new THREE.LineBasicMaterial({ color: theme.game.edge })));
  addDaylight(world);
  // Only ground the shadow on the two flat floors. Shrink it at the exposed edge of the deck.
  function shadowSize([x, y]: Vec3) {
    if (y === 0) return 1;
    if (!deck || y !== deck.max[1]) return 0;
    return THREE.MathUtils.clamp((x - deck.min[0]) / 0.7, 0, 1);
  }
  return { world, shadowSize };
}
