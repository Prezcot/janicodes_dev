"use client";

import { usePreview, type PreviewProps } from "./preview";
import * as THREE from "three";
import { theme } from "../../theme/theme";
import { buildFigure } from "./world";

const seconds = () => performance.now() / 1000;

function createFigurePreview() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20), light = theme.game.light;
  camera.position.set(0, 1.05, 6.2);
  camera.lookAt(0, 0.95, 0);
  scene.add(new THREE.HemisphereLight(light.sky, light.ground, 2.3));
  const sun = new THREE.DirectionalLight(light.sun, 1.4);
  sun.position.set(3, 6, 5);
  scene.add(sun);
  // Gags: 1 hop and spin, 2 crouch dance, 3 fall flat and pop up, 4 wobble.
  let gag = 0, gagAt = 0, nextGag = 0;
  let figure: ReturnType<typeof buildFigure> | null = null;
  const remove = () => {
    if (!figure) return;
    scene.remove(figure.root);
    figure.dispose();
  };
  const show = (next: number, nextSkin: number) => {
    remove();
    figure = buildFigure(theme.players[next].colour, nextSkin);
    figure.root.rotation.order = "YXZ";
    scene.add(figure.root);
    gag = 1; gagAt = seconds(); nextGag = gagAt + 3; // a new colour or pistol arrives with a hop and a spin
  };
  const animate = (_dt: number, still: boolean) => {
    if (!figure) return false;
    const now = seconds(), t = now - gagAt;
    let turn = Math.PI + 0.4, hop = 0, flat = 0, lean = 0, crouch = false;
    if (!still) {
      turn = Math.PI + 0.45 * Math.sin(now * 0.8);
      if (gag === 1 && t < 0.7) { hop = Math.sin((t / 0.7) * Math.PI) * 0.45; turn += (t / 0.7) * Math.PI * 2; }
      else if (gag === 2 && t < 1.6) crouch = Math.floor(t * 7) % 2 === 0;
      else if (gag === 3 && t < 1.8) flat = t < 0.35 ? t / 0.35 : t < 1.3 ? 1 : Math.max(0, 1 - (t - 1.3) / 0.25);
      else if (gag === 4 && t < 1.2) lean = 0.3 * Math.sin(t * 14) * (1 - t / 1.2);
      else if (now > nextGag) { gag = 1 + Math.floor(Math.random() * 4); gagAt = now; nextGag = now + 3.5 + Math.random() * 3; }
    }
    figure.pose(crouch);
    figure.root.position.y = hop;
    figure.root.rotation.set((-flat * Math.PI) / 2, turn, lean);
    return !still;
  };
  return { scene, camera, show, animate, cleanup: remove };
}

/** The player's paper figure in the lobby. It sways, and now and then it does a short gag. */
export function FigurePreview(props: PreviewProps) {
  const canvas = usePreview(props, createFigurePreview);
  const { colour } = props;
  return <canvas ref={canvas} className="fps-figure" role="img" aria-label={`Your player, in ${theme.players[colour].name}`} />;
}
