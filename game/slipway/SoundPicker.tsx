import { SLIPWAY, SOUND_MIXES, type SoundMix } from "../sim/tuning";

function storageKey(car: number) {
  return "slipway:sound:" + SLIPWAY.cars[car].name;
}

export function loadMixes() {
  return SLIPWAY.cars.map(({ mix }, car) => {
    try {
      const saved = localStorage.getItem(storageKey(car));
      return SOUND_MIXES.find(name => name === saved) ?? mix;
    } catch {
      return mix;
    }
  });
}

export function saveMix(car: number, mix: SoundMix) {
  try {
    localStorage.setItem(storageKey(car), mix);
  } catch {
    // The garage keeps the selection in memory when browser storage is blocked.
  }
}

export type MixProps = { mix: SoundMix; changeMix: (mix: SoundMix) => void };

export function SoundPicker({ mix, changeMix }: MixProps) {
  return <label className="sw-picker">
    Sound
    <select value={mix} onChange={event => changeMix(event.currentTarget.value as SoundMix)}>
      {SOUND_MIXES.map(name => <option key={name}>{name}</option>)}
    </select>
  </label>;
}
