import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import type { FinishResponse, Rarity } from '../../../shared/api';
import { ringIn } from '../art/bees';
import { riseAt, SETTLED } from '../art/ending';
import { SUN, TENT, WORDS_END, type Frame } from '../art/layout';
import {
  cameraAt,
  GUIDE_FOR,
  HANGS,
  JUMPS,
  LANDED,
  OPENING_FOR,
  signAt,
  SKIPS,
} from '../art/opening';
import { renderScene } from '../art/render';
import type { Finale, Opening } from '../art/view';
import type { Campfire } from '../game/campfire';
import { clock, isDue, spotChanges } from '../game/pace';
import { hasSurvived, nightText, RULES, withCommas } from '../text';
import { Reward } from './Reward';

/** Slow phones can't fill more art pixels than this every frame. */
const MOST_PIXELS = 120_000;
/** The panel's border is drawn outside its box. */
const BORDER = 8;
/** How far below the screen the fire is while the title shows, in art pixels. */
const BELOW = 47;
/** Room for the title and the bear on top of it, and from there to the words below. */
const TITLE_ROOM = 56;
const UNDER_TITLE = 9;
/** From Cubby's feet to the words of How to play, and from the end of those to the moon. */
const UNDER_FEET = 16;
const OVER_MOON = 24;
/** How far over the foot of the fire the food comes up, and the room it needs, in art pixels. */
const FOOD_UP = 60;
const FOOD_ROOM = 10;
/** How far up the flames a word goes in. */
const INTO_FIRE = 8;
const NIGHT_STEPS = 90;
/** From the foot of the score to the word under it, in art pixels, and that word's room above the
 * food, in CSS pixels. */
const UNDER_SCORE = 9;
const POINTS_ROOM = 22;
/** How far below the middle the score stands beside the panel, clear of the headline. */
const BELOW_MIDDLE = 17;
/** From the bottom of the panel to just over the last page's buttons, and just over its links. */
const BUTTONS = 164;
const LINKS = 56;
/** From the middle of the sun to the button, and to the score when that's what is over it. */
const SUN_OVER = 16;
const SUN_UNDER = 38;
/** From the foot of the tent to the button, and how far down it is when the panel is beside it. */
const TENT_OVER = 2;
const TENT_DOWN = 0.86;
/** He goes back to his nap this much quicker than he left it. */
const HURRY = 1.4;

interface Props {
  fire: RefObject<Campfire>;
  step(dt: number): void;
  /** The fire keeps clear of this. */
  panel: RefObject<HTMLElement | null>;
  /** Whether the title is showing, with the camera up over the lake. */
  opening: boolean;
  /** Whether How to play is open. */
  learning: boolean;
  /** Whether Cubby is on his way down from it. */
  landing: boolean;
  onLanded(): void;
  /** Which night it is, for the line at the top. */
  date?: string;
  /** Once it's here, the score comes up. */
  result: FinishResponse | null;
}
interface Space {
  width: number;
  height: number;
  /** The most height there has been at this width, so a tablet's keyboard doesn't zoom the scene. */
  tallest: number;
  /** The part of the screen the panel leaves free. */
  freeWidth: number;
  freeHeight: number;
  /** The panel is beside the fire instead of below it. */
  beside: boolean;
  /** The middle of the panel's top edge, where words leave the answer box, and how wide it is. */
  boxX: number;
  boxY: number;
  boxWidth: number;
  panelBottom: number;
  /** How tall the words of How to play are. */
  wordsHeight: number;
}

/** Eases the camera to where it should be, like when a keyboard opens. */
const follow = (y: number, target: number, dt: number) => y + (target - y) * Math.min(1, dt * 9);
const between = (low: number, value: number, high: number) => Math.max(low, Math.min(high, value));

/** The size of an art pixel in screen pixels. It has to be whole, or some come out fatter. */
function pixelSize({ width, tallest }: Space, dpr: number) {
  const smallest = Math.sqrt((width * tallest * dpr * dpr) / MOST_PIXELS);
  return Math.max(Math.round(2 * dpr), Math.round(smallest));
}

/** Where he hangs for How to play: a little above the middle, where people look first. */
function hangingIn(free: number, words: number) {
  const spare = free - HANGS - UNDER_FEET - words;
  const rest = Math.round(Math.max(4, spare * 0.36)) + HANGS;
  return { rest, words: rest + UNDER_FEET + words + OVER_MOON };
}

/** Where the points show, in art pixels from the foot of the fire. */
const pointsUp = (rarity: Rarity, above: number) =>
  rarity === 'legendary' ? ringIn(above).y : Math.max(-FOOD_UP, WORDS_END + FOOD_ROOM - above);

/** Where the score, the grass and the sky go on the last page, in art pixels. */
function placeScore(
  { beside, freeHeight, panelBottom }: Space,
  size: number,
  h: number,
  won: boolean,
) {
  const foot = beside
    ? Math.round(h / 2) + BELOW_MIDDLE
    : Math.floor((freeHeight - POINTS_ROOM) / size) - UNDER_SCORE;
  const button = (panelBottom - BUTTONS) / size;
  const sun = beside ? foot + SUN_UNDER : button - SUN_OVER;
  const tent = beside ? h * TENT_DOWN : button - TENT_OVER;
  return {
    foot,
    grass: beside ? h : Math.round((panelBottom - LINKS) / size),
    to: won ? Math.round(sun) - SUN.y : Math.round(tent) - TENT.y,
  };
}

export function Scene({
  fire,
  step,
  panel,
  opening,
  learning,
  landing,
  onLanded,
  date,
  result,
}: Props) {
  // Slow the first time, so it's done before he jumps instead of as he lands.
  const night = useMemo(() => date && nightText(date), [date]);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rules = useRef<HTMLOListElement>(null);
  const space = useRef<Space>(null);
  const aloft = useRef(opening);
  const reading = useRef(learning);
  const jumping = useRef(landing);
  const ended = useRef(result);
  useLayoutEffect(() => {
    aloft.current = opening;
    reading.current = learning;
    jumping.current = landing;
    ended.current = result;
  }, [opening, learning, landing, result]);
  const [shown, setShown] = useState({
    /** Where the words under the title go, while it's in sight. */
    tagline: null as number | null,
    /** Where How to play goes: its name on the scarf, and the words below him. */
    sign: null as { left: number; top: number } | null,
    rules: 0,
    /** Where the word under the score goes. */
    points: null as number | null,
    night: 0,
    /** The foot of the fire, and where the answer box is from there. */
    fire: { left: 0, top: 0, boxX: 0, boxY: 0, boxWidth: 0 },
    words: [] as Campfire['flying'],
    reward: null as (NonNullable<Campfire['reward']> & { top: number }) | null,
    said: '',
  });

  useEffect(() => {
    const measure = () => {
      const box = root.current!.getBoundingClientRect();
      const card = panel.current!.getBoundingClientRect();
      const beside = card.left + card.width / 2 > box.left + box.width * 0.6;
      const before = space.current;
      const most = before?.width === box.width ? before.tallest : 0;
      space.current = {
        width: box.width,
        height: box.height,
        tallest: Math.max(most, box.height),
        freeWidth: beside ? card.left - BORDER - box.left : box.width,
        freeHeight: beside ? box.height : card.top - BORDER - box.top,
        beside,
        boxX: card.left + card.width / 2 - box.left,
        boxY: card.top - box.top,
        boxWidth: card.width,
        panelBottom: card.bottom - box.top,
        wordsHeight: rules.current?.offsetHeight ?? 0,
      };
    };
    measure();
    const watcher = new ResizeObserver(measure);
    for (const element of [root.current, panel.current, rules.current])
      if (element) watcher.observe(element);
    return () => watcher.disconnect();
  }, [panel]);

  useEffect(() => {
    const context = canvas.current!.getContext('2d');
    // Here it reaches the crash screen. An error in the drawing below wouldn't.
    if (!context) throw new Error('This browser can’t draw the game.');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let image: ImageData | null = null;
    let data = new Uint32Array();
    let fireY: number | null = null;
    /** Where the camera came down from, when it set off, and where the title is in the sky. */
    let drop: { from: number; at: number | null; title: number } | null = null;
    let landed = false;
    /** When the camera set off for the score, and from where. */
    let flight: { at: number; from: number } | null = null;
    /** Seconds into How to play. */
    let guide = 0;
    let hang = { rest: 0, words: 0 };
    const isNew = spotChanges();
    let last = clock();
    /** The time for everything that only moves to look alive. */
    let alive = last;
    let drawn = -Infinity;
    let request = requestAnimationFrame(function draw(refreshed) {
      request = requestAnimationFrame(draw);
      if (!isDue(refreshed, drawn)) return;
      drawn = refreshed;
      const now = clock();
      const dt = Math.min(now - last, 0.1);
      last = now;
      step(dt);

      const room = space.current!;
      if (!room.width || !room.height) return;
      const dpr = window.devicePixelRatio || 1;
      const size = pixelSize(room, dpr) / dpr;
      const w = Math.ceil(room.width / size);
      const h = Math.ceil(room.height / size);
      const free = room.freeHeight / size;
      const target = room.beside ? h * 0.72 : Math.min(free * 0.74, free - 14);
      const widthChanged = image?.width !== w;
      if (!image || widthChanged || image.height !== h) {
        const element = canvas.current!;
        element.width = w;
        element.height = h;
        element.style.width = `${w * size}px`;
        element.style.height = `${h * size}px`;
        image = context.createImageData(w, h);
        data = new Uint32Array(image.data.buffer);
      }
      // Only the height eases: moving sideways means drawing the whole landscape again.
      let title: Opening | null = null;
      let finale: Finale | null = null;
      if (aloft.current) {
        // Kept from here on: the text box needs less room than the buttons, so it would all shift.
        hang = hangingIn(free, room.wordsHeight / size);
        fireY = h + BELOW;
        const foot = Math.round(Math.max(TITLE_ROOM, free * 0.42 + 20));
        drop = { from: fireY, at: null, title: foot - fireY };
        landed = false;
        const way = reading.current ? dt : -dt * HURRY;
        guide = calm.matches ? 0 : between(0, guide + way, GUIDE_FOR);
        if (calm.matches && reading.current) guide = GUIDE_FOR;
        title = { ...hang, y: drop.title, age: 0, up: fireY, down: target, guide };
      } else if (drop && (jumping.current || landed)) {
        if (drop.at === null) {
          // Until he jumps, How to play and Start look the same.
          const jumped = guide >= JUMPS;
          drop.at = now - (jumped ? SKIPS : guide);
          if (!jumped) guide = 0;
        }
        if (guide) guide = Math.min(GUIDE_FOR, guide + dt);
        const age = calm.matches ? OPENING_FOR : now - drop.at;
        if (age < OPENING_FOR)
          title = { ...hang, y: drop.title, age, up: drop.from, down: target, guide };
        else drop = null;
        if (title && age < LANDED) fireY = cameraAt(title);
        else if (landed) fireY = follow(fireY!, target, dt);
        else {
          fireY = target;
          landed = true;
          onLanded();
        }
      } else if (ended.current) {
        flight ??= { at: now, from: Math.round(fireY ?? target) };
        const age = now - flight.at;
        const won = hasSurvived(ended.current);
        finale = {
          ...placeScore(room, size, h, won),
          won,
          score: withCommas(ended.current.score.total),
          age: calm.matches ? SETTLED : age + (fire.current.isOld ? SETTLED : 0),
          from: flight.from,
        };
        fireY = riseAt(finale);
      } else if (fireY === null || widthChanged || Math.abs(target - fireY) < 0.5) fireY = target;
      else fireY = follow(fireY, target, dt);
      const frame: Frame = {
        w,
        h,
        x: Math.round(room.freeWidth / size / 2),
        y: Math.round(fireY),
      };
      // The fire has to burn while you play. On the other pages nothing needs to move.
      if (!calm.matches || !(aloft.current || ended.current)) alive += dt;
      const view = { ...fire.current.view(now), t: alive, calm: calm.matches };
      renderScene(data, frame, view, title, finale);
      context.putImageData(image, 0, 0);

      const under = title && !title.age && !title.guide ? frame.y + title.y + UNDER_TITLE : null;
      const sign = title && reading.current ? signAt(now, title) : null;
      const { reward, flying, said } = fire.current;
      const [left, top] = [frame.x * size, (frame.y - INTO_FIRE) * size];
      const next = {
        fire: { left, top, boxX: room.boxX - left, boxY: room.boxY - top, boxWidth: room.boxWidth },
        words: flying,
        reward: reward && {
          ...reward,
          top: (frame.y + pointsUp(reward.rarity, frame.y)) * size,
        },
        said,
        sign: sign && { left: (frame.x + sign.x) * size, top: sign.y * size },
        rules: (hang.rest + UNDER_FEET) * size,
        points: finale && (finale.foot + UNDER_SCORE) * size,
        tagline: under !== null && under + 8 < free ? under * size : null,
        // In whole steps, so it grows by a pixel at a time like everything else.
        night: Math.round(view.night * NIGHT_STEPS) / NIGHT_STEPS,
      };
      // Most frames only change the canvas, and React can sit those out.
      if (isNew(next)) setShown(next);
    });
    return () => cancelAnimationFrame(request);
  }, [fire, step, onLanded]);

  return (
    <div className="scene" ref={root}>
      <canvas
        ref={canvas}
        role="img"
        aria-label="A bear in a red scarf, by a campfire next to a lake"
      />
      {shown.words.map(({ id, name, rarity }) => (
        <span
          key={id}
          className={`word ${rarity}`}
          style={
            {
              left: shown.fire.left,
              top: shown.fire.top,
              maxWidth: shown.fire.boxWidth,
              '--box-x': `${shown.fire.boxX}px`,
              '--box-y': `${shown.fire.boxY}px`,
            } as CSSProperties
          }
          aria-hidden="true"
        >
          {name}
        </span>
      ))}
      {shown.reward && (
        <Reward
          key={shown.reward.id}
          rarity={shown.reward.rarity}
          leaving={shown.reward.leaving}
          left={shown.fire.left}
          top={shown.reward.top}
        />
      )}
      <p className="unseen" role="status">
        {shown.said}
      </p>
      {!opening && !landing && (
        <div className="night">
          <span>Cubby</span>
          {night && <span>{night}</span>}
          <div
            className="line"
            role="progressbar"
            aria-label="Night passed"
            aria-valuenow={Math.round(shown.night * 100)}
          >
            <i style={{ width: `${shown.night * 100}%` }} />
          </div>
        </div>
      )}
      {shown.tagline !== null && (
        <p className="tagline" style={{ top: shown.tagline }}>
          The daily fire
        </p>
      )}
      {shown.points !== null && (
        <p className="tagline points" style={{ top: shown.points }} aria-hidden="true">
          points
        </p>
      )}
      {shown.sign && (
        <h2
          className="sign"
          style={{ transform: `translate(${shown.sign.left}px, ${shown.sign.top}px)` }}
        >
          <span>How to play</span>
        </h2>
      )}
      {(opening || landing) && (
        <ol
          className={`rules ${opening && learning ? 'open' : ''}`}
          ref={rules}
          style={{ top: shown.rules }}
        >
          {RULES.map(([what, why]) => (
            <li key={what}>
              <b>{what}</b> <span>{why}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
