# Design

**Screens live in Figma. Pixel art lives in code.** Ask the team for the Figma link.

- **Figma** is where we decide layout, wording and new ideas.
- **`frontend/src/art`** is the real art used in the game. The fire flickers, the bear breathes and the light changes, so it's drawn by code instead of saved as images.
- **This folder** holds screenshots and notes about design decisions.

## Changing the art

Run `npm run dev` and open http://localhost:5173/art.html. It shows the whole scene at any point in the night, and every piece, moving, at any fire size. It updates when you save a file.

| To change                          | Edit                     |
| ---------------------------------- | ------------------------ |
| Colors of the landscape and fire   | `palette.ts`             |
| Where things stand                 | `layout.ts`              |
| The bear and how he acts           | `bear.ts`                |
| The fire, its sparks and its smoke | `fire.ts`                |
| The spare log                      | `logs.ts`                |
| The title on the opening screen    | `title.ts`               |
| The bees that come for honey       | `bees.ts`                |
| The score on the last page         | `score.ts`               |
| How the score comes up at the end  | `ending.ts`              |
| The wind as the fire dies          | `wind.ts`                |
| How he feels the cold, and hides   | `cold.ts`                |
| His scarf, blown onto the score    | `scarf.ts`               |
| The lake and the light on it       | `lake.ts`                |
| The leaves that blow by at sunrise | `leaves.ts`              |
| The food on the last page          | `food.ts`                |
| The camera on the last page        | `camera.ts`              |
| How far the firelight reaches      | `land.ts`                |
| Trees, tent, hills, ground, sky    | The file with that name  |
| Order things are drawn in          | `render.ts`              |
| Panels, buttons and text           | `frontend/src/style.css` |

## Adding a piece

1. Make a file in `frontend/src/art` with a function that draws it.
2. Add it to `pieces.ts`, so it shows up on the art page.
3. Call it in `render.ts`, so it shows up in the game.

## House style

We follow [pixelfx](https://github.com/patch-gg/pixelfx) for how things should look and move. It's a reference, not a dependency. If you adapt one of its recipes, credit it at the top of the file, like `sky.ts` does.

- The scene fills the screen on every device. Everything is placed from the foot of the fire, and an art pixel is always a whole number of screen pixels.
- Color changes in hard steps, from a ramp. Shadows lean cool and highlights lean warm.
- Firelight is flat bands of color. No soft glow, light rays or soft shadows. Only smoke, breath and wind are see-through.
- Characters and props around the fire are small, flat and have no outline. They catch the light on the side facing the fire.
- The bear is warm and friendly. Nothing is out to get him: it only gets cold.
- Danger is shown by the scene, like a shrinking fire, a rising wind and a shivering bear.
- All text is Press Start 2P, in three sizes set at the top of `style.css`: logo, title and body.
- Landscape is painted once and kept. Anything drawn every frame has to be fast on a cheap phone.
- Make original art. Other games are inspiration, not something to copy from.
