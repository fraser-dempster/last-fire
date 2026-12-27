import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';
import './style.css';
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { H, W } from './art/layout';
import { T, TIMES, type TimeOfDay } from './art/palette';
import { PIECES, type Piece } from './art/pieces';
import { pixels, renderGlow, renderScene, type SceneView } from './art/render';

type Ending = 'none' | 'sunrise' | 'caught';
interface Options {
  time: TimeOfDay;
  fire: number;
  night: number;
  ending: Ending;
}

const scene: Piece & { whole: true } = {
  name: 'Whole scene',
  file: 'render.ts',
  area: [0, 0, W, H],
  draw() {},
  whole: true,
};

function Tile({ piece, time, fire, night, ending }: Options & { piece: Piece }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const [x, y, width, height] = piece.area;
  const zoom = width > 100 ? 2 : 4;
  useEffect(() => {
    const context = canvas.current!.getContext('2d')!;
    const image = context.createImageData(width, height);
    const data = new Uint32Array(image.data.buffer);
    const start = performance.now() / 1000;
    const draw = () => {
      const t = performance.now() / 1000;
      data.fill(0);
      if ('whole' in piece) {
        const view: SceneView = {
          t,
          fire: ending === 'caught' ? 0 : fire,
          night,
          dawn: ending === 'sunrise' ? 1 : Math.max(0, night - 0.6) * 1.75,
          danger: ending === 'caught' ? 1 : ending === 'sunrise' ? 0 : Math.max(0, 1 - fire * 1.5),
          ending: ending === 'none' ? null : { kind: ending, age: (t - start) % 14 },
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
  }, [piece, time, fire, night, ending, x, y, width, height]);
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
  const [night, setNight] = useState(0);
  const [ending, setEnding] = useState<Ending>('none');
  return (
    <div className="preview">
      <header>
        <h1>Art</h1>
        <div role="group" aria-label="Time of day, for single pieces">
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
        <label>
          Night passed
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={night}
            onChange={(e) => setNight(Number(e.target.value))}
          />
        </label>
        <div role="group" aria-label="Ending">
          {(['none', 'sunrise', 'caught'] as const).map((name) => (
            <button key={name} aria-pressed={name === ending} onClick={() => setEnding(name)}>
              {name === 'none' ? 'No ending' : name === 'sunrise' ? 'Survived' : 'Fire out'}
            </button>
          ))}
        </div>
      </header>
      <div className="tiles">
        {[scene, ...PIECES].map((piece) => (
          <Tile key={piece.name} {...{ piece, time, fire, night, ending }} />
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Preview />);
