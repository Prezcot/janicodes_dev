import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, RotateCcw } from "lucide-react";
import { SLIPWAY, STEERING, type Handling } from "../sim/tuning";
import type { Action } from "./controls";
import { roads } from "./route";
import { startDrive } from "./scene";
import { SoundPicker, type MixProps } from "./SoundPicker";
import type { Motor } from "./sound";

type Props = MixProps & {
  car: number;
  map: number;
  active: boolean;
  audio: Motor | null;
  handling: Handling;
  setHandling: (mode: Handling) => void;
  volume: number;
  setVolume: (v: number) => void;
  leave: (toMaps: boolean) => void;
};

const keys: Record<string, Action> = {
  KeyW: "gas", ArrowUp: "gas", KeyS: "brake", ArrowDown: "brake", KeyA: "left",
  ArrowLeft: "left", KeyD: "right", ArrowRight: "right", Space: "drift",
};

export function Race({ car, map, active, audio, mix, changeMix, handling, setHandling, volume, setVolume, leave }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const speed = useRef<HTMLSpanElement>(null);
  const session = useRef<ReturnType<typeof startDrive> | null>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [help, setHelp] = useState(true);
  const [touch, setTouch] = useState(false);
  if (!active && !paused) setPaused(true);

  useEffect(() => {
    const surface = canvas.current!;
    function lost() {
      session.current?.pause();
      setFailed(true);
    }
    try {
      session.current = startDrive(surface, speed.current!, car, map, audio);
    } catch (error) {
      console.error("Slipway could not start", error);
      lost();
    }
    surface.addEventListener("webglcontextlost", lost);
    return () => {
      session.current?.close();
      session.current = null;
      surface.removeEventListener("webglcontextlost", lost);
    };
  }, [car, map, audio]);

  useEffect(() => {
    const drive = session.current;
    if (!drive || !active || failed) return;
    if (!paused) {
      canvas.current?.focus({ preventScroll: true });
      drive.play(volume, handling);
    }
    function pause() { setPaused(true); }
    function hidden() { if (document.hidden) pause(); }
    function keydown(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || document.pointerLockElement) return;
      if ((e.target as Element)?.closest("input,select,textarea,[contenteditable]") && e.key !== "Escape") return;
      if (e.code === "Escape") {
        if (!e.repeat) setPaused(!paused);
      } else if (paused) return;
      else if (e.code === "KeyR") drive?.reset();
      else if (keys[e.code]) {
        drive?.input.press(e.code, keys[e.code]);
        setHelp(false);
      } else return;
      e.preventDefault();
    }
    function keyup(e: KeyboardEvent) { drive?.input.release(e.code); }
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      drive.pause();
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [active, paused, volume, handling, failed]);

  function control(action: Action, label: string, icon: React.ReactNode) {
    const release = (e: PointerEvent<HTMLButtonElement>) => session.current?.input.release(e.pointerId);
    function press(e: PointerEvent<HTMLButtonElement>) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      session.current?.input.press(e.pointerId, action);
      setHelp(false);
    }
    return <button aria-label={label} onPointerDown={press} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>{icon}</button>;
  }
  return <div className={`sw-race${touch ? " sw-touch" : ""}`} onPointerDown={e => { if (e.pointerType === "touch") setTouch(true); }}
    onContextMenu={e => e.preventDefault()}>
    <canvas ref={canvas} tabIndex={0} aria-label={`Driving the ${SLIPWAY.cars[car].name} on ${roads[map].name}`} />
    <div className="sw-speed"><span ref={speed}>0</span> km/h</div>
    {!failed && !paused && <>
      <button className="sw-pause" aria-label="Pause" onClick={() => setPaused(true)}><Pause /></button>
      {help && <div className="sw-hint">W S · Gas / brake　 A D · Steer　 Space · Drift　 Esc · Pause</div>}
      <div className="sw-touchpad">
        {control("left", "Steer left", <ArrowLeft />)}
        {control("right", "Steer right", <ArrowRight />)}
        {control("drift", "Handbrake", "Drift")}
        {control("brake", "Brake", <ArrowDown />)}
        {control("gas", "Gas", <ArrowUp />)}
      </div>
    </>}
    {(paused || failed) && <div className="sw-shade">
      <div className="sw-menu">
        <h2>{failed ? "3D view unavailable" : roads[map].name}</h2>
        {failed ? <p>Check that WebGL is enabled, then try again.</p> : <>
          <p>{SLIPWAY.cars[car].name} · Steer into a bend and tap the handbrake. Ease off to straighten up.</p>
          <p className="sw-keys">WASD or arrows to drive · Space to drift · R to reset</p>
          <label className="sw-picker">
            Handling
            <select value={handling} onChange={e => setHandling(e.currentTarget.value as Handling)}>
              {Object.keys(STEERING).map(mode => <option key={mode}>{mode}</option>)}
            </select>
          </label>
          {audio && <SoundPicker mix={mix} changeMix={changeMix} />}
          {audio ? <label>Volume<input type="range" min="0" max="1" step="0.05" value={volume}
            onChange={e => setVolume(Number(e.currentTarget.value))} /></label> : <p>Audio unavailable</p>}
        </>}
        <div className="sw-options">
          {!failed && <button className="sw-btn sw-go" onClick={() => setPaused(false)}>Resume</button>}
          {!failed && <button className="sw-btn" onClick={() => { session.current?.reset(); setPaused(false); }}><RotateCcw /> Reset</button>}
          <button className="sw-btn" onClick={() => leave(true)}>Maps</button>
          <button className="sw-btn" onClick={() => leave(false)}>Cars</button>
        </div>
      </div>
    </div>}
  </div>;
}
