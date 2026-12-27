import type { Rarity } from '../../../shared/api';
import {
  burnTime,
  fireAt,
  NIGHT_SECONDS,
  SECONDS_ADDED,
  START_SECONDS,
  type Log,
} from '../../../shared/rules';
import { FIRE } from '../art/palette';
import { ramp, type Color } from '../art/draw';
import type { SceneView } from '../art/view';

interface FallingLog {
  id: number;
  name: string;
  rarity: Rarity;
  x: number;
  y: number;
  speed: number;
  angle: number;
  spin: number;
}
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  full: number;
  colors: Color[];
  gravity: number;
}
/** Words drawn over the scene, positioned in art pixels from the foot of the fire. */
export interface Label {
  id: number;
  kind: 'answer' | 'bonus';
  text: string;
  rarity: Rarity;
  x: number;
  y: number;
}

const SPARKS: Record<Rarity, { count: number; colors: Color[] }> = {
  common: { count: 8, colors: FIRE },
  uncommon: { count: 11, colors: FIRE },
  rare: { count: 16, colors: ramp('#ffffff', '#fff3a6', '#ffd04a', '#c48412') },
  epic: { count: 22, colors: ramp('#ffffff', '#ecc8ff', '#b98af0', '#6b2cc0') },
  legendary: { count: 30, colors: ramp('#ffffff', '#c8f6ff', '#62d8f2', '#1f6f9c') },
};
/** How far a landing log shakes the picture, in art pixels. */
const JOLT: Record<Rarity, number> = { common: 1, uncommon: 1, rare: 2, epic: 3, legendary: 4 };
const FLARE_FOR = 0.6;
/** With this much fuel left, in seconds, it starts to get dark and eyes appear. */
const DANGER_BELOW = 20;
/** When the sky starts to lighten, in seconds. */
const DAWN_FROM = 90;
const spread = (size: number) => (Math.random() - 0.5) * size;

/** The moving parts of one run. Knows nothing about React or the network. */
export class Campfire {
  logs: Log[] = [];
  falling: FallingLog[] = [];
  bonuses: { id: number; rarity: Rarity; age: number }[] = [];
  /** How far the picture is knocked sideways right now, in art pixels. */
  shake = 0;
  over = false;
  private startedAt: number | null = null;
  private endedAt: number | null = null;
  private sparks: Spark[] = [];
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
    return this.startedAt === null ? 0 : (this.endedAt ?? now) - this.startedAt;
  }
  get survived() {
    return burnTime(this.logs) >= NIGHT_SECONDS;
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
    this.endedAt ??= Math.min(now, this.startedAt! + burnTime(this.logs));
    this.over = true;
  }

  /** The seconds count straight away. The log falling is just for show. */
  addLog(name: string, rarity: Rarity, now: number) {
    // The backend took this answer, so it landed in time even if the reply was slow.
    const at = Math.min(this.elapsed(now), burnTime(this.logs) - 0.001);
    this.logs.push({ at, rarity });
    this.falling.push({
      id: this.nextId++,
      name,
      rarity,
      x: spread(10),
      y: -170,
      speed: 90,
      angle: Math.random() * 3,
      spin: Math.random() < 0.5 ? -4 : 4,
    });
  }

  step(dt: number, now: number) {
    this.falling = this.falling.filter((log) => {
      log.speed += 260 * dt;
      log.y += log.speed * dt;
      log.angle += log.spin * dt;
      if (SECONDS_ADDED[log.rarity] >= SECONDS_ADDED.rare)
        this.spark(log.x + spread(10), log.y - 4, spread(12), 8, 0.5, SPARKS[log.rarity].colors);
      if (log.y < -8) return true;
      this.land(log);
      return false;
    });
    for (const bonus of this.bonuses) bonus.age += dt;
    this.bonuses = this.bonuses.filter((bonus) => bonus.age < 1.1);

    const fuel = this.fuel(now);
    const lost = this.over && !this.survived;
    let size = 1; // Roaring on the home page
    if (lost) size = 0;
    else if (this.over) size = 0.55;
    else if (this.started) size = 0.02 + 0.93 * Math.min(1, fuel / START_SECONDS);
    let danger = this.started ? Math.max(0, 1 - fuel / DANGER_BELOW) : 0;
    if (this.over) danger = lost ? 1 : 0;
    // The sun itself waits until the night is won.
    const late = Math.max(0, this.elapsed(now) - DAWN_FROM) / (NIGHT_SECONDS - DAWN_FROM);
    const dawn = this.over && this.survived ? 1 : 0.7 * late ** 1.5;
    this.size += (size - this.size) * Math.min(1, dt * 3);
    this.danger += (danger - this.danger) * Math.min(1, dt * 3);
    this.dawn += (dawn - this.dawn) * Math.min(1, dt * 1.5);
    if (dawn - this.dawn < 0.002) this.dawn = dawn;
    if (this.flare && (this.flare.left -= dt / FLARE_FOR) <= 0) this.flare = null;
    this.shake = this.flare
      ? Math.round(
          JOLT[this.flare.rarity] * Math.max(0, this.flare.left * 2 - 1) * Math.sin(now * 70),
        )
      : 0;
    this.sparks = this.sparks.filter((spark) => {
      spark.life -= dt;
      spark.vy += spark.gravity * dt;
      spark.vx -= spark.vx * 1.6 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      // Sparks that fall back down bounce once or twice on the ground.
      if (spark.y > 6 && spark.vy > 0) spark.vy *= -0.45;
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
      falling: this.falling,
      sparks: this.sparks.map(({ x, y, life, full, colors }) => ({
        x,
        y,
        left: life / full,
        colors,
      })),
    };
  }

  labels(): Label[] {
    return [
      ...this.falling.map((log): Label => ({
        id: log.id,
        kind: 'answer',
        text: log.name,
        rarity: log.rarity,
        x: log.x,
        y: log.y - 14,
      })),
      ...this.bonuses.map((bonus): Label => ({
        id: bonus.id,
        kind: 'bonus',
        text: `+${SECONDS_ADDED[bonus.rarity]}s`,
        rarity: bonus.rarity,
        x: 30,
        y: -44 - bonus.age * 22,
      })),
    ];
  }

  private land(log: FallingLog) {
    this.bonuses.push({ id: log.id, rarity: log.rarity, age: 0 });
    this.flare = { rarity: log.rarity, left: 1 };
    const { count, colors } = SPARKS[log.rarity];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + spread(2.2);
      const speed = 60 + Math.random() * 130;
      this.spark(
        spread(16),
        -10,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        0.4 + Math.random() * 0.8,
        colors,
        210,
      );
    }
  }
  private spark(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    colors: Color[],
    gravity = 0,
  ) {
    this.sparks.push({ x, y, vx, vy, life, full: life, colors, gravity });
  }
}
