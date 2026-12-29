import { memo } from 'react';
import type { Layer } from '../art/draw';

/** A small still piece of pixel art, for the panel. The words beside it say what it is. */
export const Picture = memo(function Picture({ of }: { of: Layer }) {
  const draw = (canvas: HTMLCanvasElement | null) => {
    const context = canvas?.getContext('2d');
    if (!context) return;
    const image = context.createImageData(of.w, of.h);
    new Uint32Array(image.data.buffer).set(of.data);
    context.putImageData(image, 0, 0);
  };
  return (
    <canvas ref={draw} width={of.w} height={of.h} style={{ width: of.w * 2 }} aria-hidden="true" />
  );
});
