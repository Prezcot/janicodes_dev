import * as T from "three";
import { alpha, coast } from "../../theme/theme";

/** Batch the thousands of small roadside details by shape, including differently coloured instances. */
export function scenery(scene: T.Scene) {
  const box = new T.BoxGeometry();
  const rock = new T.DodecahedronGeometry(0.5);
  const cone = new T.ConeGeometry(0.5, 1, 8);
  const light = new T.BoxGeometry();
  const transform = new T.Object3D();
  const up = new T.Vector3(0, 1, 0);
  type Instance = { matrix: T.Matrix4; colour: T.Color };
  const groups = new Map<T.BufferGeometry, Instance[]>();
  function add(shape: T.BufferGeometry, p: T.Vector3, colour: string, w: number, h: number, d: number, rotation: number | T.Quaternion = 0) {
    transform.position.copy(p);
    if (typeof rotation === "number") transform.rotation.set(0, -rotation, 0);
    else transform.quaternion.copy(rotation);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    if (!groups.has(shape)) groups.set(shape, []);
    groups.get(shape)!.push({ matrix: transform.matrix.clone(), colour: new T.Color(colour) });
  }
  function beam(a: T.Vector3, b: T.Vector3, tint: string, width: number, glow = false) {
    const rotation = new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize());
    add(glow ? light : box, a.clone().lerp(b, 0.5), tint, width, a.distanceTo(b) + 0.03, width, rotation);
  }
  function finish() {
    for (const [shape, instances] of groups) {
      const lit = shape === light;
      const material = lit ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial({ flatShading: true });
      const mesh = new T.InstancedMesh(shape, material, instances.length);
      instances.forEach(({ matrix, colour }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, colour);
      });
      mesh.castShadow = !lit;
      mesh.receiveShadow = !lit;
      scene.add(mesh);
    }
  }
  return { box, rock, cone, light, add, beam, finish };
}

export type Scenery = ReturnType<typeof scenery>;

export function softSpot() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, coast.chalk);
  g.addColorStop(0.48, alpha(coast.chalk, 0.65));
  g.addColorStop(1, alpha(coast.chalk, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}
