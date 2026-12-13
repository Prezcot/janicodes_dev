import * as T from "three";
import { coast as c } from "../../theme/theme";
import { parts } from "./coachwork";

const radius = 0.355;

function wheel(index: number, trim: T.Material, metal: T.Material) {
  const hub = new T.Group();
  const { add, assemble } = parts();
  const rubber = new T.MeshPhongMaterial({ color: c.tire, shininess: 14, specular: c.trim });
  const rim = index === 1 ? 0.222 : 0.246;
  const disc = new T.MeshPhongMaterial({ color: c.chrome, shininess: 50 });
  // Revolve a rounded tyre profile. Local +Z points out through the hub.
  const profile = [
    [rim - 0.01, -0.12], [0.3, -0.125], [0.343, -0.112], [radius, -0.084],
    [radius, 0.084], [0.343, 0.112], [0.302, 0.128], [rim, 0.125], [rim - 0.01, 0.109],
  ];
  const outline = new T.SplineCurve(profile.map(([x, y]) => new T.Vector2(x, y)));
  add(rubber, new T.LatheGeometry(outline.getPoints(26), 48).rotateX(Math.PI / 2));
  function ring(r: number, edge: number, z: number, material: T.Material) {
    add(material, new T.TorusGeometry(r, edge, 8, 48), 0, 0, z);
  }
  ring(0.303, 0.004, 0.128, trim);
  ring(rim, 0.014, 0.122, metal);
  ring(rim - 0.014, 0.009, 0.102, disc);
  add(trim, new T.CylinderGeometry(rim, rim, 0.19, 48).rotateX(Math.PI / 2));
  add(disc, new T.CylinderGeometry(rim * 0.66, rim * 0.66, 0.008, 32).rotateX(Math.PI / 2), 0, 0, 0.099);
  const spokes = [5, 8, 10][index];
  for (let i = 0; i < spokes; i++) {
    const a = i * 2 * Math.PI / spokes;
    const shape = new T.BoxGeometry(index === 0 ? 0.042 : 0.023, rim, 0.02);
    add(metal, shape.rotateX(0.08).translate(0, rim / 2, 0.116).rotateZ(a));
  }
  ring(0.049, 0.012, 0.125, metal);
  add(trim, new T.CylinderGeometry(0.04, 0.04, 0.04, 24).rotateX(Math.PI / 2), 0, 0, 0.116);
  assemble(hub);
  return hub;
}

export function wheels(root: T.Group, index: number, axles: number[], trim: T.Material, metal: T.Material) {
  const model = wheel(index, trim, metal);
  const mounts: { pivot: T.Group; rim: T.Group; side: number; front: boolean }[] = [];
  for (const z of axles) {
    for (const side of [-1, 1]) {
      const pivot = new T.Group();
      const rim = model.clone();
      rim.rotation.y = side * Math.PI / 2;
      pivot.add(rim);
      pivot.position.set(side * 0.916, radius, z);
      root.add(pivot);
      mounts.push({ pivot, rim, side, front: z < 0 });
    }
  }
  return (speed: number, steer: number, slip: number, dt: number) => {
    for (const { pivot, rim, side, front } of mounts) {
      if (front) pivot.rotation.y = slip * 0.81 - steer * 0.18;
      rim.rotateZ(-side * dt * speed / radius);
    }
  };
}
