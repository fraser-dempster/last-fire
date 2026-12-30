import type { Rarity } from '../../../shared/api';
import { ringIn } from '../art/bees';
import { SUN, TENT, WORDS_END } from '../art/layout';
import { HANGS } from '../art/opening';

/** Slow phones can't fill more art pixels than this every frame. */
const MOST_PIXELS = 120_000;
/** The panel's border is drawn outside its box. */
const BORDER = 8;
/** From Cubby's feet to the words of How to play, and from the end of those to the moon. */
export const UNDER_FEET = 16;
const OVER_MOON = 24;
/** How far over the foot of the fire the food comes up, and the room it needs, in art pixels. */
const FOOD_UP = 60;
const FOOD_ROOM = 10;
/** From the foot of the score to the word under it, in art pixels, and that word's room above the
 * food, in CSS pixels. */
export const UNDER_SCORE = 9;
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

/** How much room there is, in CSS pixels. */
export interface Space {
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

/** Finds out how much room there is, given what was there before. */
export function measureSpace(box: DOMRect, card: DOMRect, words: number, before: Space | null) {
  const beside = card.left + card.width / 2 > box.left + box.width * 0.6;
  const most = before?.width === box.width ? before.tallest : 0;
  return {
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
    wordsHeight: words,
  };
}

/** The size of an art pixel in screen pixels. It has to be whole, or some come out fatter. */
function pixelSize({ width, tallest }: Space, dpr: number) {
  const smallest = Math.sqrt((width * tallest * dpr * dpr) / MOST_PIXELS);
  return Math.max(Math.round(2 * dpr), Math.round(smallest));
}

/** The picture for a screen, in art pixels. */
export interface Fit {
  /** One art pixel, in CSS pixels. */
  size: number;
  w: number;
  h: number;
  /** The height the panel leaves free. */
  free: number;
  /** Where the foot of the fire belongs while playing. */
  target: number;
}

export function fitScene(room: Space, dpr: number): Fit {
  const size = pixelSize(room, dpr) / dpr;
  const h = Math.ceil(room.height / size);
  const free = room.freeHeight / size;
  const target = room.beside ? h * 0.72 : Math.min(free * 0.74, free - 14);
  return { size, w: Math.ceil(room.width / size), h, free, target };
}

/** Where he hangs for How to play: a little above the middle, where people look first. */
export function hangingIn(free: number, words: number) {
  const spare = free - HANGS - UNDER_FEET - words;
  const rest = Math.round(Math.max(4, spare * 0.36)) + HANGS;
  return { rest, words: rest + UNDER_FEET + words + OVER_MOON };
}

/** Where the points show, in art pixels from the foot of the fire. */
export const pointsUp = (rarity: Rarity, above: number) =>
  rarity === 'legendary' ? ringIn(above).y : Math.max(-FOOD_UP, WORDS_END + FOOD_ROOM - above);

/** Where the score, the grass and the sky go on the last page, in art pixels. */
export function placeScore(
  { beside, freeHeight, panelBottom }: Space,
  { size, h }: Fit,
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
