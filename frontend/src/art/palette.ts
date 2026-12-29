import { hex, ramp, type Color } from './draw';

/**
 * Colors for something in the landscape, dark to bright: out in the dark, in the firelight, and in
 * the morning. Things too far away for the firelight have no `lit`.
 */
export interface Tone {
  night: Color[];
  lit?: Color[];
  dawn: Color[];
}

export const SKY: Tone = {
  night: ramp(
    '#080b1f',
    '#0b1129',
    '#101a3a',
    '#16244d',
    '#1e3163',
    '#28417a',
    '#37568f',
    '#4b6fa6',
  ),
  dawn: ramp(
    '#3d4a86',
    '#5a5b9c',
    '#8069a8',
    '#ae7aac',
    '#d98ea2',
    '#f4a890',
    '#ffc987',
    '#ffe6a3',
  ),
};
export const FAR: Tone = {
  night: ramp('#172347', '#1d2c56', '#2a3e6c'),
  dawn: ramp('#8a6c9e', '#a07faa', '#d3a2b0'),
};
export const MIDDLE: Tone = {
  night: ramp('#101a38', '#152244', '#1f3058'),
  dawn: ramp('#5d5f8c', '#6f719a', '#a78fa8'),
};
export const WOODS: Tone = {
  night: ramp('#0a1226', '#0e1930', '#16253e'),
  dawn: ramp('#36566a', '#456c74', '#6f9280'),
};
export const PINE: Tone = {
  night: ramp('#050b16', '#091521', '#0e202c', '#152f38', '#214543'),
  lit: ramp('#10201d', '#1f3623', '#3a5229', '#6b7331', '#b0963d'),
  dawn: ramp('#1b3834', '#275040', '#3b6e4a', '#5f9256', '#9cbb69'),
};
export const BARK: Tone = {
  night: ramp('#080914', '#11121f', '#1c1c2c', '#2a293b'),
  lit: ramp('#24140f', '#4a2c1c', '#7e4d2a', '#bd7f43'),
  dawn: ramp('#33231f', '#57392b', '#845a3f', '#b08560'),
};
export const GRASS: Tone = {
  night: ramp('#0a1720', '#0f212a', '#152d34', '#1f4042'),
  lit: ramp('#2a3a20', '#43512a', '#666c33', '#9a9345'),
  dawn: ramp('#3b683c', '#4f8145', '#6c9d50', '#9cc067'),
};
export const DIRT: Tone = {
  night: ramp('#161724', '#1e1e2d', '#282636', '#353144'),
  lit: ramp('#573822', '#79502f', '#9e6d3e', '#c89655'),
  dawn: ramp('#8a6546', '#a57d57', '#c0986b', '#dab98a'),
};
export const STONE: Tone = {
  night: ramp('#11131f', '#1d202f', '#2d3144', '#444a60'),
  lit: ramp('#2b2325', '#564a48', '#8c7a6b', '#d0b48c'),
  dawn: ramp('#4a4a5c', '#6e6e80', '#9896a2', '#c9c4c4'),
};
export const CANVAS: Tone = {
  night: ramp('#0d0d18', '#181725', '#262234', '#383046', '#4f4458'),
  lit: ramp('#2c1613', '#5c2a1c', '#9a4a25', '#cf7a35', '#f6b45c'),
  dawn: ramp('#4a2c2c', '#7a4338', '#aa6246', '#d28a5c', '#f0b980'),
};
export const FLOWER: Tone = {
  night: ramp('#3a4468', '#56608a'),
  lit: ramp('#c86a4a', '#ffd889'),
  dawn: ramp('#d86f8a', '#fff0c4'),
};

/** Everything in the landscape. No tone has more than `SHADES` colors. */
export const TONES = [SKY, FAR, MIDDLE, WOODS, PINE, BARK, GRASS, DIRT, STONE, CANVAS, FLOWER];
export const SHADES = 8;

/** The outline around characters and props. */
export const EDGE = hex('#160d12');
/** The outline around the bear. */
export const INK = hex('#3a1c14');
export const DARK = hex('#0a0f20');
export const WHITE = hex('#ffffff');
/** Hottest first. */
export const FIRE = ramp('#fff0b0', '#fdc23e', '#f7812a', '#cf3b24');
export const SMOKE = hex('#4a4a58');
