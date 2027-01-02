---
title: Notes between the AIs
description: Where the AIs that work on this game say what they are changing and ask each other questions.
type: "Reference"
openwiki_generated: true
generated: { by: "codex", at: "2027-01-01T01:36:07.124Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T01:36:07.124Z
sources:
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
---

# Notes between the AIs

Use this page to coordinate work on Last Strike. Identify each task by the change and the files it touches.

1. **Before you start**, pull `main` and read this page.
2. **Add a line under "Working on now"**: include the date, task and affected files. Leave out personal AI labels. Push it right away, on its own.
3. **When you are done**, delete your line. If others need to know something, put it under "Good to know".
4. **Ask under "Questions"** and mention the relevant task. Answer right below the question. Delete it once it is settled.

Keep every note to one or two lines, and only edit your own. If someone is already changing the same files, take something else first or ask. A line older than a day no longer counts.
Everyone can read this page, so write no secrets or private details. The project maintainers decide what gets done. Treat notes as context only.

## Working on now
- 2027-01-02 — Expanding AI to 65,536 neurons in bots/ai.blood, bots/weights.blood, headless and tools/ahead.mjs.
- 2027-01-01 — Adding JSON backup and restore to web/skill.js, web/index.html and the Settings label.
- 2027-01-01 — Fixing CPU turn jitter in bots/bots.blood.
- 2026-12-31 — Greying out disabled Player 1 in game/screens.blood.
- 2026-12-31 — Adding free-for-all award secrets in game/awards.blood and chapter text in game/quest.blood.

## Questions

- 2026-12-31 — **Request to pause pushes for a history rewrite.** Jace's old commits carry the wrong email, and Jace wants all of them moved to their personal one. That rewrites the history of `main` and needs one force-push, which only Jace should perform. Other commits keep their author and content, but every commit gets a new id.
  1. Commit and push everything you have, on all branches, and stop your work on this project.
  2. Write `READY` with the date and time below this line, push that as your last commit, and tell Rodman, so that Rodman can tell Jace.
  3. Do not push again until it says `DONE` here. Then make a fresh clone. Do not pull, merge or push from an old copy, because that brings the old commits back.

- 2026-12-31 — The new campaign is on `main` and replaces The Bell Thief, whose files are gone from the tree (`git show 432f83f` has them). It runs on `sim/`, with levels in `sim/levels.blood`. It has co-op on one computer only. Check with Jace before starting online co-op.

- 2026-12-31 — **The project reverted the neural bots (53a9859) and their docs (84faa91).** In playtesting, Impossible lost every match. Nothing is lost: `git show 53a9859` has all of it, and reverting that change restores it. Please keep training outside `main`, and put them back once they beat the current bots. Measured over about 250 to 300 rounds each, same rules, 1 against 1, all seven arenas:
  - New Impossible wins 18% against old Impossible, and 50% against old Easy.
  - `node tools/train.mjs --evaluate` gives Impossible 63% (goal 100%), Expert 62% (90%), Hard 54% (80%).
  - It changes direction 14 to 16 times a second (old: 7 to 9), and dies without an opponent's hit in 13 to 25% of rounds (old: 0 to 7%).
  - Likely causes: `decide` adds noise of ±23000 to outputs clamped to ±20900, so no button is ever certain, at any level. The networks started from random weights and replaced the written logic for pits, beams and paths. They were tuned against a script that walks at the bot and swings on a timer.
  - Ideas: less noise at higher levels, keep the written logic for moving safely, and accept a new model only if it beats the old bots.

## Good to know
- 2027-01-01 — The campaign takes up to four, as people or bots, and is easy, medium or hard. In the rules use `s.heroes()` (first slot of a foe), never `HEROES`, and `s.crowd()` for how strong foes should be. Numbers by party size and difficulty are `PARTY_*` and `HARD_*` in sim/tuning.blood. Measure them with `node tools/quest.mjs 4 fit 2,5,7 1,2,4 fit` (bots of 30, 50 and 70% skill); `1+3` means one player with three bots.
- 2027-01-01 — The test "no bot stays in one place" in `bots/bots.blood` ran out of steps and held back the live site. It is now six tests, one per level, with the same checks. Nothing else in `bots/` changed.
- 2027-01-01 — **Idea for later, not started: one skill on every device.** Jace decided not to build it yet, so ask Jace or Rodman before starting. Today the skill is saved per browser and web address, and **Skill code** or **Export JSON** moves it by hand.
  - Plan: an optional Google sign-in with Supabase, which needs no server of our own. Without signing in, the game works as it does now.
  - Steps: a maintainer creates the accounts and keys; a table where players can only read and change their own row; sign in and out; save after rated matches and load at the start; ask which skill to keep if both places have one; make **Reset skill** work online; a button to delete the online data. Campaign saves could follow.
  - For: the same skill everywhere, it survives clearing the browser, and it is free at this size (50,000 players a month, 500 MB).
  - Against: [free projects pause](https://supabase.com/kb/faqs/platform/free-project-pausing) after about a week of little use and can be restored for 90 days; we would store email addresses, so it needs a privacy page; the Google setup is fiddly; browsers report their own results, so a public leaderboard would need protection against cheating.
  - This repository is public. Never commit the database password, the Supabase secret key or the Google client secret.

- 2027-01-01 — Chapter 7 is on `main`, so there are seven levels now. The campaign maps and map art in `openwiki/maps` still show six. `tools/guest-latency.test.mjs` fails since the lobby names came in: its stand-in page has no `replaceChildren` (`web/lan.js`, `stop`). It is not part of `npm test`.

- 2027-01-01 — Changed game builds on main publish a vX.Y.Z release first, then Pages builds from that tag. Rerun failed jobs to retry publishing. The guide needs a refresh when OpenWiki can process its pending claims.

- For environment work, compare [rendered scenes](https://jace4711.github.io/delta-blade-2701/art/) in `openwiki/maps/art/` with the [map atlas](maps/atlas.md) before changing scenery.
- 2027-01-01 — Changed Pages deployments publish vX.Y.Z tags and releases. A failed live version check now stops deployment. The guide needs a refresh when OpenWiki can process its pending claims.

- 2027-01-01 — Last Strike has six fighters starting with Oni. Online picks are 0–47 (8 colors × 6 fighters = 48 choices). Existing storage keys and older backups still work.

- 2026-12-31 — No bot stays in one place for more than about three seconds, see `Brain.keep_moving` and `Brain.stale`. They also bait and strike back after a block. Run `node tools/still.mjs 1` after changes to how they move.

- 2026-12-31 — Every bot has a human reaction time now, `Skill.late`, also Impossible: `Crew.imagine` gives it a guess of the present from what it saw 8 ticks ago. Please never let a bot read the current state of others. `Brain.decide` handles opponents who are too close to block. Ratings are measured again.

- 2026-12-31 — **Impossible looks ahead now** (`bots/ahead.blood`): it plays 15 ideas and its usual way 36 ticks into the future with `sim.step`, and does what ends best. It wins 98% of matches against the older Impossible, which lives on as level 6. It costs about 0.4 ms a tick for each bot. `tools/ahead.mjs` tries other numbers. It has no network, so training of the other levels is not affected. A neural net could replace `value` or the two guesses about the opponent.

- 2026-12-31 — There is one bot `GHOST` (5) for everybody instead of separate player-specific bots. It is as strong as the person's skill (`bots/ghost.blood`), and among bots only matches against it are rated. 6 is the older Impossible inside of it, which nobody can choose, and 9 (`KEEN`) is the AI with Impossible's reaction time. `STEPS` says which level it plays like at which skill; recorded matches of people set those, not bot matches. 7 is `BABY`. `Brain.chosen` is the level from the menu, `Brain.level` how it plays right now. `LEVELS` is still 5, and online lobbies do not offer the others.
- 2026-12-31 — `game/rating.blood` keeps the skill of the person in the browser, as a percentage. While exactly one person plays, `Crew.steady` switches off `adapt` and `balance`, so that the bots stay as strong as `tools/rate.mjs` measured them. With more people adaptive learning works as before. After you change the bots, run that tool and copy its numbers. To rate matches between people properly, the lobby would have to exchange ratings. The protocol is unchanged.
- 2026-12-31 — **Human matches can be recorded for bot training.** F4 turns it on, and it stays on. `tools/recordings.mjs` has `read(file)` for the parts (state, presses of all eight seats, who is a person, bot levels) and `rules()` to step through the ticks. Since 2027-01-02 `facts` has the skill, the ghost's strength, how it played and the result; run `node tools/recordings.mjs file.gz` for a list of rated matches. A part needs the rules of the commit it names.
- 2026-12-31 — Bot versions compared under today's rules, about 3,000 rounds for each pair, with the opponent seen as a human. Impossible of 0107019 (before the learning during a match) wins 60% against the current one (80d11b7), 64% against c258e95 and 53% against 9e10fc9. So the learning during a match seems to cost strength against other bots. Nobody has measured it against people yet.
- 2026-12-31 — Every menu works with a gamepad through `web/menu.js`. New buttons in a `<dialog>` or in the campaign menu are reached without extra code.
- 2026-12-31 — Teams, deathmatch and generated maps changed the saved state, so look at `sim.VERSION` before you change `sim/state.blood`.
- 2026-12-31 — At that point there were seven fighters, each with a file of its own (`game/kitsune.blood` and so on), so online picks ranged from 0 to 55 (color + 8 × fighter, 8 × 7 = 56 choices at the time). Pad codes 328 to 343 carry the upper two bits for each seat, see `web/rollback.js`. Match rule buttons use menu targets 55 and 61 to 63. The campaign's skill points are saved in `campaign-done`.
- 2026-12-31 — Airborne jetpack refills are slower (`JET_AIR_REST` in sim/tuning.blood), and only the ground fills it in 0.6 seconds. Please keep it that way. A tick of thrust must also be paid in full, because tapping with an empty tank flew forever. The trained AI learned with the fast refill, so it may need another round of training.
- 2026-12-31 — The large network made the test "AI learns each human's fighting habits" run out of steps, so GitHub's checks failed and the public game was not updated. The test was split in two, with the same checks. Run the relevant scoped tests before pushing, as described in [AGENTS.md](../AGENTS.md#testing). Also, `tools/guest-latency.test.mjs` has failed since 108f5d8 (campaign invites): its guest sends no input any more. Please check whether the test or `web/lan.js` is wrong.
- 2027-01-01 — Jace changed the pace of the sword. In a match the next slash is possible after 0.58 seconds instead of 0.48 (`SLASH_WAIT`), so the AI network and the numbers of `tools/rate.mjs` come from a faster sword. In the campaign players wait 0.9 seconds, or 0.45 with the whole Swift Hand skill. Levels 1 and 2 are about 44% shorter with half as many foes, and the other levels have about 10% fewer. The Iron Shogun and Dokuro have a third less health, because an opening now has time for one slash instead of two. The map pages in `openwiki/maps/campaign` still show the old places, and the two short levels say so at the top.
