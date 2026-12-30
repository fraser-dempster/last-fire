import type { FinishResponse } from '../../../shared/api';
import { riseAt, SETTLED } from '../art/ending';
import { cameraAt, GUIDE_FOR, JUMPS, LANDED, OPENING_FOR, SKIPS } from '../art/opening';
import type { Finale, Opening } from '../art/view';
import { hasSurvived, withCommas } from '../text';
import { hangingIn, placeScore, type Fit, type Space } from './place';

/** How far below the screen the fire is while the title shows, in art pixels. */
const BELOW = 47;
/** Room for the title and the bear on top of it. */
const TITLE_ROOM = 56;
/** He goes back to his nap this much quicker than he left it. */
const HURRY = 1.4;

/** Eases the camera to where it should be, like when a keyboard opens. */
const follow = (y: number, target: number, dt: number) => y + (target - y) * Math.min(1, dt * 9);
const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));

/** What the camera goes by. */
export interface Shot {
  now: number;
  dt: number;
  room: Space;
  fit: Fit;
  /** The player asked for less motion, so it cuts instead of flying. */
  calm: boolean;
  /** The title is showing. */
  aloft: boolean;
  /** How to play is open. */
  reading: boolean;
  /** Cubby is on his way down. */
  jumping: boolean;
  result: FinishResponse | null;
  /** The night was played earlier, so the score is already up. */
  isOld: boolean;
}

/** Where the camera is: over the lake for the title, down by the fire, then up to the score. */
export class SceneCamera {
  /** Where Cubby hangs for How to play, and where its words end. */
  hang = { rest: 0, words: 0 };
  /** The foot of the fire on the screen, in art pixels. */
  private fireY: number | null = null;
  private width = 0;
  /** Where the camera came down from, when it set off, and where the title is in the sky. */
  private drop: { from: number; at: number | null; title: number } | null = null;
  private landed = false;
  /** When the camera set off for the score, and from where. */
  private flight: { at: number; from: number } | null = null;
  /** Seconds into How to play. */
  private guide = 0;

  /** `justLanded` is true once, when Cubby is down by the fire. */
  step(shot: Shot) {
    const { aloft, jumping, result } = shot;
    const wasLanded = this.landed;
    let title: Opening | null = null;
    let finale: Finale | null = null;
    if (aloft) title = this.stayUp(shot);
    else if (this.drop && (jumping || this.landed)) title = this.comeDown(shot, this.drop);
    else if (result) finale = this.goUpToScore(shot, result);
    else this.settle(shot);
    this.width = shot.fit.w;
    return { y: this.fireY!, title, finale, justLanded: this.landed && !wasLanded };
  }

  private stayUp({ dt, room, fit, calm, reading }: Shot): Opening {
    // Kept from here on: the text box needs less room than the buttons, so it would all shift.
    this.hang = hangingIn(fit.free, room.wordsHeight / fit.size);
    const up = fit.h + BELOW;
    const foot = Math.round(Math.max(TITLE_ROOM, fit.free * 0.42 + 20));
    this.fireY = up;
    this.drop = { from: up, at: null, title: foot - up };
    this.landed = false;
    const way = reading ? dt : -dt * HURRY;
    if (calm) this.guide = reading ? GUIDE_FOR : 0;
    else this.guide = between(0, this.guide + way, GUIDE_FOR);
    return { ...this.hang, y: foot - up, age: 0, up, down: fit.target, guide: this.guide };
  }

  private comeDown({ now, dt, fit, calm }: Shot, drop: NonNullable<SceneCamera['drop']>) {
    if (drop.at === null) {
      // Until he jumps, How to play and Start look the same.
      const jumped = this.guide >= JUMPS;
      drop.at = now - (jumped ? SKIPS : this.guide);
      if (!jumped) this.guide = 0;
    }
    if (this.guide) this.guide = Math.min(GUIDE_FOR, this.guide + dt);
    const age = calm ? OPENING_FOR : now - drop.at;
    let title: Opening | null = null;
    if (age < OPENING_FOR)
      title = {
        ...this.hang,
        y: drop.title,
        age,
        up: drop.from,
        down: fit.target,
        guide: this.guide,
      };
    else this.drop = null;
    if (title && age < LANDED) this.fireY = cameraAt(title);
    else if (this.landed) this.fireY = follow(this.fireY!, fit.target, dt);
    else {
      this.fireY = fit.target;
      this.landed = true;
    }
    return title;
  }

  private goUpToScore({ now, room, fit, calm, isOld }: Shot, result: FinishResponse): Finale {
    this.flight ??= { at: now, from: Math.round(this.fireY ?? fit.target) };
    const age = now - this.flight.at;
    const won = hasSurvived(result);
    const finale = {
      ...placeScore(room, fit, won),
      won,
      score: withCommas(result.score.total),
      age: calm ? SETTLED : age + (isOld ? SETTLED : 0),
      from: this.flight.from,
    };
    this.fireY = riseAt(finale);
    return finale;
  }

  private settle({ dt, fit }: Shot) {
    const { target } = fit;
    // Only the height eases: moving sideways means drawing the whole landscape again.
    const moves =
      this.fireY !== null && this.width === fit.w && Math.abs(target - this.fireY) >= 0.5;
    this.fireY = moves ? follow(this.fireY!, target, dt) : target;
  }
}
