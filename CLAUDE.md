# Last Fire: rules for Claude

A daily word game with a pixel-art campfire. Several people work on it at once, each with their own Claude, so assume someone else is changing the code right now.

Read `README.md` for the layout and commands, and `design/README.md` before touching the art.

## Making a change

**Never commit or push to `main`.** Every change goes through a pull request, even a one-line fix. GitHub refuses direct pushes, and only allows a merge once the checks pass. Don't turn that off or look for a way around it.

1. **Start clean.** Run `git status`. If there are uncommitted changes you didn't make, leave them alone and ask before going further.
2. **Branch from the latest `main`:** `git fetch`, then `git switch -c short-description origin/main`.
3. **Check nobody is already on it:** `gh pr list`. If an open pull request overlaps, tell the person you're working with.
4. **Make one change.** Don't tidy, rename or reformat code that has nothing to do with it. Mention other problems you find instead of fixing them.
5. **Run the checks.** GitHub runs the same ones:
   ```sh
   npm run format
   npm run typecheck
   npm test
   npm run build
   ```
6. **Open a pull request into `main`** with `git push -u origin HEAD`, then `gh pr create --base main`. Don't aim it at another branch unless the person you're working with asks: GitHub would call it merged without it ever reaching `main`. If one has to be aimed at another branch, point it at `main` before it's merged. Say what changed, why, and how you checked it. If it changes anything players can see, say where to look and always attach screenshots:
   - Show before and after, at phone and computer size.
   - Attach them to the pull request with `gh pr edit --attach before.png --attach after.png` (update `gh` if it doesn't know `--attach`). Don't commit them just for this.
   - Use the example prompt from `backend/examples`, never a real one.
   - If the look changes again before it's merged, replace them.
7. **Stop there.** Don't merge unless the person you're working with tells you to, and never while the checks are failing.

If `main` has moved on, rebase your branch onto it rather than merging, then push with `git push --force-with-lease`. Before rebasing, fetch and check whether anyone else has commits on the branch or has built another branch on it. If so, tell the person you're working with, since they'll need to move their work onto the new commits. If a conflict is in code you didn't write, keep what both sides meant to do, and ask if you can't tell.

## Ask first

- Changing anything in `shared/`. Both the game and the backend depend on it.
- Adding or upgrading a dependency.
- Changing how the game plays: scoring, timing, or what counts as an answer.
- Running anything against the shared database (whenever `DATABASE_URL` is set).
- Deleting files or data you didn't create.

## Never

- Force-push or rewrite commits on `main`, force-push without `--force-with-lease`, or delete someone else's branch.
- Throw away work you didn't make, for example with `git reset --hard`, `git checkout .`, `git clean` or `git stash`.
- Commit real answers, `.env` files, passwords or keys. Real answers live only in the database and in `backend/answers/`, which git ignores. Don't quote them in pull requests either.
- Get checks to pass by deleting or skipping a test, loosening types, or editing the CI file. Fix the cause, or say you're stuck.
- Say something works if you haven't run it. Say what you didn't check.

## Rules of the game that code must keep

- Players can give as many answers as they like. Don't add a cap.
- The percentage of players outlasted comes from real runs. If there's nobody to compare with, show none. Never estimate it.
- The backend decides the official time. Never trust a score sent by the game.
- The API never sends the answer list, or any prompt but today's. The backend works out the day. Never take a date from a request.
- It has to work on a phone, with the keyboard open.

## Code

- Keep it small and plain. Look for something that already does the job before adding a file, helper or setting.
- Rules and numbers for the fire live in `shared/rules.ts`, and API types in `shared/api.ts`. Import them, don't copy them.
- Node runs the backend's TypeScript directly, so imports there end in `.ts`, and `enum` and other syntax that needs compiling won't work.
- Pass values to SQL as `$1`, `$2`. Never build a query by joining in user text.
- To change the tables, add the next numbered file in `backend/migrations`. Never edit one that's been merged. If two open pull requests use the same number, the later one renumbers.
- Each function handles one piece of logic. Split it when it starts doing a second thing, so it stays simple and can be tested on its own.
- Add unit tests wherever you can, with Vitest, in `backend/test` or `frontend/test`. New behaviour or a bug fix always needs one. Keep them small. Backend tests use an in-memory database, so they're safe to run any time.
- Pixel art is drawn by code in `frontend/src/art`. Don't add image files for it.
- Comments explain why, not what.

## Things that trip people up

- The local database allows one program at a time. Stop `npm run dev` before `npm run answers`.
- `npm run dev` may already be running in another window. Don't kill a process you didn't start.
- If you and another Claude share a computer, work in separate folders: `git worktree add ../last-fire-your-change -b your-change origin/main`, then `npm install` there.
