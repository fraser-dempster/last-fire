---
name: daily-prompt
description: Makes Last Fire's daily prompts and their answer lists, for a person to review or for the daily job to publish. Use to fill a day or a week with prompts, to write, extend or rate the answers for a given prompt, or to check an answer file before it's imported.
---

# Daily prompt

Make every choice yourself, from the prompt to the last rating. How it ends depends on who asked:

- **A person:** they review the finished result, and decide whether it's published.
- **The daily job:** nobody reviews it. You publish it if it passes everything, and otherwise you don't.

Where to start:

- **Asked for a day or a week:** do every step, one day at a time. Finish a day before starting the next.
- **Given a prompt:** start at **Settle what fits**.
- **Given an answer file:** start at **Test the coverage**.

**Upcoming prompts are secret as well as their answers**, because the repo is public. Keep both in `backend/answers/` and this chat, and out of commits, branch names and pull requests. For an example anyone can see, use `backend/examples/spikes.json`.

Work from the **main checkout**, the first folder `git worktree list` prints. Only it has the `.env` for the shared database, and a list saved in another worktree is lost when that worktree is removed.

## 1. See what's been done

```sh
npm run answers history
```

It only reads, but from the shared database, so ask the person before the first run in a session. The daily job has permission already. The first line must say **the shared database**; "this computer's database" doesn't know what players have seen. Add the prompts in `backend/answers/`, which may not be imported yet. If you can't read the shared history, tell the person that repeats weren't fully checked. In the daily job, stop and report it.

Then ask which day comes next, and how hard its prompt should be:

```sh
npm run answers next
```

Every week, Monday to Sunday, has two easy prompts, four medium and one hard. The command draws one at random from what the week still needs, so use its answer instead of choosing. Draw once for each day.

| Difficulty | `common` answers | What it's like                                        |
| ---------- | ---------------- | ----------------------------------------------------- |
| Easy       | 25 or more       | Answers are all around you, and typing is the limit   |
| Medium     | 12 to 24         | A quick start, then you have to think of new areas    |
| Hard       | 6 to 11          | The start runs out fast, and good answers need a leap |

Hard means **harder to think of**, never harder to know, spell or understand. The list is just as long, and the person playing still says "of course!" to every answer.

## 2. Choose the prompt

A player types on a phone for 90 seconds and needs about 15 answers to reach sunrise. A good prompt passes all of these:

- **New.** No earlier prompt has the same idea in other words, or shares half of its ten easiest answers. "Pointy things" repeats "things with spikes".
- **Instant.** It reads "Name things…" or "Name…", in under about 40 characters, and needs no explaining.
- **Easy to start.** Anyone, in any country, has five answers without thinking, even on a hard day.
- **Wide.** Answers come from at least six unrelated areas. "Things with spikes" reaches animals, plants, tools, sport, clothes and buildings. A prompt with one area, like "dog breeds", tests knowledge instead.
- **Deep.** There are at least 200 fair answers, and some make people say "of course!"
- **Clear.** Two people would nearly always agree whether an answer fits. Opinions ("scary things") and matters of degree ("big things") fail.
- **Friendly.** It suits a cosy game for all ages, and its likely answers do too.
- **Lasting.** The answers will be the same next year.
- **Short to type.** Most answers are one or two words.

1. Think of about 25 for the day's difficulty. Vary the kind: what a thing has, does, is made of, is used for, where it's found, what happens to it. Leave out the kinds used in the three days either side.
2. Test each: write its ten easiest answers, its areas, and three answers people would argue about. Drop it if any of those is a struggle, if the arguments are about common answers, or if it fails a rule above.
3. Give the best five to one fresh agent, without your notes. For each, it types the first 20 answers an ordinary player would, in order, and says where it slowed down and which answers felt doubtful.
4. Pick the one that best fits the day's difficulty with the fewest doubtful answers. If none is good, start again from 1: a weak prompt can't be rescued by its answers.

## 3. Settle what fits

Read "Writing a good list" in `backend/answers/README.md`. It decides what counts.

Write one sentence saying what the prompt includes, and rule on its likely arguments: parts of things, pictures and toys of things, brands, sayings. Apply the same ruling to every answer. When a ruling is a coin toss, include: a fair answer turned away feels worse than an odd one that counts.

## 4. Gather

List the areas the prompt reaches, at least twelve, then empty them one at a time. In each, go from the obvious to the surprising. Good places to look: rooms of a house, jobs, sports, animals, plants, food, vehicles, clothes, the body, toys, music, buildings, nature, space, history, stories.

Then go through what you have and add:

- the plain word beside its types ("bear" beside "polar bear"), and the well-known types beside the plain word
- the rest of each family: once "stegosaurus" is in, so are the other spiky dinosaurs people know
- brand names people really say
- British and American words, and both spellings
- how people phrase it, like "my hair" for "hair", as another name

Save it in the main checkout as `backend/answers/<date>.json`. The format is `PromptFile` in `shared/api.ts`. Leave out `familiarity` unless it was measured.

## 5. Test the coverage

One mind misses the same things twice, so use **fresh agents that haven't seen the list**. Tell them not to read any files. Give them only the prompt and your sentence on what fits, and ask for one answer per line and nothing else.

**First, find new words.** Start two at once, and add every fair word they bring, along with the rest of its family:

- **Areas:** the names of your areas, and any it can think of that you left out. 20 answers in each, skipping the most obvious.
- **Alphabet:** five answers for every letter it can, common words first.

These two always find something more obscure, so run them once. They don't measure anything.

**Then measure with players.** One agent plays ten ordinary people in turn (ages, countries, jobs). Each types **exactly 20** answers in the order they'd come, and repeats between people are kept, so it returns 200 lines. Without those limits it lists everything it can think of, which no real player does.

1. Save the words in a file outside the repo, and run this from the repo's top folder. It uses the game's own matching and never opens a database:

   ```sh
   node .claude/skills/daily-prompt/check.ts <file.json> <words.txt>
   ```

2. Fix every problem. Give each vague name its own answer, unless it really means only one thing.
3. Rule on every missing word, and add the fair ones. The **miss rate** is how many of the 200 lines were fair and missing.
4. At 5% or less, the list is covered: a player gives about 20 answers, so at most one fair one is turned away. Otherwise start again from 1 with a new agent, up to four times.

Nobody can list every possible answer, and these players are only a stand-in for real ones, so report the last miss rate as it is. If the list ends with fewer than 200 answers, the prompt is narrow: go back to step 2 and choose another.

## 6. Rate

Picture 100 ordinary players who each get this prompt for 90 seconds. How many would type this answer?

| Rarity      | Players out of 100 | Feels like                       |
| ----------- | ------------------ | -------------------------------- |
| `common`    | 20 or more         | The first things anyone types    |
| `uncommon`  | 5 to 19            | A few seconds' thought           |
| `rare`      | 1 to 4             | "Good one"                       |
| `legendary` | Fewer than 1       | "Oh, of course!" from the others |

Rate the answer **for this prompt**, not how well known the word is. Everyone knows "fork", but few think of it for "things with spikes" before "cactus".

Legendary is the biggest reward, so it has to be clever and clearly right. An obscure word or a weak fit isn't legendary: a weak fit is a stretch, so leave it out. A short legendary list is fine. For each one, ask whether a player shown it would say "of course!", and move or remove it if not.

The answers most of your ten players typed are a hint for `common`, but judge it yourself: they're one agent's guess at players.

Rate the whole list, then read each rarity by itself and move whatever looks out of place beside its neighbours.

Then compare the number of `common` answers with the day's difficulty. If it's outside the range, the prompt isn't the difficulty you thought. Keep the honest ratings. If `next` said the week still needs the difficulty it turned out to be, use that one. Otherwise choose another prompt.

## 7. Get a second opinion

Give one fresh agent the prompt, your sentence on what fits, the rarity table and the finished list. Ask it to find fault: answers most people would reject, other names that mean something different, the same thing listed twice, clearly wrong ratings, and obvious answers still missing. Rule on each one and fix the list.

Then ask another fresh agent for **blockers** only, so small doubts don't hold up a good list. A blocker is:

- a common or legendary answer that most people would say doesn't fit
- an obvious answer that's missing
- the same thing listed twice with different ratings
- another name that means something else, which many players would type
- anything unfriendly

Fix the blockers and ask a new agent, up to three times. Then run the final check, which must end with **Ready**:

```sh
node .claude/skills/daily-prompt/check.ts <file.json> --final <easy, medium or hard>
```

It can't judge everything, so the list is only finished when all of these are true as well:

- the last miss rate was 5% or less
- you can defend every vague name it shows
- the last agent found no blockers

## 8. Finish

### For a person

Show, for each day:

- the date, difficulty and prompt, and one line on why it's good
- the closest earlier prompts, and how this one differs
- how many answers there are of each rarity, and the last miss rate
- every common and legendary answer, as those shape the game most
- up to ten close calls: borderline answers you kept or left out, and ratings you doubt
- where the file is

Then stop. Once the person approves, the README's "Getting a day ready" has the commands to import and schedule it. They change the shared, live database whenever `DATABASE_URL` is set, so run them only when the person says so. Once a prompt's day starts, its list can't change.

### For the daily job

Being run by the job is permission to import and schedule **one** finished list, on its own empty day. Everything else in the shared database stays as it is.

1. If anything in step 7 isn't true, choose another prompt and start again from step 2. After three prompts, stop, leave the day empty and report why. The job works a week ahead, so tomorrow's run tries the same day again.
2. Import the file, then schedule the number it prints. If either is refused, stop and report it.
3. Run `npm run answers history` again, and check the prompt is on the right day.
4. Report the date, the difficulty, how many answers of each rarity and the miss rate. Leave out the prompt and its answers if anyone else could read the report.
