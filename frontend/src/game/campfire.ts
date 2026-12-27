import type { Rarity } from '../../../shared/api';
import { burnTime, fireAt, SECONDS_ADDED, START_SECONDS, type Log } from '../../../shared/rules';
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
  private size = 0.6;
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
    this.logs.push({ at: this.elapsed(now), rarity });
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

    const { fuel } = fireAt(this.logs, this.elapsed(now));
    const target = this.over
      ? 0
      : this.started
        ? 0.1 + 0.8 * Math.min(1, fuel / START_SECONDS)
        : 0.6;
    this.size += (target - this.size) * Math.min(1, dt * 3);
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

  view(now: number): Omit<SceneView, 'time' | 'campsOut'> {
    return {
      t: now,
      fire: Math.min(1, this.size + this.flare * 0.28),
      asleep: this.over && this.size < 0.08,
      toast: Math.min(2, Math.floor(this.elapsed(now) / 20)),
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
