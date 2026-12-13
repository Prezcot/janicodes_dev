import * as T from "three";
import { alpha, coast as c } from "../../theme/theme";
import type { Road } from "./route";

function asphalt(map: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = c.road[map];
  ctx.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const fade = Math.cos(x * Math.PI / 64);
    ctx.fillStyle = alpha(fade > 0 ? c.grain : c.rail, 0.003);
    ctx.fillRect(x, 0, 12, 1024);
  }
  const edge = ctx.createLinearGradient(0, 0, 512, 0);
  for (const p of [0, 0.09, 0.91, 1]) edge.addColorStop(p, alpha(c.grain, p === 0 || p === 1 ? 0.4 : 0));
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 512, 1024);
  ctx.fillStyle = c.chalk;
  for (const x of [18, 488]) ctx.fillRect(x, 0, 6, 1024);
  ctx.fillStyle = map === 2 ? c.stripe : c.chalk;
  for (let i = 0; i < 4; i++) ctx.fillRect(253, 256 * i + 60, 6, 100);
  const data = ctx.getImageData(0, 0, 512, 1024);
  for (let i = 0; i < data.data.length; i += 4) {
    const shift = (Math.random() - 0.5) * 23;
    for (let j = 0; j < 3; j++) data.data[i + j] += shift;
  }
  ctx.putImageData(data, 0, 0);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Cross-sections from the cliff edge to the high ground, measured from the centre stripe. */
export function ground(scene: T.Scene, road: Road, map: number) {
  const edge = road.width / 2;
  const pass = map === 1;
  const harbour = map === 2;
  const repeats = Math.round(road.length / 32);
  function strip(left: number, right: number, material: T.Material, rise: (x: number, distance: number) => number) {
    const positions = [];
    const uv = [];
    const indices = [];
    for (let i = 0; i <= road.count; i++) {
      const d = road.length * i / road.count;
      for (const x of [left, right]) {
        const { point } = road.at(d, x);
        positions.push(point.x, point.y + rise(x, d), point.z);
        uv.push(x === left ? 0 : 1, i * repeats / road.count);
      }
      const j = i * 2;
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const asphaltMaterial = new T.MeshPhongMaterial({
    map: asphalt(map), specular: harbour ? c.nightRail : c.stone[0], shininess: harbour ? 38 : 12,
  });
  strip(-edge, edge, asphaltMaterial, () => 0);
  for (const side of [-1, 1]) {
    const hill = pass || (side > 0 && !harbour);
    const shoulder = new T.MeshLambertMaterial({ color: hill ? c.grass[map] : c.stone[map], side: T.DoubleSide });
    const top = (x: number, d: number) => {
      const t = Math.abs(x) - edge;
      const ripple = Math.sin(road.length === d ? 0 : d / road.length * Math.PI * 34);
      return hill ? Math.max(0, t - 1.5) * (0.34 + 0.18 * ripple) : 0;
    };
    const lip = edge + (hill ? 14 : 1.6);
    strip(side * edge, side * (edge + 1.5), shoulder, top);
    strip(side * (edge + 1.5), side * lip, shoulder, top);
    const wall = new T.MeshLambertMaterial({ color: c.cliff[map], side: T.DoubleSide });
    strip(side * lip, side * (lip + 5), wall, (x, d) => Math.abs(x) === lip ? top(x, d) : -45);
  }
}

export function sky(scene: T.Scene, night: boolean) {
  const texture = new T.TextureLoader().load(night ? "/slipway/twilight.webp" : "/slipway/sunset.webp");
  texture.colorSpace = T.SRGBColorSpace;
  // The distant horizon stays level. Terrain, guardrails, trees and buildings have real depth.
  const geometry = new T.CylinderGeometry(600, 600, 764, 96, 1, true);
  const uv = geometry.getAttribute("uv");
  // Give the forward arc enough of the panorama to keep the setting sun round.
  for (let i = 0; i < uv.count; i++) {
    const u = 1 - uv.getX(i);
    uv.setX(i, u - 0.152 * Math.sin(2 * Math.PI * u));
  }
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map: texture, side: T.BackSide, fog: false, depthWrite: false }));
  mesh.rotation.y = night ? 0.07 : -0.035;
  mesh.renderOrder = -10;
  scene.add(mesh);
  return { mesh, texture };
}
