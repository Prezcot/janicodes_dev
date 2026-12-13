import * as T from "three";
import { coast as c } from "../../theme/theme";
import { SCRAPE } from "../sim/tuning";

export function sparks(scene: T.Scene, reduced: boolean) {
  const count = reduced ? SCRAPE.quietCount : SCRAPE.count;
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const streaks = new T.InstancedMesh(new T.BoxGeometry(), material, count);
  streaks.frustumCulled = false;
  streaks.count = 0;
  scene.add(streaks);
  const particles = Array.from({ length: count }, () => ({ velocity: new T.Vector3(), life: 0 }));
  const origin = new T.Vector3();
  const dummy = new T.Object3D();
  const aim = new T.Vector3();
  const hot = new T.Color(c.lamp);
  const ember = new T.Color(c.spark);
  const tint = new T.Color();
  let age = SCRAPE.duration;

  function clear() {
    age = SCRAPE.duration;
    streaks.count = 0;
  }
  function update(body: T.Group, heading: number, side: number, speed: number, dt: number) {
    age += dt;
    if (side) {
      age = 0;
      // The front corner usually hits first. Countersteering can put the tail into the rail.
      const nose = side * Math.sin(-body.rotation.y - heading) > 0;
      origin.set(side * 0.96, 0.55, nose ? -1.81 : 1.81);
      body.localToWorld(origin);
      for (const p of particles) {
        const forward = speed * (0.26 + Math.random() * 0.49) - 4;
        const across = side * (Math.random() * 6 - 3.9);
        p.velocity.set(across, Math.random() * 6.4 - 1.6, -forward).applyAxisAngle(T.Object3D.DEFAULT_UP, -heading);
        p.life = SCRAPE.duration * (0.48 + Math.random() * 0.52);
      }
    }
    if (age >= SCRAPE.duration) return clear();
    const gravity = SCRAPE.gravity * age;
    streaks.count = 0;
    for (const p of particles) {
      const t = age / p.life;
      if (t >= 1) continue;
      dummy.position.copy(origin).addScaledVector(p.velocity, age);
      dummy.position.y -= gravity * age / 2;
      // Stretch along the path relative to the chase camera.
      aim.copy(dummy.position).add(p.velocity);
      aim.x -= Math.sin(heading) * speed;
      aim.z += Math.cos(heading) * speed;
      aim.y -= gravity;
      dummy.lookAt(aim);
      const width = (1 - t) * 0.041;
      dummy.scale.set(width, width, width * (5 + p.life * 23));
      dummy.updateMatrix();
      streaks.setMatrixAt(streaks.count, dummy.matrix);
      streaks.setColorAt(streaks.count++, tint.lerpColors(hot, ember, t));
    }
    streaks.instanceMatrix.needsUpdate = true;
    if (streaks.instanceColor) streaks.instanceColor.needsUpdate = true;
  }
  return { update, clear };
}
