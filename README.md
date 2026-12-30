# Last Fire

A daily word game for your phone. Everyone gets the same prompt, like "Name things with spikes". Each answer throws a log on the campfire, and rarer answers burn longer. Can you keep the bear warm until sunrise?

"Last Fire" is a working title.

<img src="design/screenshots/playing.png" width="280" alt="A pixel-art bear by a campfire at night, with a prompt and a text box below" />

## Get started

You need [Node 24 or newer](https://nodejs.org). There is no database to install.

```sh
npm install
npm run dev
```

- **The game:** http://localhost:5173
- **The art page:** http://localhost:5173/art.html

An example prompt loads by itself. The art page has controls for the fire, the time of night and both endings, so you don't have to play a whole night to see them.

## Where things live

| Folder      | What's in it                                                     |
| ----------- | ---------------------------------------------------------------- |
| `frontend/` | The game, in React. `src/game` is the play, `src/art` is the art |
| `backend/`  | The Node server, the database and the tools for loading answers  |
| `shared/`   | What the two sides agree on: the API and the rules of the fire   |
| `design/`   | How design works here, and screenshots                           |

## Who can work on what

Each part can move without waiting for the others.

| Part           | Mostly works in                                | Start with                                   |
| -------------- | ---------------------------------------------- | -------------------------------------------- |
| Design and art | Figma, `frontend/src/art`                      | The art page and [design/](design/README.md) |
| Game           | `frontend/src/game`, `frontend/src/components` | `useGame.ts`                                 |
| Backend        | `backend/src`                                  | `game.ts` and `migrations/`                  |
| Answer maker   | `backend/src/prompts.ts`, new files            | `backend/examples/spikes.json`               |

`shared/` affects everyone, so mention it to the others before you change it. To make the game easier or harder, change the numbers in `shared/rules.ts`.

## Getting a day ready

Prompts and their answers are loaded ahead of time, without a day. Players see a prompt only on the day it's scheduled for, so each list is checked first.

Claude can choose a prompt, write its answers and check them: type `/daily-prompt` in Claude Code.

```sh
npm run answers import backend/answers/melting.json   # saves it and prints its number
npm run answers schedule 12 2026-12-31                # players will see prompt 12 that day
npm run answers unschedule 12                         # takes it off, until its day starts
npm run answers status                                # the next 14 days, and prompts without a day
npm run answers history                               # every prompt ever saved
npm run answers next                                  # the next empty day, and how hard to make it
npm run answers misses 2026-12-31                     # what players tried that wasn't listed
```

**Never commit real answers.** This repo is public, so they would spoil upcoming days. Git ignores `backend/answers/` for this reason.

The backend works out which day it is. The game can't ask for another one, so nobody can peek ahead.

To play another day's prompt while testing, run `PROMPT_DATE=2026-12-31 npm run dev`. It's ignored in production. Runs are saved against that day, so use a development database.

On your own computer, stop `npm run dev` before running these. The local database only allows one program at a time.

## The database

It's Postgres. On your computer it runs inside the backend and saves to `backend/.data`. Delete that folder to start fresh.

For the shared one, copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` to any hosted Postgres. Git ignores that file, so never commit it. While it's set, `npm run dev` uses the shared database too. To use the local one for a moment, run `DATABASE_URL= npm run dev`. To change the tables, add a new numbered file to `backend/migrations`. It runs the next time the backend starts. Don't edit one that has already been merged.

## Making a change

1. Make a branch: `git switch -c your-change`
2. Run `npm run format`, `npm run typecheck` and `npm test`
3. Push it and open a pull request. If it changes how the game looks, attach before and after screenshots

## License

[MIT](LICENSE). You can use, change and share this code.
