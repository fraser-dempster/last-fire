import { clamp, mix, noise } from './draw';
import { SHADES, TONES, type Tone } from './palette';

const SKY = 255;
/** How many steps the firelight falls away in. */
const STEPS = 4;

/**
 * Everything that stands still. It's painted once, as numbers of colors, so lighting a frame only
 * has to work out each color once and look it up for each pixel.
 */
export class Land {
  readonly w: number;
  readonly h: number;
  /** Where the fire is in it. */
  readonly ox: number;
  readonly oy: number;
  /** Where the thing being drawn stands. Light reaches all of it from there. */
  foot: number | null = null;
  /** The color of each pixel: its tone's place in TONES times SHADES, plus the step. */
  private readonly shade: Uint8Array;
  /** How far each pixel is from the fire. */
  private readonly far: Uint8Array;

  constructor(w: number, h: number, ox: number, oy: number) {
    this.w = w;
    this.h = h;
    this.ox = ox;
    this.oy = oy;
    this.shade = new Uint8Array(w * h);
    this.far = new Uint8Array(w * h).fill(SKY);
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

  set(x: number, y: number, tone: Tone, step: number) {
    x = Math.round(x);
    y = Math.round(y);
    const px = x + this.ox;
    const py = y + this.oy;
    if (px < 0 || py < 0 || px >= this.w || py >= this.h) return;
    const i = py * this.w + px;
    this.shade[i] =
      TONES.indexOf(tone) * SHADES + clamp(Math.floor(step), 0, tone.night.length - 1);
    if (tone === TONES[0]) return void (this.far[i] = SKY);
    const foot = this.foot ?? y;
    // Math.hypot is slow, and this runs for every pixel.
    const far = Math.sqrt(x ** 2 + (foot * 2.1) ** 2 + ((foot - y) * 0.6) ** 2);
    this.far[i] = Math.min(SKY - 1, far + noise(x * 0.16, y * 0.3) * 12);
  }

  isSky(x: number, y: number) {
    const px = Math.round(x) + this.ox;
    const py = Math.round(y) + this.oy;
    return px >= 0 && py >= 0 && px < this.w && py < this.h && this.far[py * this.w + px] === SKY;
  }

  /** Copies the part on screen, lit in flat steps out to `reach`. */
  light(
    data: Uint32Array,
    size: { w: number; h: number; x: number; y: number },
    { reach, dawn, danger }: { reach: number; dawn: number; danger: number },
  ) {
    const colors = lightColors(Math.round(dawn * 24) / 24, Math.round(danger * 6) / 6);
    const { far, shade, w } = this;
    // Where the colors for each distance start.
    const start = Uint16Array.from(
      { length: 256 },
      (_, d) =>
        (d === SKY || d >= reach ? 0 : d >= reach * 0.7 ? 1 : d >= reach * 0.42 ? 2 : 3) *
        TONES.length *
        SHADES,
    );
    for (let y = 0; y < size.h; y++) {
      let from = (y - size.y + this.oy) * w + this.ox - size.x;
      let to = y * size.w;
      for (const end = to + size.w; to < end; to++, from++)
        data[to] = colors[start[far[from]] + shade[from]];
    }
  }
}

/** Every color of the landscape, for each step of the firelight. */
function lightColors(dawn: number, danger: number) {
  const colors = new Uint32Array(STEPS * TONES.length * SHADES);
  for (let s = 0; s < STEPS; s++)
    TONES.forEach(({ night, lit = night, dawn: morning }, n) =>
      night.forEach((dark, i) => {
        let color = dark;
        if (danger) color = mix(color, 0xff100604, danger * 0.45);
        if (s) color = mix(color, lit[i], s / (STEPS - 1));
        if (dawn) color = mix(color, morning[i], dawn);
        colors[(s * TONES.length + n) * SHADES + i] = color;
      }),
    );
  return colors;
}
