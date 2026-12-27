import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';
import './style.css';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { H, W } from './art/layout';
import { T, TIMES, type TimeOfDay } from './art/palette';
import { PIECES, type Piece } from './art/pieces';
import { pixels, renderGlow, renderScene, type SceneView } from './art/render';

interface Options {
  time: TimeOfDay;
  fire: number;
}

const scene: Piece & { whole: true } = {
  name: 'Whole scene',
  file: 'render.ts',
  area: [0, 0, W, H],
  draw() {},
  whole: true,
};

function Tile({ piece, time, fire }: Options & { piece: Piece }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const [x, y, width, height] = piece.area;
  const zoom = width > 100 ? 2 : 4;
  useEffect(() => {
    const context = canvas.current!.getContext('2d')!;
    const image = context.createImageData(width, height);
    const data = new Uint32Array(image.data.buffer);
    const draw = () => {
      const t = performance.now() / 1000;
      data.fill(0);
      if ('whole' in piece) {
        const view: SceneView = {
          time,
          t,
          fire,
          asleep: fire === 0,
          toast: 0,
          falling: [],
          sparks: [],
        };
        renderScene(data, view);
        renderGlow(glow.current!.getContext('2d')!, view);
      } else piece.draw(pixels(data, width, height, x, y), { time, t, fire });
      context.putImageData(image, 0, 0);
    };
    draw();
    const timer = setInterval(draw, 1000 / 14);
    return () => clearInterval(timer);
  }, [piece, time, fire, x, y, width, height]);
  return (
    <figure>
      <div className="layers" style={{ width: width * zoom }}>
        <canvas ref={canvas} width={width} height={height} style={{ background: T[time].g[0] }} />
        {'whole' in piece && <canvas ref={glow} width={width} height={height} className="glow" />}
      </div>
      <figcaption>
        <b>{piece.name}</b> {piece.file}
      </figcaption>
    </figure>
  );
}

function Preview() {
  const [time, setTime] = useState<TimeOfDay>('Night');
  const [fire, setFire] = useState(0.7);
  return (
    <div className="preview">
      <header>
        <h1>Art</h1>
        <div role="group" aria-label="Time of day">
          {TIMES.map((name) => (
            <button key={name} aria-pressed={name === time} onClick={() => setTime(name)}>
              {name}
            </button>
          ))}
        </div>
        <label>
          Fire size
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={fire}
            onChange={(e) => setFire(Number(e.target.value))}
          />
        </label>
      </header>
      <div className="tiles">
        {[scene, ...PIECES].map((piece) => (
          <Tile key={piece.name} piece={piece} time={time} fire={fire} />
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
