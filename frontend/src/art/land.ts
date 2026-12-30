import { clamp, mix, noise, type Color } from './draw';
import type { Tone } from './palette';

const SKY = 255;
const WATER = 254;
/** How many steps the firelight falls away in. */
const STEPS = 4;

/**
 * Everything that stands still. It's painted once for the dark, the firelight and the morning, so
 * lighting a frame only has to pick a color for each pixel.
 */
export class Land {
  readonly w: number;
  readonly h: number;
  /** Where the fire is in it. */
  readonly ox: number;
  readonly oy: number;
  /** Where the thing being drawn stands. Light reaches all of it from there. */
  foot: number | null = null;
  private readonly night: Uint32Array;
  private readonly lit: Uint32Array;
  private readonly dawn: Uint32Array;
  /** How far each pixel is from the fire. */
  private readonly far: Uint8Array;
  private readonly steps: Uint32Array[];
  private mixed = '';

  constructor(w: number, h: number, ox: number, oy: number) {
    this.w = w;
    this.h = h;
    this.ox = ox;
    this.oy = oy;
    this.night = new Uint32Array(w * h);
    this.lit = new Uint32Array(w * h);
    this.dawn = new Uint32Array(w * h);
    this.far = new Uint8Array(w * h).fill(SKY);
    this.steps = Array.from({ length: STEPS }, () => new Uint32Array(w * h));
  }

  get left() {
    return -this.ox;
  }
  get right() {
    return this.w - this.ox;
  }
  get top() {
    return -this.oy;
  }
  get bottom() {
    return this.h - this.oy;
  }

  /** Water keeps its own color. The light on it moves, so it's drawn every frame instead. */
  water(x: number, y: number, tone: Tone, step: number) {
    this.set(x, y, tone, step);
    const i = (Math.round(y) + this.oy) * this.w + Math.round(x) + this.ox;
    if (this.has(x, y)) this.far[i] = WATER;
  }

  set(x: number, y: number, tone: Tone, step: number, sky = false) {
    x = Math.round(x);
    y = Math.round(y);
    const px = x + this.ox;
    const py = y + this.oy;
    if (px < 0 || py < 0 || px >= this.w || py >= this.h) return;
    const i = py * this.w + px;
    const pick = (colors: Color[]) => colors[clamp(Math.floor(step), 0, colors.length - 1)];
    this.night[i] = pick(tone.night);
    this.lit[i] = pick(tone.lit ?? tone.night);
    this.dawn[i] = pick(tone.dawn);
    const foot = this.foot ?? y;
    const far = Math.hypot(x, foot * 2.1, (foot - y) * 0.6) + noise(x * 0.16, y * 0.3) * 12;
    this.far[i] = sky ? SKY : Math.min(WATER - 1, far);
  }

  private has(x: number, y: number) {
    const px = Math.round(x) + this.ox;
    const py = Math.round(y) + this.oy;
    return px >= 0 && py >= 0 && px < this.w && py < this.h;
  }
  private is(x: number, y: number, kind: number) {
    const i = (Math.round(y) + this.oy) * this.w + Math.round(x) + this.ox;
    return this.has(x, y) && this.far[i] === kind;
  }
  isSky(x: number, y: number) {
    return this.is(x, y, SKY);
  }
  /** Water with nothing standing in front of it. */
  isWater(x: number, y: number) {
    return this.is(x, y, WATER);
  }

  /** Copies the part on screen, lit in flat steps out to `reach`. */
  light(
    data: Uint32Array,
    size: { w: number; h: number; x: number; y: number },
    { reach, dawn, danger }: { reach: number; dawn: number; danger: number },
  ) {
    this.mix(Math.round(dawn * 24) / 24, Math.round(danger * 6) / 6);
    const { far, steps, w } = this;
    const pick = Array.from({ length: 256 }, (_, d) =>
      d < reach * 0.42 ? steps[3] : d < reach * 0.7 ? steps[2] : d < reach ? steps[1] : steps[0],
    );
    pick[SKY] = steps[0];
    pick[WATER] = steps[0];
    for (let y = 0; y < size.h; y++) {
      let from = (y - size.y + this.oy) * w + this.ox - size.x;
      let to = y * size.w;
      for (const end = to + size.w; to < end; to++, from++) data[to] = pick[far[from]][from];
    }
  }

  private mix(dawn: number, danger: number) {
    const key = `${dawn} ${danger}`;
    if (key === this.mixed) return;
    this.mixed = key;
    this.steps.forEach((step, s) => {
      const fire = s / (STEPS - 1);
      for (let i = 0; i < step.length; i++) {
        // Firelight never reaches the sky or the water, so `light` only uses their first step.
        if (s && this.far[i] >= WATER) continue;
        let color = this.night[i];
        if (danger) color = mix(color, 0xff100604, danger * 0.45);
        if (fire) color = mix(color, this.lit[i], fire);
        if (dawn) color = mix(color, this.dawn[i], dawn);
        step[i] = color;
      }
    });
  }
}
