import * as T from "three";
import { alpha, coast as c } from "../../theme/theme";
import { panels, parts, piping, shell } from "./coachwork";
import { softSpot } from "./shapes";
import { wheels } from "./wheels";

function tailPanel(body: T.Group, length: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 72;
  const ctx = canvas.getContext("2d")!;
  const shade = ctx.createLinearGradient(0, 0, 0, canvas.height);
  shade.addColorStop(0, alpha(c.soot, 0.75));
  shade.addColorStop(0.22, alpha(c.chalk, 0.15));
  shade.addColorStop(0.48, alpha(c.lens, 0.12));
  shade.addColorStop(1, alpha(c.soot, 0.64));
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 768, 72);
  ctx.fillStyle = alpha(c.soot, 0.29);
  for (let y = 2; y < 72; y += 5) ctx.fillRect(0, y, 768, 2);
  ctx.font = "bold 27px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = c.silver;
  ctx.fillText("S L I P W A Y", 384, 46);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const decal = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const panel = new T.Mesh(new T.PlaneGeometry(1.78, 0.16), decal);
  panel.position.set(0, 0.65, length + 0.092);
  body.add(panel);
}

export function vehicle(index: number, sky: T.Texture, night: boolean) {
  const hatch = index === 1;
  const gt = index === 2;
  const root = new T.Group();
  const body = new T.Group();
  root.add(body);
  const length = hatch ? 1.93 : gt ? 2.31 : 2.18;
  const finish = { envMap: sky, combine: T.MixOperation };
  const paint = new T.MeshPhongMaterial({ ...finish, color: c.paint[index], reflectivity: 0.076, shininess: 38, specular: c.highlight });
  const glass = new T.MeshPhongMaterial({ ...finish, color: c.glass, reflectivity: 0.14, shininess: 88 });
  const trim = new T.MeshPhongMaterial({ color: c.trim, shininess: 20 });
  const tire = new T.MeshLambertMaterial({ color: c.soot });
  const metal = new T.MeshPhongMaterial({ ...finish, color: c.silver, reflectivity: 0.33, shininess: 82 });
  const brake = new T.MeshBasicMaterial({ color: c.tail });
  const lens = new T.MeshPhongMaterial({ color: c.lens, shininess: 50 });
  const amber = new T.MeshBasicMaterial({ color: c.amber });
  const headlight = new T.MeshBasicMaterial({ color: c.lamp });
  const { add, block, assemble } = parts();
  const { body: hull, glass: windows, canopy, roof, axles, cabin, end } = panels(length, hatch, gt);
  add(paint, hull);
  add(glass, windows);
  add(paint, canopy);
  block(tire, 0, 0.372, 0, 1.62, 0.385, length * 1.92, 0.115);
  add(paint, shell([
    [length - 0.32, 0.96, 0.245, 0.49, 0.95], [length - 0.07, 0.965, 0.244, 0.51, 0.932],
    [length + 0.052, 0.932, 0.26, 0.512, 0.902], [length + 0.09, 0.872, 0.29, 0.473, 0.849],
  ]));
  block(trim, 0, 0.245, length - 0.042, 1.715, 0.067, 0.211, 0.031);
  block(trim, 0, 0.454, -length, 1.56, 0.148, 0.063, 0.031);
  block(trim, 0, 0.646, length - 0.004, 1.862, 0.214, 0.104, 0.046);
  block(lens, 0, 0.65, length + 0.038, 1.792, 0.174, 0.035, 0.016);
  block(gt ? brake : tire, 0, 0.651, length + 0.05, 0.783, gt ? 0.039 : 0.17, 0.029);
  block(metal, 0, 0.82, length + 0.009, 0.073, 0.033, 0.012);
  if (!gt) block(brake, 0, 0.937, length - 0.016, 0.433, 0.023, 0.057);
  const spoilerY = hatch ? roof - 0.045 : gt ? 1.064 : 0.946;
  const spoilerZ = hatch ? cabin + 0.09 : length - 0.103;
  add(paint, shell([
    [-0.161, 0.789, -0.022, 0.008, 0.76], [-0.017, 0.897, -0.046, 0.026, 0.862],
    [0.092, 0.858, -0.018, 0.047, 0.827], [0.118, 0.827, 0.009, 0.052, 0.795],
  ]), 0, spoilerY, spoilerZ);

  if (!gt) tailPanel(body, length);
  const spot = softSpot();
  const bloom = new T.SpriteMaterial({ map: spot, color: c.brake, blending: T.AdditiveBlending, transparent: true, depthWrite: false });
  for (const s of [-1, 1]) {
    add(paint, piping([[s * 0.868, 0.863, -1.122], [s * 0.745, roof - 0.089, -0.399], [s * 0.706, roof - 0.036, -0.194]], 0.034));
    add(trim, piping([
      [s * 0.894, 0.869, 0.29], [s * 0.865, (roof + 0.825) / 2, 0.283], [s * 0.745, roof - 0.046, 0.273],
    ], hatch ? 0.046 : 0.032));
    add(trim, piping([
      [s * 0.885, 0.859, -1.041], [s * 0.89, 0.862, 0.25], [s * 0.888, 0.884, end - 0.215], [s * 0.801, 0.935, end],
    ], 0.014));
    add(hatch ? paint : trim, piping([
      [s * 0.698, roof - 0.065, cabin - 0.01], [s * 0.763, (roof + 0.831) / 2, (cabin + end) / 2], [s * 0.819, 0.911, end],
    ], hatch ? 0.072 : 0.032));
    block(trim, s * 0.923, 0.914, -0.719, 0.171, 0.061, 0.11);
    block(paint, s * 1.029, 0.967, -0.693, 0.211, 0.135, 0.163, 0.058);
    block(trim, s * 1.04, 0.968, -0.628, 0.2, 0.113, 0.04, 0.018);
    block(glass, s * 1.04, 0.969, -0.607, 0.17, 0.083, 0.012);
    block(hatch ? trim : paint, s * 0.966, 0.223, 0, 0.118, 0.113, axles[1] * 2 - 0.727, 0.04);
    block(trim, s * 0.977, 0.748, 0.476, 0.031, 0.04, 0.196);
    block(metal, s * 0.99, 0.753, 0.478, 0.019, 0.012, 0.154);
    if (!hatch) {
      add(lens, piping([
        [s * 0.799, 0.748, length + 0.003], [s * 0.8, 0.825, length], [s * 0.805, 0.897, length - 0.043],
      ], 0.006));
    }
    if (hatch) block(trim, s * 0.973, 0.535, 0, 0.032, 0.044, 1.53);
    if (gt) block(trim, s * 0.651, 0.992, spoilerZ, 0.072, 0.157, 0.143);
    for (const z of axles) {
      const x = (z > 0 ? 1.02 : 1.005) * s;
      add(paint, piping([
        [x * 0.971, 0.24, z - 0.433], [x * 0.986, 0.5, z - 0.41], [x, 0.701, z - 0.263],
        [x, 0.779, z], [x, 0.701, z + 0.263], [x * 0.989, 0.5, z + 0.41], [x * 0.97, 0.242, z + 0.433],
      ], 0.027));
    }
    if (gt) {
      for (const x of [0.539, 0.776]) {
        add(brake, new T.TorusGeometry(0.065, 0.02, 8, 32), s * x, 0.65, length + 0.069);
      }
    } else {
      block(brake, s * 0.624, 0.649, length + 0.059, 0.499, 0.135, 0.034, 0.015);
      block(amber, s * 0.815, 0.663, length + 0.077, 0.108, 0.092, 0.014);
      block(metal, s * 0.446, 0.616, length + 0.077, 0.118, 0.054, 0.012);
      block(lens, s * 0.606, 0.659, length + 0.078, 0.013, 0.133, 0.009);
      block(lens, s * 0.624, 0.641, length + 0.081, 0.502, 0.01, 0.006);
    }
    const lamp = new T.Sprite(bloom);
    lamp.scale.set(1.08, 0.58, 1);
    lamp.position.set(s * 0.62, 0.653, length + 0.103);
    body.add(lamp);
    block(headlight, s * 0.603, 0.56, -length + 0.004, 0.35, 0.1, 0.062);
    if (s > 0 || gt) {
      add(metal, new T.CylinderGeometry(0.075, 0.083, 0.29, 32).rotateX(Math.PI / 2), s * 0.67, 0.208, length - 0.029);
      add(tire, new T.CircleGeometry(0.064, 32), s * 0.67, 0.208, length + 0.117);
    }
  }
  assemble(body);
  const roll = wheels(root, index, axles, trim, metal);
  const shade = new T.MeshBasicMaterial({ map: spot, color: c.soot, transparent: true, opacity: 0.92, depthWrite: false });
  const shadow = new T.Mesh(new T.PlaneGeometry(4.2, length * 3.6), shade);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.036;
  root.add(shadow);
  function animate(speed: number, steer: number, slip: number, braking: boolean, dt: number) {
    body.rotation.z = slip * 0.064;
    bloom.opacity = (night ? 0.56 : 0.12) + (braking ? 0.5 : 0);
    brake.color.set(braking ? c.brake : c.reflector);
    roll(speed, steer, slip, dt);
  }
  return { root, animate, rearAxle: axles[1] };
}
