import { ball, cached, clamp, hash, hex, Layer, limb, line, outline, ramp, stamp } from './draw';
import { idle, stampPose } from './monsters';
import { drawSteam } from './mug';
import { EDGE } from './palette';

const IRON = ramp('#17161f', '#2a2a36', '#454654', '#74768a');
const EGG = ramp('#cbb9a6', '#f7eddb', '#ffffff');
const YOLK = ramp('#d9821f', '#ffbe32', '#fff0a0');
const BACON = ramp('#7a231f', '#b8423a', '#f0b79a');

/** Breakfast, in a cast-iron pan. */
const pan = cached(() => {
  const d = new Layer(48, 24, 16, 14);
  limb(d, [10, 1, 1.6], [25, 4, 1.4], { colors: IRON });
  d.set(25, 4, EDGE);
  ball(d, 0, 1.6, 13, 5.4, { colors: IRON.slice(0, 3) });
  ball(d, 0, 0, 13, 5, { colors: [IRON[3]] });
  ball(d, 0, 0.4, 11.6, 4, { colors: [IRON[0]] });
  for (const [x, y] of [
    [-5.5, -0.4],
    [1, 1.4],
  ]) {
    ball(d, x, y + 0.4, 4.4, 2.3, { colors: [EGG[0]] });
    ball(d, x, y, 4.2, 2, { colors: [EGG[1]] });
    ball(d, x, y - 0.4, 1.7, 1.3, { colors: [YOLK[1]] });
    d.set(x - 1, y - 1, YOLK[2]);
    d.set(x + 1, y + 1, YOLK[0]);
  }
  for (const [x, y] of [
    [3, -2],
    [6, 0],
  ])
    for (let i = 0; i < 6; i++) {
      const wave = Math.round(Math.sin(i * 1.5) * 0.8);
      d.set(x + i * 0.7, y + wave, BACON[2]);
      d.set(x + i * 0.7, y + 1 + wave, BACON[i % 3 ? 1 : 0]);
    }
  outline(d, EDGE);
  return d;
});
function drawBreakfast(d: Layer, x: number, y: number, t: number) {
  stamp(d, pan(''), x, y);
  // Fat spits
  for (let i = 0; i < 5; i++) {
    const turn = t * (1.5 + hash(i, 71)) + i * 0.4;
    const age = turn % 1;
    const throwX = (hash(i, Math.floor(turn)) - 0.5) * 16;
    if (age < 0.6)
      d.set(x + throwX * (0.4 + age), y - 2 - Math.sin(age * 5.2) * 7, YOLK[age < 0.3 ? 2 : 1]);
  }
  drawSteam(d, x - 5, y + 7, t);
  drawSteam(d, x + 4, y + 7, t * 1.1 + 5);
}

interface Guest {
  name: string;
  /** Where he waits among the trees. Sides are as far out as the screen goes. */
  from: [x: number, y: number];
  to: [x: number, y: number];
  /** Seconds after sunrise. */
  start: number;
  long: number;
  /** Which way he faces once he's there. */
  flip: boolean;
}
/** In the order they're drawn, back to front. */
const GUESTS: Guest[] = [
  { name: 'spirit', from: [-8, -46], to: [9, -39], start: 0.5, long: 2, flip: false },
  { name: 'boulder', from: [-130, 44], to: [-54, 45], start: 0.6, long: 3.2, flip: false },
  { name: 'stooped', from: [130, 64], to: [52, 52], start: 1.5, long: 3.8, flip: true },
  { name: 'bird', from: [-134, 60], to: [-8, 53], start: 3.4, long: 4, flip: false },
];
/** A shuffle, a long stop to see if anybody minds, then the rest of the way. */
const walk = (k: number) =>
  k < 0.4 ? k * 1.3 : k < 0.58 ? 0.52 : 0.52 + ((k - 0.58) / 0.42) * 0.48;

function drawGuest(d: Layer, guest: Guest, t: number, age: number, sides: [number, number]) {
  const { name, from, to, start, long, flip } = guest;
  const k = clamp((age - start) / long);
  const along = walk(k);
  const x0 = clamp(from[0], sides[0] - 24, sides[1] + 24);
  const x = x0 + (to[0] - x0) * along;
  const y = from[1] + (to[1] - from[1]) * along;
  const pose = { ...idle(name, t, true), mug: true };
  const walking = k > 0 && k < 1 && !(k >= 0.4 && k < 0.58);
  if (walking) {
    pose.step = Math.floor(t * 5) % 2 ? 1 : 2;
    pose.up = pose.step === 1 ? 1 : 0;
  } else if (k > 0 && k < 1) pose.look = Math.floor(t * 2) % 2 ? 1 : -1;
  else if (k === 1) {
    // A polite nod on arrival, then now and again, answered by the next one along.
    const since = age - start - long - 0.3;
    const beat = since < 1 ? since : (age - GUESTS.indexOf(guest) * 0.7) % 5.6;
    if (beat > 0 && beat < 0.8) pose.nod = beat < 0.15 || beat > 0.6 ? 1 : 2;
  }
  stampPose(d, name, x, y, pose, k < 1 ? to[0] < x0 : flip, t);
}

const LEAVES = [
  ramp('#b8563a', '#f0a04b'),
  ramp('#c86a8a', '#ffc4d0'),
  ramp('#7f8f35', '#d3d160'),
  ramp('#d8b070', '#fff0c4'),
];
function drawLeaves(d: Layer, t: number, age: number, width: number) {
  for (let i = 0; i < 16; i++) {
    const speed = 9 + hash(i, 81) * 10;
    const fall = (age + hash(i, 82) * 14 - 1.5) * speed;
    if (age < hash(i, 83) * 3) continue;
    const swing = t * (1 + hash(i, 84)) + i;
    const x = -d.ox + ((hash(i, 85) * width + fall * 0.5 + Math.sin(swing) * 7 + width) % width);
    const y = -150 + (fall % 230);
    const [dark, bright] = LEAVES[i % 4];
    const turned = Math.cos(swing);
    if (turned > 0.4) line(d, x, y, x + 2, y, bright);
    else if (turned > -0.4) line(d, x, y, x + 1, y + 1, dark);
    else line(d, x, y, x, y + 1, i % 3 ? dark : hex('#fff6df'));
  }
}

/** The things in the forest only wanted breakfast. */
export function drawParty(d: Layer, { t, age, width }: { t: number; age: number; width: number }) {
  const sides: [number, number] = [-d.ox, width - d.ox];
  drawGuest(d, GUESTS[0], t, age, sides);
  if (age > 0.8) drawBreakfast(d, 5, 13, t);
  for (const guest of GUESTS.slice(1)) drawGuest(d, guest, t, age, sides);
  drawLeaves(d, t, age, width);
}
