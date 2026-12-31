# The rules on a server, or on every player's computer

**What is there today:** `npm run lan` and `npm run internet` let one guest join. The host's browser plays the whole
game and sends it as video, and the guest sends key presses, which arrive in the game as one more gamepad
(`REMOTE` in [game/settings.blood](game/settings.blood)). So a guest sees the answer to a press only after it went to the host and the
picture came back.

**What this page is for:** the rules allow eight players, but that way has room for one guest. For more guests there are two ways:

- *Keep the video.* Give each guest a seat and an input device of their own, as `REMOTE` is for the first one. The host sends one video to each guest, so its upload has to carry all of them. The delay stays.
- *Send only button presses.* Everyone runs the same rules and gets eight bytes for each tick. That needs very little of
  any connection and the picture stays sharp, but it is more work. The rest of this page explains what is in place for it.

**In one sentence:** the rules are a function that takes a match and eight small numbers, one for what each
player presses, and gives back the match one sixtieth of a second later. The same start and the same presses
always give exactly the same match, on every computer.

The rules are the package `sim` (`delta_blade_2701.sim`). It has no dependencies and no permissions, so it cannot
read a clock, a file or the network. `npm test` fails if anyone changes that. `headless` already runs it
in Node.js without a browser; [tools/matches.mjs](tools/matches.mjs) shows how.

## The step function

```
begin(setup: Setup) -> State
step(state: State, inputs: [u8; 8]) -> Stepped { state, events }
```

- `Setup` is `arena` (0 to 6), `here` (which of the eight slots have a player), `goal` (rounds to win) and `seed` (any number; the same seed gives the same luck).
- `step` does not change the state it gets, and makes one tick. There are 60 ticks in a second. The rules never wait; whoever calls them keeps the time.
- `events` say what happened in this tick (`Slash`, `Deflect`, `Death` and so on, with who and where). They are for sound and pictures only, and nothing in the rules reads them. The list is `What` in [sim/state.blood](sim/state.blood).
- When `state.phase` is `MatchOver`, `state.winner` is the slot that won.

## The input format

One byte for each player and tick, with these added up:

| Value | Button | Value | Button |
|-------|--------|-------|--------|
| 1 | Left  | 16 | Jump (hold in the air for the jetpack) |
| 2 | Right | 32 | Attack |
| 4 | Up    | 64 | Throw |
| 8 | Down  | 128 | Not used, always 0 |

It says what is **held** in this tick. The rules find out themselves what was pressed anew. Keyboards,
gamepads and bots all give this byte. Empty slots give 0.

## The state format

`state.to_bytes()` gives the whole match in 2575 bytes, and `from_bytes(bytes)` gives it back, or fails with
`BadBytes` if they are damaged or from another version. It checks lengths, versions and the numbers used as places in lists,
but not whether a match makes sense, so a server should never accept a state from a player.
`state.checksum()` is a 64-bit number (FNV-1a over those bytes) to find out whether two computers still agree.

Numbers are little-endian. `i32` and `u32` take 4 bytes, `u64` takes 8, and yes/no and choices take 1. Places are
in 1/256 of a unit, speeds in 1/256 of a unit per tick, and a small arena is 640 by 360 units and a big one 1120 by 630.

| Bytes | What |
|-------|------|
| 1 | Version of the format, now 3 |
| 38 | `tick` u32, `phase` u8, `left`, `clock`, `freeze`, `round`, `winner`, `goal` i32, `arena` u8, `rng` u64 |
| 8 × 91 | The robots |
| 8 × 37 | The swords |
| 72 × 21 | The shuriken |

The order inside of a robot, a sword and a shuriken is that of the `pass` functions in [sim/bytes.blood](sim/bytes.blood),
which do both the writing and the reading. If you change a field, raise `VERSION` there.

## A way to build it

1. **The server decides.** It runs `step` 60 times a second for each match, with the newest byte it has from each player. Clients send only their byte and the tick it is for, never places or hits.
2. **The server sends the state,** for example 20 times a second. 2575 bytes are small enough to begin with, and a lot of them stay the same from one to the next.
3. **The client does not wait.** It runs the same `step` with its own presses at once. When a state from the server comes, it takes that one and makes the steps since then again with the presses it remembers. A step takes far less than a millisecond, so this fits into one picture.
4. **Compare checksums** now and then, to notice when something is wrong.
5. **Trust nobody.** Accept one byte per player and tick, clear bit 128, ignore ticks that are too old or too far ahead, and limit how much anyone can send.

Server and clients need the same version of `sim`: another number in the tuning file is another game. Bots run on the
server, from the package `bots`, which only needs `sim`.

The order of the presses is all that has to be the same everywhere. So it is enough if one computer, for example the
host's, collects them and tells everyone which eight bytes belong to each tick; the states are only needed for whoever
joins late or lost track.

## Where it fits into the game

In the game itself, the only place that calls `step` is `Play.tick` in [game/play.blood](game/play.blood). That is where a
client would be connected. It also asks the bots for
their buttons, so in an online match only the host may do that and has to send them with the others.

The same match needs the same `Setup`, so the host has to send it when a match begins: arena, seats, goal and seed.
`Game.begin` makes it, and picks the seed and a surprise arena by chance.

Sounds and effects come from `events` in `Play.tick`. Steps that are made again must not show them twice.

The game is WebAssembly and has no network of its own. The page can give it input with `game.tell` (see [web/lan.js](web/lan.js)).
There is no way yet for the game to hand button bytes or a state to the page; that has to be added.
