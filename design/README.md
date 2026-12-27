# Design

**Screens live in Figma. Pixel art lives in code.** Ask the team for the Figma link.

- **Figma** is where we decide layout, wording and new ideas.
- **`frontend/src/art`** is the real art used in the game. The fire flickers, the bear breathes and the light changes, so it's drawn by code instead of saved as images.
- **This folder** holds screenshots and notes about design decisions.

## Changing the art

Run `npm run dev` and open http://localhost:5173/art.html. It shows every piece, moving, at each time of day and fire size, and the whole scene at any point in the night. It updates when you save a file.

| To change                            | Edit                     |
| ------------------------------------ | ------------------------ |
| Colors for a time of day             | `palette.ts`             |
| Where things sit                     | `layout.ts`              |
| The bear and its poses               | `bear.ts`                |
| The fire and its stones              | `fire.ts`                |
| Shadows, firelight and glow          | `light.ts`               |
| Falling logs and the log pile        | `logs.ts`                |
| The eyes in the dark                 | `eyes.ts`                |
| The animals and sunrise party        | `party.ts`               |
| Trees, tent, mug, hills, ground, sky | The file with that name  |
| Order things are drawn in            | `render.ts`              |
| Wooden signs, buttons and text       | `frontend/src/style.css` |

## Adding a piece

1. Make a file in `frontend/src/art` with a function that draws it.
2. Add it to `pieces.ts`, so it shows up on the art page.
3. Call it in `render.ts`, so it shows up in the game.

## House style

- The scene is 195 by 205 art pixels. Never draw at half a pixel.
- Characters and props get a dark brown outline. Trees get a dark version of their own color.
- Light comes from the fire. Edges facing it are warm, and shadows point away from it.
- Shadows and light are chunky and dithered. Only the glow from `light.ts` is smooth, and it stays faint enough to see the pixels through.
- Anything that stands on the ground goes in `STANDING` in `light.ts`, so it gets a shadow.
- Danger is shown by the scene, like a shrinking fire, not by a bar.
- Pixel lettering is only for scores and buttons. Anything people read or type uses DM Sans.
- Make original art. Cozy farm games are inspiration, not something to copy from.
