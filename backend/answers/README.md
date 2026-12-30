# Answer files

Put real answer files here while you work on them. Git ignores everything in this folder except this note, because the repo is public and the files would give away upcoming answers.

The format is in [`examples/spikes.json`](../examples/spikes.json). Once a prompt is ready:

```sh
npm run answers import backend/answers/melting.json
npm run answers schedule 12 2026-12-31
```

## Writing a good list

- **Aim for several hundred answers.** A fair answer that's turned away feels worse than an odd one that counts.
- **Keep vague names separate.** If "brush" only means "hairbrush", someone who types it can't use "hairbrush" later. Make "brush" its own answer, next to "hairbrush" and "scrubbing brush". Importing a file points out names like this.
- **Count a type when it's a thing in its own right.** "Polar bear" and "grizzly bear" are answers. "Big bear" isn't.
- **Use `aliases` only for the same thing**, like "thumbtack" for "drawing pin". Capitals, plurals, accents and hyphens already match. Typos never count, but the game suggests the listed spelling when it's a letter or two away.
- **Leave out stretches.** Most people should agree that every answer fits the prompt.
