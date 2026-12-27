import { bay, vn } from './draw';
import { ridgeC } from './hills';
import { BX, BY, FX, FY, H, HZ, W } from './layout';
import { T, type TimeOfDay } from './palette';
import { TENT } from './tent';
import { BUSHES, drawTrees, TREES } from './trees';

// Working out where light can reach is slow, so it's done once. Each frame only fades the results.

/** Things that stand on the ground: middle of the base, half its width, and height. */
const STANDING: [x: number, y: number, half: number, height: number][] = [
  ...TREES.map(([x, y, w, tiers]): [number, number, number, number] => [x, y, w * 0.6, tiers * 11]),
  ...BUSHES.map(([x, y, size]): [number, number, number, number] => [x, y + size * 0.6, size, 12]),
  [TENT.x, TENT.y, 25, 40],
  [BX + 16, BY + 36, 14, 34],
  [38, 188, 9, 10],
  [161, 179, 14, 12],
];
/** The ground is seen at an angle, so distances up and down the screen are really longer. */
const TILT = 1.7;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

/** How dark each bit of ground is, 0 to 1: `contact` always, `cast` only in firelight. */
let shade: { contact: Float32Array; cast: Float32Array } | undefined;
function getShade() {
  if (shade) return shade;
  shade = { contact: new Float32Array(W * H), cast: new Float32Array(W * H) };
  const fireY = FY + 4;
  for (let x = 0; x < W; x++)
    for (let y = ridgeC(x) + 6; y < H; y++) {
      // The far edge of the clearing sits in the shade of the forest.
      let contact = 0.7 * clamp(1 - (y - ridgeC(x) - 6) / 16);
      let cast = 0;
      for (const [cx, cy, half, height] of STANDING) {
        const gap = Math.hypot((x - cx) / half, ((y - cy) * TILT * 1.6) / half) - 1;
        contact = Math.max(contact, 0.85 * clamp(1 - (gap * half) / 7));

        const awayX = cx - FX;
        const awayY = (cy - fireY) * TILT;
        const distance = Math.hypot(awayX, awayY);
        const dx = x - cx;
        const dy = (y - cy) * TILT;
        const along = (dx * awayX + dy * awayY) / distance;
        const across = Math.abs(dx * awayY - dy * awayX) / distance;
        const length = height * 1.6;
        if (along < -3 || along > length) continue;
        const width = half * (0.85 + along / distance);
        const soft = 2 + along * 0.12;
        cast = Math.max(cast, clamp((width - across) / soft + 0.5) * (1 - along / length) ** 0.7);
      }
      shade.contact[y * W + x] = contact;
      shade.cast[y * W + x] = cast;
    }
  return shade;
}

/** Warm light in dithered rings: 0 (dark) to 1 (brightest). */
const RINGS = 6;
const stepped = (value: number, x: number, y: number) =>
  Math.floor(clamp(value) * RINGS + bay(x, y)) / RINGS;

/**
 * Lights the ground and everything drawn so far. `air` and `land` are what's there
 * with nothing in front.
 * `gloom`, from 0 to 1, darkens whatever the fire can't reach.
 */
export function addLight(
  data: Uint32Array,
  { air, land }: { air: Uint32Array; land: Uint32Array },
  { time, t, fire, gloom }: { time: TimeOfDay; t: number; fire: number; gloom: number },
) {
  const { contact, cast } = getShade();
  const { glow, night } = T[time];
  const flicker = 1 + 0.035 * Math.sin(t * 9) + 0.03 * Math.sin(t * 5.3);
  const reach = (30 + fire * 90) * flicker;
  const strongest = 1 - (1 - glow) ** 4;
  for (let y = gloom ? 0 : HZ; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const color = data[i];
      const ground = color === land[i];
      const near = fire > 0.04 && y >= HZ ? 1 - Math.hypot(x - FX, (y - FY - 2) * 1.35) / reach : 0;
      const shadow = ground ? cast[i] : 0;
      const light = near > 0 ? strongest * stepped(near * (1 - shadow * 0.85), x, y) : 0;
      let dark = ground ? stepped(contact[i], x, y) * (0.28 + night * 0.14) : 0;
      if (shadow && near > 0)
        dark = Math.max(dark, stepped(shadow, x, y) * night * Math.min(1, near * 1.6) * 0.75);
      if (gloom) {
        const open = color === air[i] ? 0.25 : 0.72;
        const gone = gloom * night * open * (1 - Math.max(0, near));
        dark = 1 - (1 - dark) * (1 - stepped(gone, x, y));
      }
      if (!light && !dark) continue;
      const mix = (shift: number, target: number) => {
        const from = ((color >> shift) & 255) * (1 - dark);
        return Math.round(from + (target - from) * light) << shift;
      };
      data[i] = ((255 << 24) | mix(16, 64) | mix(8, 148) | mix(0, 255)) >>> 0;
    }
}

function texture(paint: (x: number, y: number) => number, [r, g, b]: number[]) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      // The dither hides the bands you'd otherwise see in a faint glow.
      image.data.set([r, g, b, clamp(paint(x, y)) * 255 + bay(x, y) - 0.5], (y * W + x) * 4);
  context.putImageData(image, 0, 0);
  return canvas;
}

/** Firelight hanging in the smoke, with darker gaps behind anything in its way. */
function fireHaze(seed: number) {
  const { cast } = getShade();
  return texture(
    (x, y) => {
      const dx = x - FX;
      const dy = y - (FY - 12);
      const distance = Math.hypot(dx, dy * 1.1);
      const angle = Math.atan2(dy, dx) + Math.PI;
      const shafts = 0.55 + 0.9 * vn(angle * 5 + seed, seed) * clamp(distance / 30);
      return 0.42 * clamp(1 - distance / 120) ** 2.2 * shafts * (1 - 0.8 * cast[y * W + x]);
    },
    [255, 150, 64],
  );
}

/** Where the moon or sun is, the color of its light and how strong it is. */
const SKY_LIGHT: Record<
  'Night' | 'Dawn',
  { x: number; y: number; color: number[]; strength: number }
> = {
  Dawn: { x: 98, y: 50, color: [255, 214, 140], strength: 0.75 },
  Night: { x: 100, y: 32, color: [140, 172, 255], strength: 0.26 },
};

/** Light from the sky, streaming between the trees. */
function skyRays(time: 'Night' | 'Dawn', trees: Uint32Array) {
  const { x: sunX, y: sunY, color, strength } = SKY_LIGHT[time];
  const STEPS = 40;
  return texture((x, y) => {
    let open = 0;
    // Walk towards the light. Every open bit of sky on the way adds to the beam.
    for (let i = 0; i < STEPS; i++) {
      const k = i / STEPS;
      const px = Math.round(x + (sunX - x) * k);
      const py = Math.round(y + (sunY - y) * k);
      if (!trees[py * W + px]) open++;
    }
    const distance = Math.hypot(x - sunX, y - sunY);
    const angle = Math.atan2(y - sunY, x - sunX);
    const shafts = 0.6 + 0.4 * vn(angle * 7 + 20, 3);
    const beam = clamp(1 - distance / 170) ** 1.5 * (open / STEPS) ** 3 * shafts * 0.6;
    return strength * beam;
  }, color);
}
function halo(time: 'Night' | 'Dawn') {
  const { x: sunX, y: sunY, color, strength } = SKY_LIGHT[time];
  return texture(
    (x, y) => strength * clamp(1 - Math.hypot(x - sunX, y - sunY) / 34) ** 2 * 0.8,
    color,
  );
}

/** How many pixels the moon and sun are below their highest point, and how far they can go. */
export type Low = Record<'Night' | 'Dawn', number>;
export const LOWEST: Low = { Night: 36, Dawn: 26 };

const textures = new Map<string, HTMLCanvasElement>();
function getTexture(name: string, make: () => HTMLCanvasElement) {
  let made = textures.get(name);
  if (!made) textures.set(name, (made = make()));
  return made;
}

/**
 * The smooth glow that sits over the pixel art. It has its own canvas, which the browser scales up
 * softly and blends for us, so it costs two small image copies per frame.
 */
export function drawGlow(
  context: CanvasRenderingContext2D,
  { t, fire, dawn, low }: { t: number; fire: number; dawn: number; low: Low },
  pixels: (data: Uint32Array) => Parameters<typeof drawTrees>[0],
) {
  context.clearRect(0, 0, W, H);
  context.globalCompositeOperation = 'lighter';
  const draw = (image: HTMLCanvasElement, alpha: number, y = 0) => {
    if (alpha <= 0) return;
    context.globalAlpha = clamp(alpha);
    context.drawImage(image, 0, y);
  };
  for (const time of ['Night', 'Dawn'] as const) {
    const rays = getTexture(`${time} rays`, () => {
      const trees = new Uint32Array(W * H);
      drawTrees(pixels(trees), time, 0, false);
      drawTrees(pixels(trees), time, 0, true);
      return skyRays(time, trees);
    });
    const high = 1 - low[time] / LOWEST[time];
    const amount = time === 'Dawn' ? dawn : 1 - dawn;
    draw(rays, amount * high);
    draw(
      getTexture(`${time} halo`, () => halo(time)),
      amount * (0.3 + 0.7 * high),
      low[time],
    );
  }
  // Two patterns of shafts, fading in and out of each other, look like drifting smoke.
  const drift = 0.5 + 0.5 * Math.sin(t * 0.9);
  const strength = fire * (1 - dawn * 0.75) * (1 + 0.08 * Math.sin(t * 9));
  draw(
    getTexture('haze1', () => fireHaze(3)),
    strength * drift,
  );
  draw(
    getTexture('haze2', () => fireHaze(11)),
    strength * (1 - drift),
  );
}
