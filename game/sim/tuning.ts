/** Every number a player can feel. Change values here to tune the game. */
export const TUNING = {
  runSpeed: 6,
  crouchSpeed: 3,
  gravity: 22,
  jumpHeight: 1.25,
  airControl: 2, // how fast air velocity follows the keys, per second
  standHeight: 1.8,
  crouchHeight: 1.1,
  eyeBelowTop: 0.15,
  radius: 0.35,
  stepUp: 0.3, // highest ledge walked onto without a jump
  airStepUp: 0.05, // how far below a ledge the feet may be when landing on it
  headRadius: 0.22,
  maxHealth: 100,
  bodyDamage: 34,
  headDamage: 100,
  magSize: 12,
  reloadTime: 1.5,
  fireInterval: 0.2,
  range: 120,
  regenDelay: 5,
  regenRate: 20,
  respawnTime: 2,
  spawnProtection: 1.5,
  maxPlayers: 8,
  roomSeconds: 30 * 60,
  joinCutoff: 2 * 60,
  idleSeconds: 2 * 60,
  reconnectGrace: 20,
  nameLength: 16,
  skins: 7, // pistol looks a player can choose from
};

/** Movement runs in fixed steps of this many seconds, in the browser and on the server. */
export const STEP = 1 / 60;

/** Slipway. Distances in metres, speeds in m/s and angles in radians. */
// Fractions of each car's top speed. These gears only affect audio.
export const REVS = {
  gears: [0.36, 0.61, 0.86, 1.19], downshift: 0.8, boostFrom: 0.26,
  idle: 0.34, range: 1.28, throttle: 0.135, slip: 0.52, ceiling: 2.04,
};

export const SOUND_MIXES = ["Low rumble", "Turbo", "Cabin"] as const;
export type SoundMix = typeof SOUND_MIXES[number];

export const ENGINE_AUDIO = {
  // Each mix adds a recorded layer to the car's own engine.
  "Low rumble": { engine: 0.46, turbo: 0.1, mini: 0, caprice: 0.65, cutoff: 1100, road: 0.16, tyres: 0.29 },
  Turbo: { engine: 0.51, turbo: 0.52, mini: 0.18, caprice: 0.09, cutoff: 5100, road: 0.16, tyres: 0.31 },
  Cabin: { engine: 0.31, turbo: 0.05, mini: 0.32, caprice: 0.26, cutoff: 730, road: 0.22, tyres: 0.18 },
};

export const SLIPWAY = {
  cars: [
    { name: "Fastback", mix: "Low rumble" as const, engine: "Straight-six", feel: "Long, easy slides",
      power: 10, limit: 37, steering: 1, swing: 1, sample: "turbo" as const, pitch: 0.91 },
    { name: "Hatch", mix: "Turbo" as const, engine: "Inline-four", feel: "Quick direction changes",
      power: 9.6, limit: 33, steering: 1.22, swing: 0.89, sample: "mini" as const, pitch: 1.23 },
    { name: "GT", mix: "Low rumble" as const, engine: "V8", feel: "Wide, sweeping arcs",
      power: 11.5, limit: 41, steering: 0.88, swing: 1.12, sample: "caprice" as const, pitch: 1.25 },
  ],
  brake: 17,
  resistance: 1.5,
};

export const STEERING = {
  Balanced: {
    steerRate: 12, grip: 6.8, reverseRate: 1.4, drift: 0.2, skid: 0.25,
    extraTurn: 0.22, damping: 0, counterGrip: 3, handBrakeDrag: 3.8, driftDrag: 1.9,
  },
  Original: {
    steerRate: 7.5, grip: 4.6, reverseRate: 1, drift: 0.38, skid: 0.16,
    extraTurn: 0, damping: 1, counterGrip: 0, handBrakeDrag: 6, driftDrag: 3.2,
  },
};
export type Handling = keyof typeof STEERING;

export const HANDLING = {
  startSlide: 6, fullSlide: 18, settle: 4.6, hold: 2.4, kick: 0.67, brakeFlash: 0.15, skidSpeed: 5,
  turn: 0.93, originalAssist: 0.69, edge: 2.1, scrapeRelease: 0.45, rebound: 0.64, scrub: 0.18, maxHeading: 0.64,
  cameraBack: 7.2, cameraHeight: 2.53, cameraLag: 6.2, fov: 52, speedFov: 5,
};

export const SCRAPE = { count: 42, quietCount: 9, duration: 0.46, gravity: 22 };

export const ROUTES = [
  {
    name: "Cape Loop", note: "Sunset coast", turns: "Gentle bends", width: 17, assist: 0.58,
    points: [
      [0, 8, 0], [6, 8, -62], [64, 10, -126], [97, 12, -198], [189, 15, -235], [284, 12, -193], [303, 10, -108],
      [250, 7, -39], [268, 7, 32], [347, 9, 99], [324, 13, 188], [210, 15, 211], [141, 10, 136],
      [56, 8, 118], [1, 8, 67],
    ],
  },
  {
    name: "Pine Pass", note: "Mountain forest", turns: "Tight hairpins", width: 15, assist: 0.5,
    points: [
      [0, 8, 0], [-8, 8, -61], [40, 11, -105], [97, 15, -88], [137, 20, -127], [112, 23, -180],
      [15, 26, -193], [-5, 28, -256], [68, 31, -311], [196, 29, -293], [258, 24, -209], [230, 20, -130],
      [282, 15, -65], [262, 12, 14], [184, 9, 38], [116, 8, 0], [61, 8, 53], [14, 8, 48],
    ],
  },
  {
    name: "Harbour Run", note: "Blue hour", turns: "Long sweeps", width: 18, assist: 0.46,
    points: [
      [0, 7, 0], [6, 7, -108], [87, 6, -193], [245, 6, -199], [404, 8, -253], [523, 8, -194], [532, 6, -75],
      [422, 6, 9], [250, 7, 10], [129, 9, 114], [40, 9, 125], [0, 7, 68],
    ],
  },
];
