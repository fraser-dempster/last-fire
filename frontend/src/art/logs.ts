import { cached, ell, Layer, ramp, rect, stamp, type StampOptions } from './draw';
import { PILE } from './layout';

const WOOD = ramp('#4a2c1c', '#6d4429', '#b98550');

const log = cached(() => {
  const d = new Layer(24, 10, 12, 8);
  rect(d, -9, -4, 17, 4, WOOD[0]);
  rect(d, -9, -4, 17, 1, WOOD[1]);
  ell(d, -9, -2, 1.6, 2, WOOD[2]);
  d.set(-9, -2, WOOD[1]);
  return d;
});
/** A log for later. */
export const drawPile = (d: Layer, options?: StampOptions) =>
  stamp(d, log(''), PILE.x, PILE.y, options);
