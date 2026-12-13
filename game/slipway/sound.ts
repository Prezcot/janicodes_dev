import { ENGINE_AUDIO, SLIPWAY, type SoundMix } from "../sim/tuning";
import { createRevs } from "./revs";

function noise(ctx: AudioContext) {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
  for (let i = 0; i < 2; i++) {
    const data = buffer.getChannelData(i);
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function motor(car: number, initial: SoundMix) {
  const ctx = new AudioContext();
  const requests = new AbortController();
  const spec = SLIPWAY.cars[car];
  const revs = createRevs();
  let mix = initial;
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const bus = ctx.createGain();
  bus.connect(master);
  const delay = ctx.createDelay();
  const echo = ctx.createGain();
  echo.gain.value = 0;
  delay.delayTime.value = 0.16;
  bus.connect(delay).connect(echo).connect(master);
  const smooth = (p: AudioParam, target: number, seconds = 0.05) => p.setTargetAtTime(target, ctx.currentTime, seconds);

  async function load(name: string) {
    const response = await fetch("/slipway/audio/" + name + ".wav", { signal: requests.signal });
    if (!response.ok) throw Error("Missing sound " + name);
    return ctx.decodeAudioData(await response.arrayBuffer());
  }

  function voice(type: BiquadFilterType, frequency: number, q: number) {
    const node = ctx.createBufferSource();
    node.loop = true;
    const tone = ctx.createBiquadFilter();
    tone.type = type;
    tone.frequency.value = frequency;
    tone.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    node.connect(tone).connect(gain).connect(bus);
    function start(buffer: AudioBuffer) {
      if (requests.signal.aborted) return;
      node.buffer = buffer;
      node.start();
    }
    function tune(pitch: number, level: number, cutoff: number) {
      smooth(node.playbackRate, pitch);
      smooth(gain.gain, level, 0.033);
      smooth(tone.frequency, cutoff);
    }
    return { start, tune };
  }

  // Begin driving immediately. A missing layer leaves the other sounds running.
  const engines = SLIPWAY.cars.map(({ sample, pitch }) => {
    const layer = voice("lowpass", 900, 0.6);
    void load(sample).then(layer.start).catch(() => {});
    return { sample, rate: pitch, layer };
  });
  let valve: AudioBuffer | undefined;
  void load("blow").then(sample => { valve = sample; }).catch(() => {});

  const air = noise(ctx);
  const road = voice("lowpass", 420, 0.5);
  const tyres = voice("bandpass", 970, 1.5);
  const squeal = voice("bandpass", 805, 19);
  const spool = voice("bandpass", 1300, 12);
  for (const layer of [road, tyres, squeal, spool]) layer.start(air);
  const lift = ctx.createGain();
  lift.gain.value = 0.38;
  lift.connect(bus);
  let puff: AudioBufferSourceNode | undefined;
  function release(pitch: number) {
    if (!valve) return;
    puff?.stop();
    puff = ctx.createBufferSource();
    puff.buffer = valve;
    puff.playbackRate.value = 0.9 + pitch * 0.17;
    puff.connect(lift);
    puff.start();
  }

  let shiftEnd = 0;
  function update(speed: number, gas: boolean, slide: number, tunnel: boolean) {
    const now = ctx.currentTime;
    const levels = ENGINE_AUDIO[mix];
    const pace = speed / spec.limit;
    const { pitch, shift, release: vent } = revs.update(pace, gas, slide);
    if (shift) shiftEnd = now + 0.16;
    const cut = Math.max(0, (shiftEnd - now) / 0.16);
    const throttle = (gas ? 0.91 : 0.36) * (1 - 0.68 * cut);
    const cutoff = levels.cutoff * (gas ? 0.86 : 0.4) + pitch * 120;
    const boost = mix === "Turbo" && gas ? Math.max(0, pitch - 0.78) : 0;
    if (vent && mix === "Turbo") release(pitch);
    for (const { sample, rate, layer } of engines) {
      const level = levels[sample] + (sample === spec.sample ? levels.engine : 0);
      layer.tune(pitch * rate, level * throttle, cutoff);
    }
    spool.tune(1, boost * 0.22, 510 + pitch * 1030);
    road.tune(1, levels.road * pace, 310 + pace * 460);
    tyres.tune(1, levels.tyres * slide, 770 + slide * 440);
    squeal.tune(1, levels.tyres * slide * 0.92, 670 + slide * 240 + 25 * Math.sin(now * 16));
    smooth(echo.gain, tunnel ? 0.38 : 0.035);
  }
  function play(volume: number) {
    void ctx.resume().catch(() => {});
    smooth(master.gain, volume);
  }
  return {
    update, play,
    select(value: SoundMix) { mix = value; },
    reset() {
      revs.reset();
      shiftEnd = 0;
      puff?.stop();
      update(0, false, 0, false);
    },
    mute() {
      revs.pause();
      puff?.stop();
      smooth(master.gain, 0, 0.022);
    },
    close() {
      requests.abort();
      smooth(master.gain, 0, 0.022);
      setTimeout(() => { void ctx.close(); }, 160);
    },
  };
}
export type Motor = ReturnType<typeof motor>;
