import * as THREE from "three";
import type { Vec3 } from "../sim";
import { TUNING } from "../sim";

/** All wall marks use the same paper print. Keep their transforms in order of arrival. */
export function createMarks(map: THREE.Texture) {
  const material = new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.22), material, TUNING.maxMarks);
  mesh.frustumCulled = false; // A new mark can be anywhere in the arena.
  mesh.count = 0;
  mesh.visible = false;
  const pose = new THREE.Object3D();
  const forward = new THREE.Vector3(0, 0, 1);
  const direction = new THREE.Vector3();
  const expiry: number[] = [];

  function removeOldest(count: number) {
    expiry.splice(0, count);
    mesh.count = expiry.length;
    mesh.visible = mesh.count > 0;
    const matrices = mesh.instanceMatrix;
    matrices.array.copyWithin(0, count * matrices.itemSize);
    matrices.needsUpdate = true;
  }

  return {
    mesh,
    place(at: Vec3, normal: Vec3, now: number) {
      if (mesh.count === TUNING.maxMarks) removeOldest(1);
      direction.set(...normal);
      pose.position.set(...at).addScaledVector(direction, 0.01);
      pose.quaternion.setFromUnitVectors(forward, direction);
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count++, pose.matrix);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = true;
      expiry.push(now + TUNING.markSeconds);
    },
    expire(now: number) {
      let count = 0;
      while (count < expiry.length && now > expiry[count]) count++;
      if (count) removeOldest(count);
    },
  };
}
