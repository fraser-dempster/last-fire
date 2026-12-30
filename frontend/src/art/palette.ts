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
    '#050a16',
    '#081020',
    '#0b182b',
    '#102238',
    '#172f48',
    '#203e59',
    '#2b4f6a',
    '#3a647d',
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
/** Shadow, two of bare rock, then snow in the shade and in the light. */
export const PEAK: Tone = {
  night: ramp('#223a50', '#2d485e', '#3d5c70', '#54768a', '#9db9c0'),
  dawn: ramp('#83679c', '#a07faa', '#c290ac', '#d9a6b2', '#ffe9cc'),
};
export const MIDDLE: Tone = {
  night: ramp('#152a3e', '#1b3448', '#254356'),
  dawn: ramp('#5d5f8c', '#6f719a', '#a78fa8'),
};
export const WOODS: Tone = {
  night: ramp('#091624', '#0d1f30', '#152c3e'),
  dawn: ramp('#36566a', '#456c74', '#6f9280'),
};
export const HAZE: Tone = {
  night: ramp('#35596c', '#55808e'),
  dawn: ramp('#e8a99c', '#ffd6ae'),
};
export const LAKE: Tone = {
  night: ramp('#0d2034', '#142d45', '#1d3d57', '#2d5670'),
  dawn: ramp('#94648f', '#c47c8e', '#eda58c', '#ffd79c'),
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

/** The outline around characters and props. */
export const EDGE = hex('#160d12');
/** The outline around the bear. */
export const INK = hex('#3a1c14');
export const DARK = hex('#0a0f20');
export const WHITE = hex('#ffffff');
/** Hottest first. */
export const FIRE = ramp('#fff0b0', '#fdc23e', '#f7812a', '#cf3b24');
/** The same for the moment honey goes in. */
export const GOLD = ramp('#fff9dc', '#ffe58f', '#ffc53d');
export const HONEY = ramp('#d98a1c', '#ffc53d', '#ffe58f');
export const SMOKE = hex('#4a4a58');
