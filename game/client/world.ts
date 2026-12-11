import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TUNING } from "../sim";
import { theme } from "../../theme/theme";
import { FigureSkins, gripFaces, pistolLook, slideFaces } from "./skins";

const C = theme.game;

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The pistol and a folded-paper hand, drawn in front of the camera. */
export function buildViewModel(colour: string, skin = 0) {
  const group = new THREE.Group();
  const look = pistolLook(skin, colour), finish = { detail: 4, transparent: false };
  const paper = new THREE.MeshLambertMaterial({ color: colour, flatShading: true });
  const ink = new THREE.LineBasicMaterial({ color: C.edge });
  const part = (geo: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number, rx = 0) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z); mesh.rotation.x = rx;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), ink));
    group.add(mesh);
  };
  part(new THREE.BoxGeometry(0.05, 0.075, 0.26), slideFaces(look, finish), 0, 0.03, -0.06);
  part(new THREE.BoxGeometry(0.045, 0.13, 0.065), gripFaces(look, finish), 0, -0.06, 0.03, -0.25);
  part(new THREE.CylinderGeometry(0.05, 0.075, 0.5, 4), paper, 0.01, -0.13, 0.27, Math.PI / 2 - 0.25);
  group.add(new THREE.HemisphereLight(C.light.sky, C.light.hand, 2.2));
  return group;
}

/** A bullet hole: a dark centre with a torn paper ring. */
export function bulletHoleTexture() {
  const texture = canvasTexture(64, (g, s) => {
    const c = s / 2;
    g.fillStyle = C.wall;
    g.beginPath();
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, r = 15 + ((i * 7) % 5) * 2; g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); }
    g.fill();
    g.strokeStyle = C.edge; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = C.hole; g.beginPath(); g.arc(c, c, 9, 0, Math.PI * 2); g.fill();
  });
  return texture;
}

/** Build a single paper surface and ink outline for each pose. */
function paperPose(colour: string, crouched: boolean) {
  const paper = new THREE.Color(colour);
  const dark = paper.clone().multiplyScalar(0.72);
  const cream = new THREE.Color(C.collar);
  const surfaces: THREE.BufferGeometry[] = [];
  const outlines: THREE.BufferGeometry[] = [];
  function piece(geometry: THREE.BufferGeometry, tint: THREE.Color, x: number, y: number, z: number, outline = true) {
    geometry.translate(x, y, z);
    if (outline) outlines.push(new THREE.EdgesGeometry(geometry, 20));
    const surface = geometry.index ? geometry.toNonIndexed() : geometry;
    surface.deleteAttribute("uv");
    const colours = new Float32Array(surface.attributes.position.count * 3);
    for (let i = 0; i < colours.length; i += 3) tint.toArray(colours, i);
    surface.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    surfaces.push(surface);
  }

  const leg = 0.42;
  const bend = crouched ? 1.35 : 0;
  const lean = crouched ? 0.5 : 0;
  const knee = leg * Math.cos(bend);
  const kneeZ = leg * Math.sin(bend);
  const up = (d: number) => 2 * knee + d * Math.cos(lean);
  const out = (d: number) => d * Math.sin(lean);
  for (const x of [-0.13, 0.13]) {
    piece(new THREE.CylinderGeometry(0.12, 0.085, leg, 4).rotateX(-bend), dark, x, 1.5 * knee, kneeZ / 2);
    piece(new THREE.CylinderGeometry(0.085, 0.05, leg, 4).rotateX(bend), dark, x, knee / 2, kneeZ / 2);
    piece(new THREE.BoxGeometry(0.156, 0.096, 0.224).rotateY(Math.sign(x) * 0.12), dark, x, 0.048, 0.048);
  }
  const torso = new THREE.CylinderGeometry(0.33, 0.17, 0.62, 5).scale(1, 1, 0.62);
  piece(torso.rotateY(Math.PI).rotateX(lean), paper, 0, up(0.31), out(0.31));
  piece(new THREE.CylinderGeometry(0.075, 0.04, 0.56, 4).rotateZ(-0.14), paper, -0.36, up(0.3), out(0.3));
  piece(new THREE.CylinderGeometry(0.075, 0.04, 0.56, 4).rotateX(-Math.PI / 2), paper, 0.33, up(0.52), out(0.52) + 0.3);

  piece(new THREE.IcosahedronGeometry(0.218), paper, 0, up(0.84), out(0.84));
  piece(new THREE.BoxGeometry(0.325, 0.125, 0.101), new THREE.Color(C.visor), 0, up(0.86), out(0.86) + 0.15, false);
  for (const x of [-0.072, 0.072]) {
    piece(new THREE.BoxGeometry(0.042, 0.063, 0.009), cream, x, up(0.86), out(0.86) + 0.202, false);
  }
  piece(new THREE.CylinderGeometry(0.214, 0.176, 0.106, 5).scale(1, 1, 0.84), cream, 0, up(0.63), out(0.63));
  const flap = new THREE.BufferGeometry();
  const corners = [-0.19, 0.02, 0.107, 0, -0.165, 0.188, 0.19, 0.02, 0.107];
  flap.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
  flap.computeVertexNormals();
  piece(flap.rotateX(lean), cream, 0, up(0.63), out(0.63));

  const shape = mergeGeometries(surfaces);
  shape.computeBoundingBox();
  const height = crouched ? TUNING.crouchHeight : TUNING.standHeight;
  return { shape, edges: mergeGeometries(outlines), scaleY: height / shape.boundingBox!.max.y, handY: up(0.57), handZ: out(0.57) + 0.62 };
}

/** Match and lobby share a figure. Each pose stays in the group so discard frees both. */
export function buildFigure(colour: string, skin = 0, skins = new FigureSkins()) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.rotation.y = Math.PI; // Parts face +z. Yaw 0 looks toward -z.
  root.add(body);
  const paper = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true });
  const ink = new THREE.LineBasicMaterial({ color: C.fold, transparent: true });
  const { faces: pistol, release } = skins.acquire(pistolLook(skin, colour));
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.26), pistol);
  gun.add(new THREE.LineSegments(new THREE.EdgesGeometry(gun.geometry, 20), ink));
  body.add(gun);
  const materials = [paper, ink, ...pistol];
  const footprint = new THREE.CircleGeometry(0.4, 12).scale(1.4, 0.8, 1).rotateX(-Math.PI / 2).translate(-0.14, 0.01, 0.12);
  const shadow = new THREE.Mesh(footprint, new THREE.MeshBasicMaterial({ color: C.edge, transparent: true, depthWrite: false }));
  shadow.visible = false;
  root.add(shadow);
  function makePose(crouched: boolean) {
    const { shape, edges, scaleY, handY, handZ } = paperPose(colour, crouched);
    const mesh = new THREE.Mesh(shape, paper);
    mesh.add(new THREE.LineSegments(edges, ink));
    body.add(mesh);
    return { mesh, scaleY, handY, handZ };
  }
  const standing = makePose(false);
  let ducked: typeof standing | undefined;
  let current: typeof standing | undefined;
  function pose(crouched: boolean) {
    const next = crouched ? (ducked ??= makePose(true)) : standing;
    if (current === next) return;
    if (current) current.mesh.visible = false;
    current = next;
    current.mesh.visible = true;
    body.scale.set(0.96, current.scaleY, 0.96);
    gun.position.set(0.33, current.handY, current.handZ);
  }
  pose(false);
  return {
    root,
    pose,
    dispose() {
      release();
      discard(root);
    },
    ground(size: number) {
      shadow.visible = size > 0;
      shadow.rotation.y = -root.rotation.y;
      shadow.scale.set(size, 1, size);
    },
    opacity(value: number) {
      for (const material of materials) material.opacity = value;
      shadow.material.opacity = value * 0.25;
    },
  };
}

/** Free the shapes, materials, and textures of an object that is no longer shown. */
export function discard(root: THREE.Object3D) {
  const materials = new Set<THREE.Material>();
  const shapes = new Set<THREE.BufferGeometry>();
  root.traverse((part) => {
    if (!(part instanceof THREE.Mesh || part instanceof THREE.Line)) return;
    if (part instanceof THREE.InstancedMesh) part.dispose();
    shapes.add(part.geometry);
    for (const material of [part.material].flat()) materials.add(material);
  });
  for (const shape of shapes) shape.dispose();
  for (const material of materials) {
    if ("map" in material && material.map instanceof THREE.Texture) material.map.dispose();
    material.dispose();
  }
}
