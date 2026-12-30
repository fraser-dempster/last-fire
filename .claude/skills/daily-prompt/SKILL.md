---
name: daily-prompt
description: Makes Last Fire's daily prompts and their answer lists. Use to come up with prompt ideas, to write, extend or rate the answers for a prompt, or to check an answer file before it's imported.
---

# Daily prompt

Two stages, with a person choosing in between. Asked for ideas, do stage 1. Given a prompt, start at stage 2. Given an existing file to improve, start at **Check**.

**Upcoming prompts are secret as well as their answers**, because the repo is public. Keep both in `backend/answers/` and this chat, and out of commits, branch names and pull requests. For an example anyone can see, use `backend/examples/spikes.json`.

Save files in the **main checkout's** `backend/answers/`, the first folder `git worktree list` prints. Git ignores them, so a list saved in another worktree is lost when that worktree is removed.

## Stage 1: Choose a prompt

A player types on a phone for 90 seconds and needs about 15 answers to reach sunrise. A good prompt passes all of these:

- **Instant.** It reads "Name things…" or "Name…", in under about 40 characters, and needs no explaining.
- **Easy to start.** Anyone, in any country, has ten answers without thinking.
- **Wide.** Answers come from at least six unrelated areas. "Things with spikes" reaches animals, plants, tools, sport, clothes and buildings. A prompt with one area, like "dog breeds", tests knowledge instead.
- **Deep.** There are at least 200 fair answers, and some make people say "oh, of course!"
- **Clear.** Two people would nearly always agree whether an answer fits. Opinions ("scary things") and matters of degree ("big things") fail.
- **Lasting.** The answers will be the same next year.
- **Short to type.** Most answers are one or two words.

1. Read the prompts already in `backend/answers/`, so new ones differ in subject and kind. Kinds include what a thing has, does, is made of, is used for, and where it's found. These files may not be every prompt, so ask the person about others.
2. Think of about 25, then test each: write its ten easy answers, its areas, and three answers people would argue about. Drop it if any of those is a struggle, or if the arguments are about common answers.
3. Show the best eight in a table: prompt, areas, a few easy answers, one delightful answer, and the main argument. Say which you'd pick. **Stop and let the person choose.**

## Stage 2: Write the answers

Read "Writing a good list" in `backend/answers/README.md` first. It decides what counts. The format is `PromptFile` in `shared/api.ts`; leave out `date`, and leave out `familiarity` unless it was measured.

### Settle what fits

Write one sentence saying what the prompt includes, and rule on its likely arguments: parts of things, pictures and toys of things, brands, sayings. Apply the same ruling to every answer. If a ruling would add or remove dozens of answers, ask the person.

### Gather

List the areas the prompt reaches, at least twelve, then empty them one at a time. In each, go from the obvious to the surprising. Good places to look: rooms of a house, jobs, sports, animals, plants, food, vehicles, clothes, the body, toys, music, buildings, nature, space, history, stories.

Then go through what you have and add:

- the plain word beside its types ("bear" beside "polar bear"), and the well-known types beside the plain word
- the rest of each family: once "stegosaurus" is in, so are the other spiky dinosaurs people know
- brand names people really say
- British and American words, and both spellings
- how people phrase it, like "my hair" for "hair", as another name
- what a child would say, and what a grandparent would say

You're done when a fresh pass over every area adds nothing fair. Fewer than 200 means the prompt is narrow: tell the person, and leave the list short instead of padding it with stretches.

### Rate

Picture 100 ordinary players who each get this prompt for 90 seconds. How many would type this answer?

| Rarity      | Players out of 100 | Feels like                       |
| ----------- | ------------------ | -------------------------------- |
| `common`    | 20 or more         | The first things anyone types    |
| `uncommon`  | 5 to 19            | A few seconds' thought           |
| `rare`      | 1 to 4             | "Good one"                       |
| `legendary` | Fewer than 1       | "Oh, of course!" from the others |

Rate the answer **for this prompt**, not how well known the word is. Everyone knows "fork", but few think of it for "things with spikes" before "cactus".

Legendary is the biggest reward, so it has to be clever and clearly right. An obscure word or a weak fit isn't legendary: a weak fit is a stretch, so leave it out. A short legendary list is fine. For each one, ask whether a player shown it would say "of course!", and move or remove it if not.

Rate the whole list, then read each rarity by itself and move whatever looks out of place beside its neighbours. Expect roughly 15 to 35 common, and more rare answers than common ones.

### Check

1. Have one fresh agent play blind. Give it only the prompt and your sentence on what fits, not the list or its location. Ask it to play as ten different people (ages, countries, jobs), type 20 answers as each, and return them one per line, without repeats. Save them outside the repo.
2. Run this from the repo's top folder. It uses the game's own matching and never opens a database:

   ```sh
   node .claude/skills/daily-prompt/check.ts <file.json> <words.txt>
   ```

3. Fix every problem. For each vague name, give it its own answer unless it really means only one thing.
4. Rule on every missing word: add it if it's fair, as an answer or as another name. Repeat from step 2 until all that's left are words you've ruled out.
5. If more than a tenth of the blind words were fair and missing, gathering stopped too soon. Go back over the areas they came from.

### Hand over

Tell the person where the file is, how many answers of each rarity it has, and up to ten close calls: borderline answers you kept or left out, and ratings you doubt. **Stop and let them check it.**

The README's "Getting a day ready" has the commands to import and schedule it. They change the shared, live database whenever `DATABASE_URL` is set, so run them only when the person asks. Once a prompt's day starts, its list can't change.
