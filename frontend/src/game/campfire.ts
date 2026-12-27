import type { Rarity } from '../../../shared/api';
import {
  burnTime,
  fireAt,
  NIGHT_SECONDS,
  SECONDS_ADDED,
  START_SECONDS,
  type Log,
} from '../../../shared/rules';
import { FX, FY } from '../art/layout';
import type { SceneView } from '../art/render';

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
  color: string;
  gravity: number;
}
/** Words drawn over the scene, positioned in art pixels. */
export interface Label {
  id: number;
  kind: 'answer' | 'bonus';
  text: string;
  rarity: Rarity;
  x: number;
  y: number;
}

const SPARKS: Record<Rarity, { count: number; colors: string[] }> = {
  common: { count: 18, colors: ['#ff8a2b', '#ffb13d'] },
  uncommon: { count: 24, colors: ['#ff8a2b', '#ffd257'] },
  rare: { count: 36, colors: ['#ffe07a', '#ffffff'] },
  epic: { count: 50, colors: ['#c08cf0', '#ffffff'] },
  legendary: { count: 70, colors: ['#8cecff', '#ffffff'] },
};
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
  bump = 0;
  over = false;
  private startedAt: number | null = null;
  private endedAt: number | null = null;
  private sparks: Spark[] = [];
  private size = 1;
  private danger = 0;
  private dawn = 0;
  private flare = 0;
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
      x: FX + spread(10),
      y: -8,
      speed: 60,
      angle: Math.random() * 3,
      spin: Math.random() < 0.5 ? -4 : 4,
    });
  }

  step(dt: number, now: number) {
    this.falling = this.falling.filter((log) => {
      log.speed += 190 * dt;
      log.y += log.speed * dt;
      log.angle += log.spin * dt;
      if (SECONDS_ADDED[log.rarity] >= SECONDS_ADDED.rare)
        this.spark(log.x + spread(10), log.y - 4, 0, 8, 0.5, SPARKS[log.rarity].colors[0]);
      if (log.y < FY - 2) return true;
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
    else if (this.started) size = 0.1 + 0.85 * Math.min(1, fuel / START_SECONDS);
    let danger = this.started ? Math.max(0, 1 - fuel / DANGER_BELOW) : 0;
    if (this.over) danger = lost ? 1 : 0;
    // The sun itself waits until the night is won.
    const late = Math.max(0, this.elapsed(now) - DAWN_FROM) / (NIGHT_SECONDS - DAWN_FROM);
    const dawn = this.over && this.survived ? 1 : 0.7 * late ** 1.5;
    this.size += (size - this.size) * Math.min(1, dt * 3);
    this.danger += (danger - this.danger) * Math.min(1, dt * 3);
    this.dawn += (dawn - this.dawn) * Math.min(1, dt * 1.5);
    if (dawn - this.dawn < 0.002) this.dawn = dawn;
    this.flare = Math.max(0, this.flare - dt * 1.6);
    this.bump = Math.max(0, this.bump - dt);

    if (this.size > 0.05 && Math.random() < this.size * 0.55)
      this.spark(
        FX + spread(18),
        FY - 10 - this.size * 20,
        spread(10),
        -18 - Math.random() * 22,
        0.8 + Math.random() * 1.4,
        Math.random() < 0.5 ? '#ff8a2b' : '#ffd257',
      );
    if (this.size < 0.2 && Math.random() < 0.18)
      this.spark(FX + spread(8), FY - 6, spread(4), -10, 2.4, '#7d8399');
    this.sparks = this.sparks.filter((spark) => {
      spark.life -= dt;
      spark.vy += spark.gravity * dt;
      spark.x += (spark.vx + Math.sin(now * 5 + spark.y * 0.2) * 4) * dt;
      spark.y += spark.vy * dt;
      return spark.life > 0 && !(spark.gravity && spark.y > FY + 8);
    });
  }

  view(now: number): SceneView {
    return {
      t: now,
      fire: Math.min(1, this.size + this.flare * 0.28),
      night: Math.min(1, this.elapsed(now) / NIGHT_SECONDS),
      dawn: this.dawn,
      danger: this.danger < 0.01 ? 0 : this.danger,
      ending:
        this.endedAt === null
          ? null
          : { kind: this.survived ? 'sunrise' : 'caught', age: now - this.endedAt },
      toast: Math.min(2, Math.floor(this.elapsed(now) / 50)),
      falling: this.falling,
      // Sparks blink before they go out.
      sparks: this.sparks.filter((s) => s.life / s.full > 0.25 || Math.floor(now * 12) % 2),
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
        y: Math.max(36, log.y - 13),
      })),
      ...this.bonuses.map((bonus): Label => ({
        id: bonus.id,
        kind: 'bonus',
        text: `+${SECONDS_ADDED[bonus.rarity]}s`,
        rarity: bonus.rarity,
        x: FX + 34,
        y: FY - 32 - bonus.age * 20,
      })),
    ];
  }

  private land(log: FallingLog) {
    this.bonuses.push({ id: log.id, rarity: log.rarity, age: 0 });
    this.flare = 1;
    this.bump = 0.12;
    const { count, colors } = SPARKS[log.rarity];
    for (let i = 0; i < count; i++)
      this.spark(
        FX + spread(20),
        FY - 4,
        spread(70),
        -30 - Math.random() * 70,
        0.5 + Math.random() * 0.8,
        colors[i % 2],
        70,
      );
  }
  private spark(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    color: string,
    gravity = 0,
  ) {
    this.sparks.push({ x, y, vx, vy, life, full: life, color, gravity });
  }
}
