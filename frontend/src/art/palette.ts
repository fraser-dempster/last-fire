export const TIMES = ['Dawn', 'Midday', 'Dusk', 'Night'] as const;
export type TimeOfDay = (typeof TIMES)[number];
export interface Palette {
  sky: string[];
  far: string;
  far2: string;
  mid: string;
  near: string;
  g: string[];
  dirt: string[];
  tree: string[];
  /** strength of the firelight */ glow: number;
  /** 0 day, 0.5 dusk, 1 night */ night: number;
}
/** Change a time of day here and every piece picks it up. */
export const T: Record<TimeOfDay, Palette> = {
  Dawn: {
    sky: ['#6d6aa8', '#9a7fb8', '#c994b6', '#eeb0a8', '#fbcfa4', '#fde3b4'],
    far: '#a98bb5',
    far2: '#bd9cbd',
    mid: '#7690a0',
    near: '#4f8a62',
    g: ['#86b04f', '#76a047', '#9fc45c'],
    dirt: ['#d3a266', '#bd8a52'],
    tree: ['#2c5a4a', '#3f7a55', '#6aa35f'],
    glow: 0.07,
    night: 0,
  },
  Midday: {
    sky: ['#4aa3df', '#63b4e6', '#7fc5ec', '#9fd6f1', '#bfe5f5', '#d9f1f7'],
    far: '#8fc0cf',
    far2: '#a9d2dc',
    mid: '#5fae90',
    near: '#3f9a56',
    g: ['#6cbb3c', '#5cab35', '#8ad04a'],
    dirt: ['#dcab68', '#c69254'],
    tree: ['#1f6340', '#2f8a47', '#62b54a'],
    glow: 0.04,
    night: 0,
  },
  Dusk: {
    sky: ['#33285c', '#59346f', '#8d4378', '#c85a6e', '#ee7f5c', '#fbb35e'],
    far: '#7c3f70',
    far2: '#94497a',
    mid: '#6a3f6a',
    near: '#4b3a55',
    g: ['#67743f', '#57653c', '#879049'],
    dirt: ['#b0734a', '#96603f'],
    tree: ['#33304c', '#4a4f55', '#7d7450'],
    glow: 0.09,
    night: 0.5,
  },
  Night: {
    sky: ['#0c1030', '#10173a', '#162047', '#1d2b56', '#263865', '#304874'],
    far: '#26365f',
    far2: '#30426f',
    mid: '#1f2f5a',
    near: '#17334a',
    g: ['#22504a', '#1c4543', '#2e6350'],
    dirt: ['#5a4a52', '#4b3e4a'],
    tree: ['#122a42', '#1b4050', '#2b5c58'],
    glow: 0.115,
    night: 1,
  },
};
/** Outline colour for trees and bushes. */
export const OL: Record<TimeOfDay, string> = {
  Dawn: '#24403c',
  Midday: '#174430',
  Dusk: '#2a1a35',
  Night: '#0a182c',
};
/** Tree trunks. */
export const TRK: Record<TimeOfDay, string[]> = {
  Dawn: ['#7a5238', '#5c3c2b'],
  Midday: ['#8a5a36', '#693f28'],
  Dusk: ['#5a3a3a', '#43292f'],
  Night: ['#3a3142', '#2a2434'],
};
/** Outline colour for characters and props. */
export const DK = '#3a1c14';
