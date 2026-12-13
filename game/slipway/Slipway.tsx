"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useIsPresent } from "motion/react";
import { SLIPWAY, type Handling, type SoundMix } from "../sim/tuning";
import { roads, type Road } from "./route";
import { motor, type Motor } from "./sound";
import { SoundPicker, loadMixes, saveMix, type MixProps } from "./SoundPicker";
import { Race } from "./Race";
import "./slipway.css";

const covers = ["cape", "pine", "harbour"];
const { cars } = SLIPWAY;

function RouteShape({ road }: { road: Road }) {
  const xs = road.points.map(p => p[0]);
  const zs = road.points.map(p => p[2]);
  const x = Math.min(...xs);
  const y = Math.min(...zs);
  const w = Math.max(...xs) - x;
  const h = Math.max(...zs) - y;
  return <svg viewBox={`${x - 44} ${y - 44} ${w + 88} ${h + 88}`} aria-hidden="true">
    <polygon points={road.path} fill="none" stroke="currentColor" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
    <circle cx="0" cy="0" r="24" fill="var(--accent)" stroke="var(--ink)" strokeWidth="6" />
  </svg>;
}

function unlock(car: number, mix: SoundMix, volume: number) {
  try {
    const player = motor(car, mix);
    player.play(volume);
    return player;
  } catch {
    return null;
  }
}

type GarageProps = MixProps & { car: number; select: (n: number) => void; next: () => void };

function Garage({ car, select, next, mix, changeMix }: GarageProps) {
  return <>
    <div className="sw-lineup">
      <h1>Slipway<span>.</span></h1>
      <p>Choose your car</p>
      <div className="sw-choices">
        {cars.map(({ name, engine }, i) => <button key={name} aria-label={name} aria-pressed={car === i} onClick={() => select(i)}>
          <span>{name}<small>{engine}</small></span>
        </button>)}
      </div>
    </div>
    <div className="sw-actions">
      <div className="sw-spec"><strong>{cars[car].engine}</strong><span>{cars[car].feel}</span></div>
      <SoundPicker mix={mix} changeMix={changeMix} />
      <button className="sw-btn sw-go" onClick={next}>Maps <ArrowRight /></button>
    </div>
  </>;
}

type Selection = { car: number; map: number; select: (n: number) => void; back: () => void; next: () => void };

function Maps({ car, map, select, back, next }: Selection) {
  const current = roads[map];
  return <>
    <div className="sw-landscape" style={{ backgroundImage: `url(/slipway/${covers[map]}.webp)` }}>
      <div><h2>{current.name}</h2><p>{current.note} · {current.turns} · {(current.length / 1000).toFixed(2)} km</p></div>
    </div>
    <div className="sw-maps" aria-label="Choose a map" role="group">
      {roads.map((road, i) => <button key={road.name} aria-pressed={map === i} onClick={() => select(i)}>
        <RouteShape road={road} /><span>{road.name}</span>
      </button>)}
    </div>
    <div className="sw-actions">
      <button className="sw-btn" onClick={back}><ArrowLeft /> Cars</button>
      <span className="sw-current">Choose a map</span>
      <button className="sw-btn sw-go" onClick={next}>Drive {cars[car].name} <ArrowRight /></button>
    </div>
  </>;
}

export default function Slipway({ active }: { active: boolean }) {
  const present = useIsPresent();
  const focused = active && present;
  const root = useRef<HTMLDivElement>(null);
  const [car, setCar] = useState(0);
  const [handling, setHandling] = useState<Handling>("Balanced");
  const [mixes, setMixes] = useState(loadMixes);
  const [map, setMap] = useState(0);
  const [maps, setMaps] = useState(false);
  const [run, setRun] = useState<{ audio: Motor | null } | null>(null);
  const [volume, setVolume] = useState(0.48);
  useEffect(() => () => run?.audio?.close(), [run]);
  useEffect(() => {
    if (focused && !root.current?.contains(document.activeElement)) root.current?.focus({ preventScroll: true });
  }, [focused, maps, car, run]);
  const sound: MixProps = {
    mix: mixes[car],
    changeMix(mix) {
      setMixes(previous => previous.map((value, i) => i === car ? mix : value));
      saveMix(car, mix);
      run?.audio?.select(mix);
    },
  };
  function start() {
    setRun({ audio: unlock(car, sound.mix, volume) });
  }
  function keyboard(e: KeyboardEvent) {
    if (run || !focused || e.target instanceof HTMLSelectElement || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") setMaps(false);
    else if (e.key === "Enter" && e.target === root.current) {
      if (maps) start();
      else setMaps(true);
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const delta = e.key === "ArrowRight" ? 1 : -1;
      if (maps) setMap((map + delta + roads.length) % roads.length);
      else setCar((car + delta + cars.length) % cars.length);
      root.current?.focus({ preventScroll: true });
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }
  return <div ref={root} tabIndex={-1} className="sw" onKeyDown={keyboard}>
    {run ? <Race {...sound} car={car} map={map} active={focused} audio={run.audio}
      handling={handling} setHandling={setHandling} volume={volume} setVolume={setVolume}
      leave={toMaps => { setRun(null); setMaps(toMaps); }} />
      : maps ? <Maps car={car} map={map} select={setMap} back={() => setMaps(false)} next={start} />
      : <Garage {...sound} car={car} select={setCar} next={() => setMaps(true)} />}
  </div>;
}
