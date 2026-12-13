import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Each station describes the width at the belt line, the sill and the crown of the panel.
type Section = [z: number, width: number, base: number, height: number, crownWidth: number];
type Point = [x: number, y: number, z: number];

export function piping(positions: Point[], radius: number) {
  const curve = new T.CatmullRomCurve3(positions.map(p => new T.Vector3(...p)));
  return new T.TubeGeometry(curve, positions.length * 4, radius, 8);
}

/** Follow two continuous curves along the car. Lift the lower edge around the wheels. */
export function shell(sections: Section[], axles: number[] = []) {
  const belt = new T.CatmullRomCurve3(sections.map(([z, x, y]) => new T.Vector3(x, y, z)));
  const crown = new T.CatmullRomCurve3(sections.map(([z, , , y, x]) => new T.Vector3(x, y, z)));
  const vertices: number[] = [];
  const indices: number[] = [];
  const steps = axles.length ? 160 : sections.length * 6;
  let stride = 0;
  for (let i = 0; i <= steps; i++) {
    const { x: width, y: base, z } = belt.getPoint(i / steps);
    const { x: top, y: high } = crown.getPoint(i / steps);
    let low = base;
    for (const axle of axles) {
      const dz = Math.abs(z - axle);
      if (dz < 0.412) low = 0.346 + Math.sqrt(0.412 ** 2 - dz ** 2);
    }
    const r = Math.min(0.088, (high - low) * 0.29);
    const edge = [
      [width - r, low], [width - r * 0.41, low + r * 0.16], [width - r * 0.17, low + r * 0.48],
      [width, low + r], [width + r * 0.055, low + (high - low) * 0.48],
      [top + r * 0.75, high - r * 1.14], [top + r * 0.56, high - r * 0.77],
      [top + r * 0.3, high - r * 0.53], [top, high - r * 0.38],
      [top * 0.8, high - r * 0.16], [top * 0.47, high - r * 0.04], [top * 0.2, high],
    ];
    stride = edge.length * 2;
    for (const [x, y] of edge) vertices.push(-x, y, z);
    for (const [x, y] of edge.reverse()) vertices.push(x, y, z);
  }
  const tail = steps * stride;
  for (let j = 0; j < tail; j++) {
    const b = (j + 1) % stride ? j + 1 : j + 1 - stride;
    indices.push(j, j + stride, b, b, j + stride, b + stride);
  }
  // Separate cap normals keep the rear panel flat where it meets the curved quarter panels.
  const end = tail + stride;
  vertices.push(...vertices.slice(0, stride * 3), ...vertices.slice(tail * 3));
  for (let i = 1; i < stride - 1; i++) {
    indices.push(end, end + i, end + i + 1, end + stride, end + stride + i + 1, end + stride + i);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function panels(length: number, hatch: boolean, gt: boolean) {
  const axles = [-length + 0.76, length - 0.74];
  const roof = hatch ? 1.52 : gt ? 1.29 : 1.35;
  const cabin = hatch ? 1.27 : gt ? 0.48 : 0.55;
  const end = hatch ? 1.81 : gt ? 1.57 : 1.79;
  const body = shell([
    [-length, 0.79, 0.27, gt ? 0.57 : 0.64, 0.73],
    [-length + 0.08, 0.92, 0.21, 0.71, 0.81],
    [-length + 0.28, 0.97, 0.185, 0.797, 0.88],
    [axles[0], 1.012, 0.18, 0.866, 0.91], [-0.78, 0.974, 0.185, 0.882, 0.879],
    [0.05, 0.958, 0.17, 0.891, 0.88], [0.76, 0.992, 0.183, 0.907, 0.9],
    [axles[1], 1.033, 0.198, 0.942, 0.94],
    [length - 0.25, 0.998, 0.235, 0.947, 0.923],
    [length - 0.08, 0.964, 0.275, 0.916, 0.896],
    [length, 0.906, 0.319, 0.873, 0.85],
  ], axles);
  const glass = shell([
    [-1.14, 0.865, 0.805, 0.89, 0.78], [-0.74, 0.88, 0.824, roof - 0.227, 0.736],
    [-0.325, 0.881, 0.825, roof - 0.047, 0.69], [-0.08, 0.88, 0.824, roof, 0.69],
    [cabin - 0.15, 0.878, 0.825, roof - 0.007, 0.699],
    [cabin, 0.88, 0.824, roof - 0.031, 0.705],
    [(cabin + end) / 2, 0.888, 0.84, (roof + 0.921) / 2, 0.755], [end, 0.859, 0.853, 0.928, 0.8],
  ]);
  const canopy = shell([
    [-0.36, 0.708, roof - 0.088, roof - 0.038, 0.672],
    [-0.15, 0.745, roof - 0.058, roof + 0.018, 0.676],
    [0.04, 0.743, roof - 0.043, roof + 0.032, 0.68],
    [cabin - 0.138, 0.742, roof - 0.054, roof + 0.018, 0.689],
    [cabin + 0.016, 0.717, roof - 0.079, roof - 0.016, 0.694],
  ]);
  return { body, glass, canopy, axles, roof, cabin, end };
}

// Weld stationary details into one draw per finish. Wheels keep independent transforms.
export function parts() {
  const pieces = new Map<T.Material, T.BufferGeometry[]>();
  function add(material: T.Material, shape: T.BufferGeometry, x = 0, y = 0, z = 0) {
    if (!pieces.has(material)) pieces.set(material, []);
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.deleteAttribute("uv");
    pieces.get(material)!.push(g.translate(x, y, z));
  }
  function block(material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0.012) {
    add(material, new RoundedBoxGeometry(w, h, d, 2, bevel), x, y, z);
  }
  function assemble(parent: T.Group) {
    for (const [material, shapes] of pieces) {
      const mesh = new T.Mesh(mergeGeometries(shapes), material);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
  return { add, block, assemble };
}
