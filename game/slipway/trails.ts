import * as T from "three";
import { coast as c } from "../../theme/theme";
import { softSpot } from "./shapes";

export function trails(scene: T.Scene, night: boolean, rearAxle: number) {
  const spot = softSpot();
  const haze = Array.from({ length: 28 }, () => {
    const material = new T.SpriteMaterial({ map: spot, color: night ? c.mist : c.smoke, transparent: true, depthWrite: false });
    const puff = new T.Sprite(material);
    puff.visible = false;
    scene.add(puff);
    return { puff, age: 1, density: 0 };
  });
  const material = new T.MeshBasicMaterial({ color: c.soot, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide });
  const rubber = new T.InstancedMesh(new T.PlaneGeometry(0.21, 1).rotateX(-Math.PI / 2), material, 640);
  rubber.frustumCulled = false;
  rubber.count = 0;
  scene.add(rubber);
  let index = 0;
  let cloud = 0;
  let time = 0;
  let last: T.Vector3[] = [];
  const dummy = new T.Object3D();
  function clear() {
    rubber.count = index = 0;
    last = [];
    for (const h of haze) h.age = 1;
  }
  function update(car: T.Group, slip: number, dt: number) {
    for (const h of haze) {
      h.age += dt * 1.38;
      h.puff.visible = h.age < 1;
      if (!h.puff.visible) continue;
      h.puff.position.y += dt * 1.4;
      h.puff.scale.setScalar(1.04 + 3.8 * h.age);
      h.puff.material.opacity = h.density * (1 - h.age) ** 2;
    }
    time += dt;
    if (!slip) {
      last = [];
      return;
    }
    const emit = time > 0.055;
    if (emit) time = 0;
    for (let i = 0; i < 2; i++) {
      const point = car.localToWorld(new T.Vector3(i ? 0.9 : -0.9, 0.04, rearAxle));
      if (emit) {
        const particle = haze[cloud++ % haze.length];
        particle.age = 0;
        particle.density = Math.min(0.76, slip * 1.22);
        particle.puff.position.copy(point);
        particle.puff.position.y += 0.2;
      }
      const old = last[i];
      if (!old) last[i] = point;
      else if (point.distanceToSquared(old) > 0.0625) {
        dummy.position.lerpVectors(old, point, 0.5);
        dummy.lookAt(point);
        dummy.scale.z = point.distanceTo(old) + 0.009;
        dummy.updateMatrix();
        rubber.setMatrixAt(index, dummy.matrix);
        index = (index + 1) % rubber.instanceMatrix.count;
        rubber.count = Math.min(rubber.count + 1, rubber.instanceMatrix.count);
        rubber.instanceMatrix.needsUpdate = true;
        old.copy(point);
      }
    }
  }
  return { clear, update };
}
