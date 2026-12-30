import { hash, hex, line, ramp, type Layer } from './draw';

const LEAVES = [
  ramp('#b8563a', '#f0a04b'),
  ramp('#c86a8a', '#ffc4d0'),
  ramp('#7f8f35', '#d3d160'),
  ramp('#d8b070', '#fff0c4'),
];
/** They blow past once the sun is up. */
export function drawLeaves(d: Layer, { t, age, width }: { t: number; age: number; width: number }) {
  for (let i = 0; i < 16; i++) {
    const speed = 9 + hash(i, 81) * 10;
    const fall = (age + hash(i, 82) * 14 - 1.5) * speed;
    if (age < hash(i, 83) * 3) continue;
    const swing = t * (1 + hash(i, 84)) + i;
    const x = -d.ox + ((hash(i, 85) * width + fall * 0.5 + Math.sin(swing) * 7 + width) % width);
    const y = -150 + (fall % 230);
    const [dark, bright] = LEAVES[i % 4];
    const turned = Math.cos(swing);
    if (turned > 0.4) line(d, x, y, x + 2, y, bright);
    else if (turned > -0.4) line(d, x, y, x + 1, y + 1, dark);
    else line(d, x, y, x, y + 1, i % 3 ? dark : hex('#fff6df'));
  }
}
