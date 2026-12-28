import type { Rarity } from '../../../shared/api';
import {
  answerPoints,
  burnTime,
  fireAt,
  NIGHT_SECONDS,
  POINTS,
  SECONDS_ADDED,
  START_SECONDS,
  type Log,
} from '../../../shared/rules';
import type { SceneView } from '../art/view';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  full: number;
}
/** Words drawn over the scene. Answers go at the top, and the seconds at (x, y) from the fire. */
export interface Label {
  id: number;
  kind: 'answer' | 'bonus';
  text: string;
  rarity: Rarity;
  x: number;
  y: number;
  /** It's fading out. */
  leaving?: boolean;
}

/** How many sparks an answer throws up. */
const SPARKS: Record<Rarity, number> = {
  common: 8,
  uncommon: 11,
  rare: 16,
  legendary: 30,
};
/** How far an answer shakes the picture, in art pixels. */
const JOLT: Record<Rarity, number> = { common: 2, uncommon: 2, rare: 3, legendary: 4 };
/** Higher than any screen, so an answer stops at the top. */
const TOP = -1000;
const FLARE_FOR = 0.6;
/** How long an answer stays on screen, in seconds. */
const POPUP_FOR = 2.5;
/** How long it then takes to fade out. The same as `fade` in style.css. */
const FADE_FOR = 0.25;
/** How long the seconds it added float up beside it. */
const BONUS_FOR = 1.1;
/** With this much fuel left, in seconds, it starts to get dark and eyes appear. */
const DANGER_BELOW = 20;
/** When the sky starts to lighten, in seconds. */
const DAWN_FROM = 54;
/** Once the fire will last until sunrise, the rest of the night goes by in this many seconds. */
const SKIP_FOR = 2.5;
/** Long enough for an ending to have played out, in seconds. */
const LONG_AGO = 20;
/** With this much fuel, in seconds, the fire is as big as it gets. */
const FULL = 30;
/** How big the fire is drawn with this much fuel, in seconds. */
const sizeFor = (fuel: number) => 0.02 + 0.93 * Math.min(1, fuel / FULL);
const spread = (size: number) => (Math.random() - 0.5) * size;

/** The moving parts of one run. Knows nothing about React or the network. */
export class Campfire {
  logs: Log[] = [];
  /** The last answer. The next one takes its place. */
  popup: { id: number; name: string; rarity: Rarity; age: number } | null = null;
  /** How far the picture is knocked sideways right now, in art pixels. */
  shake = 0;
  over = false;
  private startedAt: number | null = null;
  private endedAt: number | null = null;
  /** How a night that was played earlier ended. */
  private endedWell: boolean | null = null;
  private sparks: Spark[] = [];
  /** How much of the night has been skipped, and how fast it's being skipped. */
  private skipped = 0;
  private skipping = 0;
  private size = 1;
  private danger = 0;
  private dawn = 0;
  private flare: { rarity: Rarity; left: number } | null = null;
  private nextId = 1;

  get started() {
    return this.startedAt !== null;
  }
  start(now: number) {
    this.startedAt ??= now;
  }
  elapsed(now: number) {
    if (this.startedAt === null) return 0;
    return (this.endedAt ?? now) - this.startedAt + this.skipped;
  }
  /** Known as soon as the fire has enough fuel to last until sunrise. */
  get survived() {
    return this.endedWell ?? burnTime(this.logs) >= NIGHT_SECONDS;
  }
  /** The bonuses are added on the last page, once the backend has worked them out. */
  get points() {
    return answerPoints(this.logs);
  }
  /** Seconds left until the fire goes out. */
  fuel(now: number) {
    return this.started ? fireAt(this.logs, this.elapsed(now)).fuel : START_SECONDS;
  }
  untilSunrise(now: number) {
    return Math.max(0, NIGHT_SECONDS - this.elapsed(now));
  }
  /** The fire went out, or the sun came up. */
  isDone(now: number) {
    return this.started && this.elapsed(now) >= burnTime(this.logs);
  }
  end(now: number) {
    this.endedAt ??= Math.min(now, this.startedAt! + burnTime(this.logs) - this.skipped);
    this.over = true;
  }

  /** For someone who comes back later the same day. Everything has settled down by now. */
  showEnding(seconds: number, now: number) {
    this.endedAt = now - LONG_AGO;
    this.startedAt = this.endedAt - seconds;
    this.over = true;
    this.endedWell = seconds >= NIGHT_SECONDS;
    this.size = this.endedWell ? 0.55 : 0;
    this.danger = this.endedWell ? 0 : 1;
    this.dawn = this.endedWell ? 1 : 0;
  }

  /** Everything happens at once: the seconds, the popup, the shake and the bigger fire. */
  addLog(name: string, rarity: Rarity, now: number) {
    // The backend took this answer, so it landed in time even if the reply was slow.
    const at = Math.min(this.elapsed(now), burnTime(this.logs) - 0.001);
    this.logs.push({ at, rarity });
    if (this.survived) this.skipping = Math.max(0, this.untilSunrise(now) / SKIP_FOR - 1);
    this.popup = { id: this.nextId++, name, rarity, age: 0 };
    this.flare = { rarity, left: 1 };
    // It jumps to its new size. Only burning down is slow.
    this.size = Math.max(this.size, sizeFor(this.fuel(now)));
    this.shake = JOLT[rarity];
    for (let i = 0; i < SPARKS[rarity]; i++) {
      const angle = -Math.PI / 2 + spread(2.2);
      const speed = 60 + Math.random() * 130;
      const life = 0.4 + Math.random() * 0.8;
      this.sparks.push({
        x: spread(16),
        y: -10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        full: life,
      });
    }
  }

  step(dt: number, now: number) {
    if (this.popup && (this.popup.age += dt) >= POPUP_FOR + FADE_FOR) this.popup = null;

    if (!this.over) this.skipped += Math.min(dt * this.skipping, this.untilSunrise(now));

    const fuel = this.fuel(now);
    const lost = this.over && !this.survived;
    let size = 1; // Roaring on the home page
    if (lost) size = 0;
    else if (this.survived) size = 0.55;
    else if (this.started) size = sizeFor(fuel);
    let danger = this.started ? Math.max(0, 1 - fuel / DANGER_BELOW) : 0;
    if (lost) danger = 1;
    else if (this.survived) danger = 0;
    // The sun itself waits until the night is won.
    const late = Math.max(0, this.elapsed(now) - DAWN_FROM) / (NIGHT_SECONDS - DAWN_FROM);
    const dawn = this.over && this.survived ? 1 : 0.7 * late ** 1.5;
    this.size += (size - this.size) * Math.min(1, dt * 3);
    // The dark is thrown back much faster than it creeps in.
    this.danger += (danger - this.danger) * Math.min(1, dt * (danger < this.danger ? 9 : 3));
    this.dawn += (dawn - this.dawn) * Math.min(1, dt * 1.5);
    if (dawn - this.dawn < 0.002) this.dawn = dawn;
    if (this.flare && (this.flare.left -= dt / FLARE_FOR) <= 0) this.flare = null;
    // From side to side every frame, less and less.
    const jolt = this.flare ? JOLT[this.flare.rarity] * (this.flare.left * 2 - 1) : 0;
    this.shake = jolt > 0 ? Math.ceil(jolt) * (this.shake > 0 ? -1 : 1) : 0;
    this.sparks = this.sparks.filter((spark) => {
      spark.life -= dt;
      // They slow down and burn out in the air, so nothing falls back on the fire.
      spark.vx -= spark.vx * 1.6 * dt;
      spark.vy -= spark.vy * 1.6 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      return spark.life > 0;
    });
  }

  view(now: number): SceneView {
    return {
      t: now,
      fire: this.size,
      flare: this.flare,
      night: Math.min(1, this.elapsed(now) / NIGHT_SECONDS),
      dawn: this.dawn,
      danger: this.danger < 0.01 ? 0 : this.danger,
      ending:
        this.endedAt === null
          ? null
          : { kind: this.survived ? 'sunrise' : 'caught', age: now - this.endedAt },
      toast: Math.min(2, Math.floor(this.elapsed(now) / 50)),
      sparks: this.sparks.map(({ x, y, life, full }) => ({
        x,
        y,
        left: life / full,
      })),
    };
  }

  labels(): Label[] {
    if (!this.popup) return [];
    const { id, name, rarity, age } = this.popup;
    const leaving = age >= POPUP_FOR;
    const scored = `${name} +${POINTS[rarity]}`;
    const answer: Label = { id, kind: 'answer', text: scored, rarity, x: 0, y: TOP, leaving };
    if (age >= BONUS_FOR) return [answer];
    const text = `+${SECONDS_ADDED[rarity]}s`;
    return [answer, { id, kind: 'bonus', text, rarity, x: 30, y: -44 - age * 22 }];
  }
}
