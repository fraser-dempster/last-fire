import { hsh, rect, sprite, stamp, type Sprite, type Surface } from './draw';
import { eyes } from './eyes';
import { W } from './layout';
import { DK } from './palette';

const COLORS: Record<string, string> = {
  K: '#2a1712',
  W: '#ffffff',
  w: '#fff0d8',
  o: '#e07a35',
  O: '#b85a26',
  g: '#a39a98',
  G: '#77706f',
  k: '#3d3840',
  p: '#f0a9a6',
  b: '#8a5f3e',
  c: '#b98a5a',
  y: '#f2b63c',
};
/** What the eyes in the dark turn out to be. */
const ANIMALS = {
  Fox: [
    '.o.....o....',
    '.oo...oo....',
    '.ooooooo....',
    '.oKoooKo....',
    '.owwowwo....',
    '..wwKww.....',
    '..ooooo...o.',
    '.ooowooo.oo.',
    '.oowwwoo.ooo',
    '.oowwwooOow.',
    '.ooowooOOww.',
    '.kk.kk.OO...',
  ],
  Rabbit: [
    '.g...g..',
    '.gp..gp.',
    '.gp..gp.',
    '.gp..gp.',
    '.ggggggg',
    '.gKgggKg',
    '.gggpggg',
    '..wwwww.',
    '.ggwwwgg',
    'wggwwwgg',
    'wggwwwgg',
    '..GG.GG.',
  ],
  Raccoon: [
    '.G.....G....',
    '.GG...GG....',
    '.ggggggg....',
    '.kkgggkk....',
    '.kWkgkWk..k.',
    '.wwwKwww.kgk',
    '..wwwww..ggg',
    '..ggggg..kkk',
    '.ggwwwgg.ggg',
    '.ggwwwggkkk.',
    '.ggwwwggg...',
    '.kk...kk....',
  ],
  Owl: [
    '.b.....b.',
    '.bbbbbbb.',
    'bWWWbWWWb',
    'bWKWbWKWb',
    'bWWWyWWWb',
    'bbbbybbbb',
    'bcwcwcwcb',
    'bwcwcwcwb',
    'bcwcwcwcb',
    '.bbbbbbb.',
    '..yy.yy..',
  ],
};
export type Animal = keyof typeof ANIMALS;
export const ANIMAL_NAMES = Object.keys(ANIMALS) as Animal[];

const sprites = new Map<string, Sprite>();
function animal(name: Animal, flip: boolean) {
  const id = name + flip;
  let s = sprites.get(id);
  if (!s) {
    s = sprite();
    const rows = ANIMALS[name];
    const width = rows[0].length;
    for (let y = 0; y < rows.length; y++)
      for (let x = 0; x < width; x++) {
        const color = COLORS[rows[y][flip ? width - 1 - x : x]];
        if (color) s.set(x - (width >> 1), y - rows.length, color);
      }
    sprites.set(id, s);
  }
  return s;
}
/** `x` and `y` are where its feet go. */
export const drawAnimal = (d: Surface, name: Animal, x: number, y: number, flip = false) =>
  stamp(d, animal(name, flip), Math.round(x), Math.round(y), DK);

const GUESTS: { name: Animal; from: [number, number]; to: [number, number] }[] = [
  { name: 'Owl', from: [70, 90], to: [88, 122] },
  { name: 'Fox', from: [146, 94], to: [146, 146] },
  { name: 'Raccoon', from: [178, 134], to: [136, 172] },
  { name: 'Rabbit', from: [104, 88], to: [97, 190] },
];
/** When the first guest steps out, in seconds after sunrise. */
const GUESTS_AT = 1.6;

export function drawGuests(d: Surface, t: number, age: number) {
  GUESTS.forEach(({ name, from, to }, i) => {
    const k = Math.min(1, (age - GUESTS_AT - i * 0.5) / 2.4);
    // First a last look at the eyes, with a slow blink.
    if (k < 0) return eyes(d, from[0], from[1] - 8, 2, age % 1 < 0.25 ? 0.3 : 1);
    const hop = Math.abs(Math.sin(t * 6 + i * 0.8)) * (k < 1 ? 4 : 5);
    const x = from[0] + (to[0] - from[0]) * k;
    const flip = k < 1 ? to[0] < from[0] : Math.floor(t * 1.2 + i * 0.5) % 2 > 0;
    drawAnimal(d, name, x, from[1] + (to[1] - from[1]) * k - hop, flip);
  });
}

/** Honey pancakes for everyone. */
export function drawBreakfast(d: Surface, t: number, x: number, y: number) {
  const s = sprite();
  rect(s, -11, 0, 22, 2, '#dfe9ee');
  rect(s, -9, 2, 18, 1, '#a9bcc8');
  for (let i = 0; i < 4; i++) {
    rect(s, -8 + (i % 2), -3 - i * 3, 15, 3, '#e3a452');
    rect(s, -8 + (i % 2), -1 - i * 3, 15, 1, '#b8732f');
  }
  rect(s, -7, -13, 13, 1, '#ffc93d');
  for (const [drip, length] of [
    [-6, 5],
    [-1, 3],
    [4, 7],
  ])
    rect(s, drip, -12, 2, length, '#ffc93d');
  rect(s, -2, -15, 4, 2, '#fff3b8');
  stamp(d, s, x, y, DK);
  for (let i = 0; i < 6; i++)
    if ((i + Math.floor(t * 4)) % 3)
      d.set(x + Math.round(Math.sin(i * 0.9 + t * 2) * 2), y - 19 - i * 2, '#fff8ea');
}

/** Birds waking up, and petals on the wind. */
export function drawMorning(d: Surface, t: number, age: number) {
  for (let i = 0; i < 6; i++) {
    const x = Math.round(-10 - i * 13 - hsh(i, 40) * 10 + age * 17) % (W + 120);
    const y = Math.round(24 + hsh(i, 41) * 16 + Math.sin(t * 1.5 + i) * 2);
    const up = Math.floor(t * 6 + i) % 2;
    for (const side of [-1, 1]) {
      d.set(x + side, y, '#4a3550');
      d.set(x + side * 2, y + (up ? -1 : 1), '#4a3550');
    }
    d.set(x, y, '#4a3550');
  }
  const colors = ['#ff9ec4', '#ffe27a', '#ffffff', '#ff9a5a', '#a8e07a'];
  for (let i = 0; i < 44; i++) {
    const fall = (age - 0.6 - hsh(i, 50) * 4) * (16 + hsh(i, 51) * 14);
    if (fall < 0) continue;
    const y = fall % 215;
    const x = hsh(i, 52) * W + Math.sin(t * 1.6 + i) * 6;
    d.set(x, y, colors[i % 5]);
    if (Math.floor(t * 5 + i) % 2) d.set(x + 1, y, colors[i % 5]);
    else d.set(x, y + 1, colors[i % 5]);
  }
}
