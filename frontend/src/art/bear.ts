import {
  ball,
  cached,
  clamp,
  hash,
  hex,
  Layer,
  limb,
  mix,
  noise,
  outline,
  ramp,
  rect,
  rim,
  stamp,
  type Color,
  type Shading,
  type StampOptions,
} from './draw';
import { TENT } from './layout';
import { drawSteam, paintMug } from './mug';
import { BARK, EDGE, WHITE } from './palette';

export type Pose = 'sit' | 'run' | 'cheer';
export interface BearState {
  pose: Pose;
  t: number;
  /** firelight on him, 0 to 1 */
  fire: number;
  /** 0 to 1 */
  dawn: number;
  /** 0 to 1 */
  danger: number;
  /** a log is falling, or just landed */
  alert?: boolean;
}

/** Everything he's made of, by night, by firelight and in the morning. */
const COATS = {
  fur: [
    ramp('#0c0b18', '#151424', '#211e32', '#302a42', '#443a54'),
    ramp('#200f0f', '#3b1f18', '#5e3522', '#87522d', '#ba7c40'),
    ramp('#301d1b', '#4f3026', '#714832', '#966641', '#c09160'),
  ],
  muzzle: [
    ramp('#1c192b', '#2c273d', '#433b52', '#5e5268'),
    ramp('#4c2b1c', '#85552f', '#ba8349', '#e6b872'),
    ramp('#6b4a36', '#9a7150', '#c79c70', '#e8c898'),
  ],
  red: [
    ramp('#1a0c1c', '#2d1226', '#451a31', '#5d263c'),
    ramp('#4d0f16', '#86191d', '#bf2f26', '#e8562f'),
    ramp('#5e1620', '#96222a', '#c93a34', '#e5604a'),
  ],
  mixed: [
    ramp('#100a16', '#1c0f1e', '#2a1428', '#3a1b30'),
    ramp('#2a0c12', '#480f16', '#6a1a1c', '#8c2a22'),
    ramp('#360f18', '#54151e', '#762329', '#953432'),
  ],
  black: [
    ramp('#08070f', '#0d0c17', '#151321', '#201c2e'),
    ramp('#130a10', '#1d1118', '#2e1b20', '#472a29'),
    ramp('#1b131b', '#281d25', '#3a2b32', '#524045'),
  ],
  bark: [BARK.night, BARK.lit ?? BARK.night, BARK.dawn],
  wood: [
    ramp('#1c1a2b', '#2c283b', '#40394c'),
    ramp('#7a4a28', '#b57a40', '#e3ae66'),
    ramp('#8a6040', '#b98a5c', '#dcb588'),
  ],
  claw: [ramp('#3b374b'), ramp('#d8bd92'), ramp('#d9cdb4')],
  eye: [ramp('#8f93b0', '#b9bdd2'), ramp('#e0c79a', '#fff2cf'), ramp('#dccfb8', '#fffaec')],
} satisfies Record<string, [Color[], Color[], Color[]]>;
type Coat = Record<keyof typeof COATS, Color[]> & {
  /** How bright his edges are. */
  rim: number;
  /** How dull his mug is. */
  dusk: number;
};

const RIM = hex('#ffa83e');
const DUSK = hex('#1b1a34');
const INK = hex('#0b0709');
/** The light changes in a few hard steps. */
const FIRE_STEPS = [0, 0.38, 0.75, 1];
const RIM_STEPS = [0, 0, 0.6, 1];
const DAWN_STEPS = 5;

function dress(light: string): Coat {
  const [fire, dawn] = light.split(',').map(Number);
  const mixed = Object.entries(COATS).map(([name, [night, lit, day]]) => [
    name,
    night.map((color, i) => mix(mix(color, lit[i], FIRE_STEPS[fire]), day[i], dawn / DAWN_STEPS)),
  ]);
  return {
    ...(Object.fromEntries(mixed) as Record<keyof typeof COATS, Color[]>),
    rim: RIM_STEPS[fire] * (1 - (0.6 * dawn) / DAWN_STEPS),
    dusk: 0.5 * (1 - FIRE_STEPS[fire]) * (1 - dawn / DAWN_STEPS),
  };
}
const lightOn = ({ fire, dawn }: BearState) => {
  const step = fire < 0.2 ? 0 : fire < 0.42 ? 1 : fire < 0.68 ? 2 : 3;
  return `${step},${Math.round(clamp(dawn) * DAWN_STEPS)}`;
};

const LIGHT: [number, number, number] = [0.78, -0.22, 0.58];
const darker = (colors: Color[], by = 1) => colors.map((_, i) => colors[Math.max(0, i - by)]);
const lighter = (colors: Color[]) =>
  colors.map((_, i) => colors[Math.min(colors.length - 1, i + 1)]);

/** Fur in overlapping locks that hang to a point, with a dark gap under some of them. */
function fur(colors: Color[], lift = 0): Shading {
  const dark = darker(colors);
  const light = lighter(colors);
  return {
    colors,
    light: LIGHT,
    lift,
    pattern(x, y) {
      // Bent out of line, or the locks look like bricks.
      const across = x + noise(x * 0.19 + 9, y * 0.21) * 5;
      const down = y + noise(x * 0.21, y * 0.13 + 30) * 7;
      const row = Math.floor(down / 5);
      const side = across + row * 3.3;
      const lock = Math.floor(side / 6);
      const luck = hash(lock, row);
      const tip = 4.7 - Math.abs(side - lock * 6 - 3) * 1.1;
      if (down - row * 5 > tip) return luck < 0.5 ? dark : undefined;
      return luck > 0.78 ? light : undefined;
    },
  };
}
/** Buffalo check that bends with whatever is wearing it. */
function flannel(coat: Coat, place: (x: number, y: number) => [number, number], lift = 0): Shading {
  return {
    colors: coat.red,
    light: LIGHT,
    lift,
    pattern(x, y) {
      const [across, down] = place(x, y);
      const a = Math.floor(across / 5) & 1;
      const b = Math.floor(down / 5) & 1;
      return a && b ? coat.black : a || b ? coat.mixed : coat.red;
    },
  };
}
type Joint = [x: number, y: number, r: number];
function sleeve(coat: Coat, [x0, y0]: Joint, [x1, y1]: Joint, lift = 0): Shading {
  const long = Math.hypot(x1 - x0, y1 - y0);
  const dx = (x1 - x0) / long;
  const dy = (y1 - y0) / long;
  return flannel(
    coat,
    (x, y) => [(x - x0) * dy - (y - y0) * dx + 42, (x - x0) * dx + (y - y0) * dy + 40],
    lift,
  );
}

const canvas = () => new Layer(104, 124, 50, 106);
/** Cuts off the empty edges, so there's less to copy every frame. */
function trim(d: Layer) {
  let [left, top, right, bottom] = [d.w, d.h, 0, 0];
  d.data.forEach((color, i) => {
    if (!color) return;
    const x = i % d.w;
    const y = Math.floor(i / d.w);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  });
  const small = new Layer(right - left + 1, bottom - top + 1, d.ox - left, d.oy - top);
  stamp(small, d, 0, 0);
  return small;
}
/** Puts a finished part on the picture, with its outline and the firelight along its edge. */
function add(d: Layer, coat: Coat, lit: boolean, draw: (part: Layer) => void) {
  const part = canvas();
  draw(part);
  outline(part, EDGE);
  if (lit && coat.rim) rim(part, EDGE, RIM, coat.rim);
  stamp(d, part, 0, 0);
}

function claws(d: Layer, coat: Coat, x: number, y: number, count: number) {
  for (let i = 0; i < count; i++) {
    rect(d, x + i * 3, y, 1, 2, coat.claw[0]);
    rect(d, x + i * 3 + 1, y - 2, 1, 2, coat.fur[0]);
  }
}

function paintLog(d: Layer, coat: Coat) {
  add(d, coat, false, (p) => {
    for (let x = -31; x <= 27; x++)
      for (let y = -14; y <= -2; y++) {
        const round = (y + 8) / 6.5;
        const crack = hash(Math.floor(x / 7) + y * 3, y) < 0.3;
        p.set(x, y, coat.bark[crack ? 0 : round < -0.6 ? 3 : round < 0.1 ? 2 : 1]);
      }
    ball(p, 27, -8, 3.8, 6.4, { colors: [coat.wood[1]] });
    ball(p, 27, -8, 2.8, 4.8, { colors: [coat.wood[0]] });
    ball(p, 27, -8, 1.8, 3.4, { colors: [coat.wood[2]] });
    ball(p, 27, -8, 0.8, 1.4, { colors: [coat.wood[0]] });
  });
}

/** (x, y) is the middle of his belly. His back rises to a hump behind his head. */
function paintTorso(d: Layer, coat: Coat, x: number, y: number, up = 0, flap = -1) {
  const cloth = flannel(coat, (px, py) => {
    const nx = clamp((px - x) / 25, -0.98, 0.98);
    return [Math.asin(nx) * 21 + 63, py - y + nx * nx * 4 + 69];
  });
  add(d, coat, true, (p) => {
    if (flap >= 0)
      for (let k = 0; k < 20; k++) {
        const wave = Math.sin(k * 0.45 - (flap * Math.PI) / 2) * (0.6 + k * 0.17);
        for (let j = 0; j < 13 - k * 0.3; j++) {
          const px = x - 13 - k;
          const py = Math.round(y + 3 + j + wave - k * 0.1);
          const colors = cloth.pattern?.(px, py - wave) ?? coat.red;
          p.set(px, py, colors[wave < -0.8 ? 2 : wave > 1 ? 0 : 1]);
        }
      }
    ball(p, x - 8, y - 15 - up, 16, 13, cloth);
    ball(p, x + 8, y - 10 - up, 14, 10, cloth);
    ball(p, x, y, 22, 17.6 + up, cloth);
    // The front edge of the shirt, its buttons and the collar.
    for (let py = y - 10 - up; py < y + 17; py++) {
      const px = x + 7 + Math.round(Math.sin((py - y + 9) * 0.11) * 2.4);
      if (!p.get(px, py)) continue;
      p.set(px, py, coat.black[0]);
      if ((py - y + 60) % 6 === 0) p.set(px + 2, py, coat.claw[0]);
    }
    for (const side of [-1, 1])
      for (let k = 0; k < 6; k++)
        for (let i = 0; i < 7 - k; i++) {
          const edge = i === 0 || i === 6 - k;
          const px = x + 7 + side * (1 + i + k * 0.4);
          p.set(px, y - 7 + k - up, edge ? coat.black[0] : coat.red[side < 0 ? 1 : 2]);
        }
  });
}

/** A leg from the hip to a big flat foot. (x, y) is the ground under the foot. */
function paintLeg(d: Layer, coat: Coat, hip: Joint, knee: Joint, x: number, y: number, lift = 0) {
  add(d, coat, true, (p) => {
    limb(p, [knee[0], knee[1], knee[2] - 1], [x, y - 5, 5.6], fur(coat.fur, lift - 0.1));
    ball(p, x + 1, y - 3.5, 8.4, 3.7, fur(coat.fur, lift));
    limb(p, hip, knee, fur(coat.fur, lift));
    claws(p, coat, x - 3, y - 1, 4);
  });
}

/** An arm: shirt down to the rolled-up sleeve, then fur. */
function paintArm(d: Layer, coat: Coat, a: Joint, b: Joint, c: Joint, near = false) {
  add(d, coat, !near, (p) => {
    limb(p, b, c, fur(coat.fur, 0.02));
    limb(p, a, b, sleeve(coat, a, b, near ? -0.04 : 0.02));
    if (near) claws(p, coat, c[0] - 3, c[1] + 4, 3);
  });
}
/** The mug, and the fingers around it. */
function paintHeld(d: Layer, coat: Coat, [x, y, tilt]: [number, number, number]) {
  const mug = canvas();
  paintMug(mug, x, y, tilt);
  stamp(d, mug, 0, 0, { tint: DUSK, amount: coat.dusk });
  if (tilt > 1) return;
  for (let i = 0; i < 3; i++) {
    rect(d, x - 5, y - 6 + i * 2, 3 - (i >> 1), 1, coat.fur[3]);
    rect(d, x - 5, y - 5 + i * 2, 3 - (i >> 1), 1, coat.fur[0]);
  }
}

type Look = 'fire' | 'ahead' | 'left' | 'up' | 'shut' | 'wide';
/** Where the pupils are, and how many pixels of eye show under the lid. */
const LOOKS: Record<Look, { side: number; open: number }> = {
  fire: { side: 1, open: 2 },
  ahead: { side: 0.5, open: 2 },
  left: { side: 0, open: 2 },
  up: { side: 0.5, open: 3 },
  shut: { side: 0, open: 0 },
  wide: { side: 0.5, open: 4 },
};
/** Each eye's left edge and width. He's half turned, so the far one is narrower. */
const EYES = [
  { x: -5, w: 5 },
  { x: 5, w: 4 },
];

/** (x, y) is the bridge of his nose. */
function paintHead(d: Layer, coat: Coat, x: number, y: number, look: Look, brow = 0, ear = 0) {
  const f = coat.fur;
  const { side, open } = LOOKS[look];
  add(d, coat, true, (p) => {
    for (const [ex, ey] of [
      [x - 10 - ear, y - 6 + ear],
      [x + 13, y - 6],
    ]) {
      ball(p, ex, ey, 3.3, 3.4, fur(f));
      ball(p, ex + 0.5, ey + 0.8, 1.4, 1.8, { colors: [f[0]] });
    }
    ball(p, x - 5.5, y + 6, 6.9, 7.4, fur(f, -0.04));
    ball(p, x + 8.5, y + 6, 6.4, 7.4, fur(f));
    ball(p, x + 1.5, y, 12.2, 8.8, fur(f, 0.04));
    ball(p, x + 2, y + 11, 8, 5.6, fur(f, -0.12));
    // Shaggy cheeks
    for (const [i, j, step] of [
      [-13, 6, 1],
      [-13, 7, 1],
      [-14, 8, 1],
      [-12, 11, 1],
      [-11, 12, 0],
      [-9, 14, 0],
      [15, 6, 3],
      [15, 7, 3],
      [16, 8, 3],
      [14, 11, 2],
      [13, 12, 2],
    ])
      p.set(x + i, y + j, f[step]);
    ball(p, x + 2, y + 8.5, 7, 5.4, { colors: coat.muzzle, light: LIGHT });

    EYES.forEach((eye, n) => {
      const left = x + eye.x;
      const lid = y + 1 - open;
      const raised = look === 'wide' ? 3 : n ? brow * 3 : 0;
      // Heavy brow, tired lid, the eye, and the bag under it
      rect(p, left - 1, y - 4 - raised, eye.w + 1, 1, f[4]);
      rect(p, left - 1 - (n ? 0 : 1), y - 3 - raised, eye.w + 2, 1, f[0]);
      rect(p, left - 1, y - 2 - raised, eye.w + 1, 1, f[0]);
      if (raised) rect(p, left, y - 2, eye.w, 1, f[3]);
      if (open) {
        rect(p, left - 1, lid, eye.w + 1, 1, INK);
        rect(p, left, lid + 1, eye.w, open, coat.eye[1]);
        rect(p, left + Math.round((eye.w - 2) * side), lid + 1, 2, Math.min(2, open), INK);
      } else {
        rect(p, left, y - 1, eye.w, 2, f[2]);
        rect(p, left - 1, y + 1, eye.w + 1, 1, INK);
      }
      rect(p, left, y + 2 + (open ? 0 : 1), eye.w - 1, 1, f[1]);
    });

    // Nose, and a mouth that has never once smiled
    rect(p, x, y + 3, 5, 3, INK);
    rect(p, x + 1, y + 6, 3, 1, INK);
    rect(p, x + 2, y + 7, 1, 3, INK);
    rect(p, x + 2, y + 3, 2, 1, mix(INK, coat.eye[1], 0.45));
    rect(p, x - 2, y + 10, 9, 1, INK);
    p.set(x - 3, y + 11, INK);
    p.set(x + 7, y + 11, INK);
  });
}

const picture = (paint: (d: Layer, coat: Coat, rest: string[]) => void) =>
  cached((key) => {
    const [light, ...rest] = key.split('|');
    const d = canvas();
    paint(d, dress(light), rest);
    return trim(d);
  });

const seats = picture(paintLog);
const bodies = picture((d, coat, [up]) => {
  paintTorso(d, coat, -1, -31, Number(up));
  paintLeg(d, coat, [8, -17, 8], [15, -16, 8], 17, 0);
  paintLeg(d, coat, [-10, -17, 9], [-12, -15, 9], -12, 1);
});
const heads = picture((d, coat, [look, brow, ear]) =>
  paintHead(d, coat, 0, 0, look as Look, Number(brow), Number(ear)),
);
const resting = picture((d, coat) => {
  paintArm(d, coat, [-20, -40, 8.5], [-24, -28, 7.5], [-14, -19, 5.5], true);
});

type Mug = [x: number, y: number, tilt: number];
interface Reach {
  shoulder: Joint;
  elbow: Joint;
  paw: Joint;
  mug: Mug;
}
/** From resting on his knee to the mug at his lips. */
const SIP: Reach[] = [
  { shoulder: [18, -37, 7], elbow: [24, -29, 6.3], paw: [19, -24, 5], mug: [21, -24, 0] },
  { shoulder: [18, -37, 7], elbow: [25, -30, 6.3], paw: [20, -29, 5], mug: [20, -31, 0] },
  { shoulder: [17, -37, 7], elbow: [25, -32, 6.3], paw: [18, -36, 5], mug: [16, -38, 1] },
  { shoulder: [17, -37, 7], elbow: [25, -34, 6.3], paw: [15, -39, 5], mug: [11, -40, 2] },
];
/** Standing: a toast to nobody in particular. */
const TOAST: Reach[] = [
  { shoulder: [16, -53, 7], elbow: [26, -46, 6.3], paw: [27, -55, 5], mug: [28, -58, 0] },
  { shoulder: [16, -54, 7], elbow: [28, -52, 6.3], paw: [29, -64, 5], mug: [30, -67, 0] },
  { shoulder: [16, -55, 7], elbow: [28, -58, 6.3], paw: [28, -72, 5], mug: [29, -76, 0] },
];
const reaches = picture((d, coat, [toast, step]) => {
  const { shoulder, elbow, paw, mug } = (toast === '1' ? TOAST : SIP)[Number(step)];
  paintArm(d, coat, shoulder, elbow, paw);
  paintHeld(d, coat, mug);
});

const standing = picture((d, coat, [up]) => {
  paintLeg(d, coat, [9, -24, 9], [11, -14, 7.5], 12, 0);
  paintLeg(d, coat, [-11, -24, 9.5], [-12, -14, 8], -12, 1);
  paintTorso(d, coat, -1, -45, Number(up));
  paintArm(d, coat, [-21, -54, 8.5], [-27, -40, 7.5], [-25, -28, 5.5], true);
});

const RUN_FRAMES = 8;
const running = picture((d, coat, [step]) => {
  const turn = (Number(step) / RUN_FRAMES) * Math.PI * 2;
  const up = Math.round(Math.abs(Math.sin(turn)) * 4);
  const leg = (angle: number, lift: number) => {
    const reach = Math.cos(angle);
    const high = Math.max(0, Math.sin(angle));
    const x = Math.round(reach * 17 + 1);
    const y = -Math.round(high * 13) - (reach < -0.7 ? 3 : 0);
    paintLeg(d, coat, [1, -24 - up, 9], [reach * 9 + 7, -16 - high * 8 - up, 7.5], x, y, lift);
  };
  const swing = Math.cos(turn);
  leg(turn + Math.PI, -0.16);
  paintTorso(d, coat, 0, -39 - up, 0, Number(step) % 4);
  leg(turn, 0);
  // The mug goes first. It always has.
  const lift = Math.round(Math.sin(turn * 2) * 2);
  paintArm(d, coat, [18, -46 - up, 7], [27, -39 - up, 6.2], [33, -46 - up + lift, 5]);
  paintHeld(d, coat, [36, -47 - up + lift, 0]);
  paintHead(d, coat, 9, -61 - up, 'wide', 0, 1);
  paintArm(
    d,
    coat,
    [-15, -48 - up, 8.2],
    [-21 - swing * 7, -37 - up, 7],
    [-17 - swing * 13, -29 - up - Math.abs(swing) * 5, 5.4],
    true,
  );
});

/** 0 to 3: how far up the mug is. He never hurries. */
function sip(t: number, danger: number) {
  const every = danger > 0.66 ? 5 : danger > 0.33 ? 8 : 13;
  const k = (t % every) - (every - 3.6);
  return k < 0 ? 0 : k < 0.25 ? 1 : k < 0.5 ? 2 : k < 2.9 ? 3 : k < 3.15 ? 2 : 1;
}

/** The log he sits on, for when he's left it. */
export function drawSeat(d: Layer, x: number, y: number, state: BearState) {
  stamp(d, seats(lightOn(state)), x, y);
}

/** (x, y) is the ground under him. */
export function drawBear(
  d: Layer,
  x: number,
  y: number,
  state: BearState,
  options: StampOptions = {},
) {
  const { pose, t, danger, alert } = state;
  const { flip = false, scale = 1 } = options;
  const light = lightOn(state);
  const place = (part: Layer, dx = 0, dy = 0) =>
    stamp(d, part, x + dx * scale * (flip ? -1 : 1), y + dy * scale, options);

  if (pose === 'run') {
    place(running(`${light}|${Math.floor(t * 15) % RUN_FRAMES}`));
    drawSlosh(d, x, y, state, flip ? -scale : scale);
    return;
  }

  const up = Math.sin(t * 1.5) > 0.1 ? 1 : 0;
  const blink = t % 4.3 < 0.14 || (t % 12.9 > 0.3 && t % 12.9 < 0.42);
  const ear = t % 7.1 < 0.12 || (t % 7.1 > 0.24 && t % 7.1 < 0.34) ? 1 : 0;
  const look = blink ? 'shut' : alert ? 'up' : danger > 0.4 ? 'left' : 'fire';
  if (pose === 'cheer') {
    const k = t % 3.2;
    const step = k < 0.5 ? 0 : k < 0.64 ? 1 : k < 2.5 ? 2 : k < 2.7 ? 1 : 0;
    const nod = k > 1.2 && k < 1.9 ? 2 : 0;
    place(seats(light));
    place(standing(`${light}|${up}`));
    place(reaches(`${light}|1|${step}`), 0, -up);
    place(heads(`${light}|${blink || nod ? 'shut' : 'ahead'}|0|${ear}`), 3, -67 - up + nod);
    return;
  }

  const step = sip(t, danger);
  const head = heads(`${light}|${look}|${danger > 0.85 ? 1 : 0}|${ear}`);
  const arm = reaches(`${light}|0|${step}`);
  place(seats(light));
  place(bodies(`${light}|${up}`));
  if (step < 2) place(arm, 0, -up);
  place(head, 3, -53 - up);
  if (step > 1) place(arm, 0, -up);
  place(resting(light), 0, -up);
  if (!step && !flip && scale === 1) drawSteam(d, x + 21, y - 24 - up, t);
}

const COFFEE = ramp('#4a2212', '#8a4c26', '#c98a4e');
/** Coffee leaves the mug a gulp at a time, and lands behind him. */
function drawSlosh(d: Layer, x: number, y: number, { t, fire, dawn }: BearState, scale: number) {
  const tall = Math.abs(scale);
  const dim = Math.max(fire, dawn) < 0.42 ? 0.5 : 0;
  const [dark, middle, bright] = COFFEE.map((color) => mix(color, DUSK, dim));
  for (let i = 0; i < 6; i++) {
    const turn = t * 1.7 + i / 6;
    const age = turn % 1;
    const luck = hash(i, Math.floor(turn));
    const px = x + (36 - age * (14 + luck * 30)) * scale;
    const py = y + (-58 - age * (44 + luck * 26) + age * age * 84) * tall;
    const big = age < 0.75 && tall > 0.6 ? 2 : 1;
    rect(d, px, py, big, big + (luck > 0.5 ? 1 : 0), dark);
    rect(d, px, py, big, 1, middle);
    if (big > 1) d.set(px, py, bright);
  }
}

const RIM_BLUE = ramp('#2a4274', '#5f86c8');
/** All that can be seen of him once he's in the tent: two eyes and the rim of a mug. */
export function drawHidingBear(d: Layer, t: number) {
  const shake = Math.floor(t * 12) % 2;
  const x = TENT.x - 5 + (t % 1.9 < 1.2 ? shake : 0);
  const y = TENT.y - 18;
  if (t % 3.1 > 0.14) {
    const glance = t % 5.3;
    const side = glance < 2.4 ? 0 : glance < 4 ? 2 : 1;
    const white = COATS.eye[1][1];
    for (const eye of [x, x + 7]) {
      rect(d, eye, y, 4, 5, white);
      rect(d, eye + side, y + 2, 2, 2, INK);
    }
  }
  // The rim of the mug he saved, held close
  const mx = TENT.x + 1;
  const my = TENT.y - 9;
  rect(d, mx + 1, my, 6, 1, RIM_BLUE[1]);
  rect(d, mx + 1, my + 2, 6, 1, RIM_BLUE[0]);
  d.set(mx, my + 1, RIM_BLUE[1]);
  d.set(mx + 7, my + 1, RIM_BLUE[1]);
  rect(d, mx + 1 + (Math.floor(t * 1.5) % 4), my, 2, 1, WHITE);
}
