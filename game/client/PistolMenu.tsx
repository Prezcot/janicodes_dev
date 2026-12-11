"use client";

import { usePreview, type PreviewProps } from "./preview";
import * as THREE from "three";
import { theme } from "../../theme/theme";
import { buildViewModel, discard } from "./world";

function createPistolPreview(view: HTMLCanvasElement, redraw: () => void) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10), turn = new THREE.Group();
  camera.position.set(0, 0.04, 0.66);
  camera.lookAt(0, 0, 0);
  scene.add(turn);
  let spin = 0.9, tilt = 0.25, held = false, touched = false;
  const show = (nextColour: number, nextSkin: number) => {
    for (const old of [...turn.children]) { turn.remove(old); discard(old); }
    const pistol = buildViewModel(theme.players[nextColour].colour, nextSkin);
    const hand = pistol.children[2];
    pistol.remove(hand); discard(hand); // the menu shows the pistol with no hand
    pistol.position.set(0, 0.03, 0.05);
    turn.add(pistol);
  };
  const animate = (dt: number, still: boolean) => {
    const moving = !still && !touched;
    if (moving) spin += dt * 0.5;
    turn.rotation.set(tilt, spin, 0);
    return moving;
  };
  const down = (e: PointerEvent) => {
    held = true;
    touched = true;
    view.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!held) return;
    spin += e.movementX * 0.01;
    tilt = Math.max(-1.3, Math.min(1.3, tilt + e.movementY * 0.01));
    redraw();
  };
  const up = () => { held = false; };
  view.addEventListener("pointerdown", down);
  view.addEventListener("pointermove", move);
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", up);

  const cleanup = () => {
    view.removeEventListener("pointerdown", down);
    view.removeEventListener("pointermove", move);
    view.removeEventListener("pointerup", up);
    view.removeEventListener("pointercancel", up);
  };
  return { scene, camera, show, animate, cleanup };
}

/** The pistol alone, turning slowly. Drag it to turn it by hand. */
function PistolPreview(props: PreviewProps) {
  const canvas = usePreview(props, createPistolPreview);
  const { skin } = props;
  return <canvas ref={canvas} className="fps-pistol-view" role="img" aria-label={`Your pistol, in ${theme.skins[skin].name}`} />;
}

/** The pistol menu: a picture of the pistol and the list of looks. It opens from the lobby. */
export function PistolMenu({ colour, skin, minimized, onPick, onDone }: PreviewProps & { onPick: (skin: number) => void; onDone: () => void }) {
  const chip = (i: number) => theme.skins[i].fromPlayer ? theme.players[colour].colour : theme.skins[i].base;
  return <div className="fps-lobby" onKeyDown={e => { if (e.key === "Escape") onDone(); }}>
    <header>
      <h2>Pistol</h2>
      <p>Pick the look of your pistol. Other players see it too.</p>
    </header>
    <div className="fps-lobby-grid">
      <section className="fps-sheet fps-pistol">
        <PistolPreview minimized={minimized} colour={colour} skin={skin} />
        <p>Drag to turn the pistol.</p>
      </section>
      <section className="fps-sheet">
        <h3 id="fps-looks">Look</h3>
        <div role="radiogroup" aria-labelledby="fps-looks" className="fps-looks" onKeyDown={e => {
          const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          const next = (skin + step + theme.skins.length) % theme.skins.length;
          onPick(next);
          (e.currentTarget.children[next] as HTMLElement).focus();
        }}>
          {theme.skins.map((look, i) => <button key={look.name} role="radio" aria-checked={skin === i} tabIndex={skin === i ? 0 : -1} autoFocus={skin === i} onClick={() => onPick(i)}>
            <i style={{ background: chip(i) }} />
            <strong>{look.name}</strong>
            <span>{look.note}</span>
          </button>)}
        </div>
        <div className="fps-actions"><button className="btn primary" onClick={onDone}>Done</button></div>
      </section>
    </div>
  </div>;
}
