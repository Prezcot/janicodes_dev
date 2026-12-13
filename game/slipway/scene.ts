import * as T from "three";
import { HANDLING as h, type Handling } from "../sim/tuning";
import { coast as c } from "../../theme/theme";
import { createMotion } from "./motion";
import { decorate } from "./roadside";
import { angle } from "./route";
import { sparks } from "./sparks";
import { ground, sky } from "./terrain";
import { trails } from "./trails";
import { vehicle } from "./vehicle";
import type { Motor } from "./sound";

function dispose(scene: T.Scene) {
  const resources = new Set<{ dispose(): void }>();
  scene.traverse(node => {
    if (node instanceof T.InstancedMesh || node instanceof T.DirectionalLight) resources.add(node);
    if (node instanceof T.Mesh || node instanceof T.Sprite) {
      resources.add(node.geometry);
      for (const material of [node.material].flat()) {
        if (material.map) resources.add(material.map);
        resources.add(material);
      }
    }
  });
  resources.forEach(item => item.dispose());
}

export function startDrive(canvas: HTMLCanvasElement, speed: HTMLElement, car: number, map: number, sound: Motor | null) {
  const motion = createMotion(car, map);
  const { drive, input, pose } = motion;
  const { road } = drive;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(h.fov, 1, 0.12, 1150);
  const night = map === 2;
  const skybox = sky(scene, night);
  skybox.texture.mapping = T.EquirectangularReflectionMapping;
  const vehicleModel = vehicle(car, skybox.texture, night);
  scene.add(vehicleModel.root);
  scene.background = new T.Color(c.haze[map]);
  scene.fog = new T.FogExp2(c.haze[map], night ? 0.004 : 0.006);
  const light = new T.DirectionalLight(c.sun[map], night ? 1.25 : 2.05);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -27, right: 27, bottom: -27, top: 27, near: 1, far: 125 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.032;
  light.shadow.bias = -0.0004;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  scene.add(light, light.target, new T.HemisphereLight(c.fill[map], c.bounce[map], night ? 1.3 : 1.85));
  ground(scene, road, map);
  decorate(scene, road, map);
  const effects = trails(scene, night, vehicleModel.rearAxle);
  let yaw = road.at(0).heading;
  let last = 0;
  let frame = 0;
  let paused = true;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spray = sparks(scene, reduced);
  function showSpeed() {
    const reading = String(Math.round(pose.speed * 3.6));
    if (speed.textContent !== reading) speed.textContent = reading;
  }

  function draw(dt: number) {
    const { distance, offset, slip, bearing, steer } = pose;
    const { point, heading, grade } = road.at(distance, offset);
    const body = vehicleModel.root;
    body.position.copy(point);
    body.rotation.set(grade * Math.cos(slip + bearing), -(heading + bearing + slip), -grade * Math.sin(slip + bearing), "YXZ");
    vehicleModel.animate(pose.speed, steer, slip, motion.braking, dt);
    spray.update(body, heading, drive.takeImpact(), pose.speed, dt);
    effects.update(body, motion.skid, dt);

    // Look through the corner. Following the full body angle would swing the camera off the road.
    const view = heading + bearing * 0.45 + slip * 0.08;
    yaw += angle(view - yaw) * (1 - Math.exp(-h.cameraLag * dt));
    const behind = h.cameraBack + Math.max(0, 1.47 - camera.aspect) * 3.6;
    const side = Math.max(-road.width / 2 + 1, Math.min(road.width / 2 - 1, offset - Math.sin(yaw - heading) * behind));
    const eye = road.at(distance - behind, side).point;
    camera.position.copy(eye);
    camera.position.y += h.cameraHeight + (behind - h.cameraBack) * 0.24;
    const aim = point.clone().lerp(road.at(distance + 9, offset * 0.7).point, 0.72);
    aim.y += 0.98;
    camera.lookAt(aim);
    camera.fov = h.fov + (reduced ? 0 : h.speedFov * pose.speed / 40);
    camera.updateProjectionMatrix();
    skybox.mesh.position.copy(camera.position);
    skybox.mesh.position.y += 206;
    light.target.position.copy(aim);
    light.position.copy(aim).add(new T.Vector3(-29, 38, -42));
    showSpeed();
    renderer.render(scene, camera);
  }
  function tick(now: number) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
    last = now;
    const gas = input.has("gas");
    motion.advance(dt);
    const roof = drive.distance - road.length * 0.51;
    sound?.update(drive.speed, gas, Math.abs(drive.slip), map === 0 && roof > 0 && roof < 78);
    draw(dt);
    frame = requestAnimationFrame(tick);
  }
  function resize() {
    const { clientWidth: w, clientHeight: height } = canvas;
    if (w < 1 || height < 1) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6, Math.sqrt(1750000 / (w * height))));
    renderer.setSize(w, height, false);
    camera.aspect = w / height;
    draw(0);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  function pause() {
    paused = true;
    input.clear();
    cancelAnimationFrame(frame);
    sound?.mute();
  }
  return {
    input, pause,
    play(volume: number, handling: Handling) {
      if (!paused) return;
      drive.handling = handling;
      paused = false;
      last = performance.now();
      sound?.play(volume);
      frame = requestAnimationFrame(tick);
    },
    reset() {
      motion.reset();
      sound?.reset();
      effects.clear();
      spray.clear();
      yaw = road.at(drive.distance).heading;
      draw(0);
    },
    close() {
      pause();
      observer.disconnect();
      dispose(scene);
      renderer.resetState();
      renderer.dispose();
    },
  };
}
