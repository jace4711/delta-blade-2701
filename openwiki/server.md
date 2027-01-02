---
type: "Reference"
title: "The rules on a server, or on every player's computer"
description: "Understand input masks, rollback and the saved state format."
tags: [game, server]
openwiki_generated: true
sources:
  - id: openwiki-source-9594c7c34ccbf1b197f2711d
    resource: repo://bots/bots.blood
  - id: openwiki-source-1f3f1df9f804f8256a1fea73
    resource: repo://game/game.blood
  - id: openwiki-source-920c0a7b9e5d47dbed9cb170
    resource: repo://game/play.blood
  - id: openwiki-source-d1e452b189844b2922aace60
    resource: repo://game/rollback.blood
  - id: openwiki-source-4fd04365ab5007b128de9914
    resource: repo://sim/bytes.blood
  - id: openwiki-source-13987881d311d7955917c862
    resource: repo://sim/rules_tests.blood
  - id: openwiki-source-850538979786c24090fa7bbc
    resource: repo://sim/state.blood
  - id: openwiki-source-b8ad925ff8608957375ba38a
    resource: repo://tools/build.mjs
  - id: openwiki-source-92cf6c98765b64c2b71fb278
    resource: repo://tools/lan.mjs
  - id: openwiki-source-eac77bd836193fd71c6cec51
    resource: repo://tools/test.mjs
  - id: openwiki-source-0e9061c0550ceeed2cb5e23b
    resource: repo://web/index.html
  - id: openwiki-source-fe4ab5066d891f36f5924b2a
    resource: repo://web/lan.js
  - id: openwiki-source-6bd55789d9525d96ad868f5f
    resource: repo://web/main.js
  - id: openwiki-source-dc4c807ba047d15bd25d3b0a
    resource: repo://web/match.js
  - id: openwiki-source-21f38f2a50210722e59074f7
    resource: repo://web/peer.js
  - id: openwiki-source-338ac318e7229dd28bb325b1
    resource: repo://web/rollback.js
generated: { by: "codex", at: "2027-01-01T00:36:29.267Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T01:36:07.124Z
---
# The rules on a server, or on every player's computer

Private and LAN hosts choose one CPU level. Quick Play hosts can set each bot separately. The roster carries it to the clients and to the backup simulation. At setup, Playlet buttons 357–359 encode levels 1–6 (Easy through Impossible, then AI), with zero defaulting to Medium. Human seats keep that level for a possible CPU takeover. No difficulty field is needed in each gameplay frame.

The LAN tests use [one server](../tools/lan.mjs) for two to eight players.
It runs [the game](../web/match.js) at 60 ticks per second and sends eight input slots
and a state check to each browser every tick. Browsers predict up to 12 pending inputs plus the current input
and replay confirmed inputs. The designs below discuss other ways to synchronize the match.

In Quick Play, the host sends neutral input (`0`) from the first confirmed tick after a guest leaves. The fighter stays idle until the match ends. The seat is empty at the next start. In private and LAN matches, a missing guest connection produces `null` in that slot on the next confirmed tick. If the seat belonged to a human, the server and browsers switch it to CPU control together. Empty seats stay empty. A guest cannot request this switch with an input mask. Bit 128 in player input still requests a pause.

In [direct play](guide.md#direct-play-with-webrtc), the host browser runs that same match loop. A six-digit room code identifies the host on PeerJS Cloud. Entering that code requests host approval. **Copy link** adds a random 128-bit secret to the code in the URL fragment. The guest sends the secret over the data channel. A matching secret bypasses the prompt for 15 minutes after creation. The host can close the room to new arrivals, then reopen it with a fresh link. Kicking a guest invalidates the old link.

Hosting, Quick Play and invitation links ask for consent before PeerJS starts. Direct connections can reveal network addresses during negotiation, before admission.

**Quick Play** probes eight public PeerJS IDs for the same build in parallel without reserving seats. It times one ping per open WebRTC channel. At 500, 1,000 and 1,500 ms it accepts the fastest reply below 50, 100 and 150 ms respectively. At 2,000 ms it accepts any reply. It tries responding hosts in order of increasing round-trip time. If none work, it tries each ID in order, hosting an available ID or joining its owner. Public rooms hide private invite controls.
Guests send their build ID with the connection request. The host checks it before assigning the first open seat and sends its own ID before the roster. If the builds differ, both browsers prompt players to refresh and share a new code. In direct and LAN lobbies, hosts can highlight a guest and press **K** or click **Kick** until everyone locks in. With at least two players, the final lock opens arena selection automatically. In a campaign lobby it opens the host’s level list instead. A kick frees the seat and allows rejoining. Each kick targets a connection so a delayed command cannot remove a replacement player. Private hosts disconnect signaling when the match starts. Quick Play hosts stay reachable. Waiting guests receive no match frames. When bots are playing, waiting humans replace them after the round. In a human-only match they wait for the next match. In a Quick Play lobby, the longest-connected guest gets a one-second head start to reclaim the same PeerJS ID. Other guests then try to claim it or reconnect to the winner using the previous lobby identifier. Players restore their fighter picks with readiness cleared. A private lobby successor opens a new invite code.

During a match, the new host keeps their seat. In Quick Play, the former host receives neutral input for the rest of the match. The departing seat is released at the next start. In private and LAN arena matches, a CPU takes over immediately. In campaign co-op, a departure ends the level and returns the remaining player to arena selection. The LAN server assigns controls to the lowest connected seat. Direct guests keep a synchronized copy of the simulation. When the host disconnects, they connect to each other and choose the browser with the most confirmed frames, breaking ties by lowest seat. The history holds 5 × 60 = 300 frames. Peers compare their last common confirmation or the start marker. A gap of 300 or more is rejected, leaving at most 299 frames to replay. The follower checks that replay reached the announced frame before resuming. Players who cannot establish a new connection may lose contact with the group.

### Connection and input checks

The [LAN server](../tools/lan.mjs) requires a matching HTTP Origin and limits incoming WebSocket messages to 64 bytes. LAN traffic remains unencrypted. Use a trusted network.

Both hosts limit each remote player to 15 lobby actions per second with a burst of 30, and 180 match messages per second with a burst of 600. Direct hosts allow up to 12 pending connections. These limits help with bursts of traffic inside the game. They cannot protect a home internet connection from a network flood.

In online campaign co-op, two to four people sit in the first four seats, and the host sends the earned point budget, the difficulty and all four skill trees before level selection. The budget uses 16 bits, the difficulty two, and each of the 40 ranks two. The 98 bits travel in seventeen confirmed inputs with menu targets 32 through 48. The receiver only accepts the next expected target. While a guest edits skills, that guest controls the menu and host inputs cannot start a level. When a guest leaves, every computer takes their robot out at the same tick (`State.depart`) and the others go on. Bot teammates are computed on every computer from the same state, so nothing is sent for them.

Direct guests check their own input against each host confirmation. They combine newly acknowledged samples with bitwise OR. With no new samples, only the low seven bits stay held. A mismatched mask or an acknowledgement that goes backwards or beyond the submitted samples ends the session. The host still controls timing and which inputs other players see.

[WebRTC](../web/peer.js) uses Cloudflare STUN for address discovery. The host sends lobby messages and each confirmed tick on the reliable, ordered channel. Guests send each input sample on that same channel. The host checks the sequence number and button mask. The [guest](../web/lan.js) checks the simulation state after each confirmed tick and disconnects on a mismatch.

The rules are a function that takes a match and eight small numbers, one for what each
player presses, and gives back the match one sixtieth of a second later. Use the same simulation version, initial state and inputs on each computer.

The rules are the package `sim` (`delta_blade_2701.sim`). It has no dependencies and no permissions, so it cannot
read a clock, a file or the network. `npm test` fails if anyone changes that. `headless` already runs it
in Node.js without a browser; [tools/matches.mjs](../tools/matches.mjs) shows how.

## The step function

```
begin(setup: Setup) -> State
step(state: State, inputs: [u8; 8]) -> Stepped { state, events }
```

- `Setup` is `arena` (0 to 6, 7 for Gateway, 255 for Rift, or 16 to 254 for small ones that are put together from parts), `rotate` (0, or 1 to 4 for a new small, big, listed or put together arena every round), `here` (which of the eight slots have a player), `goal` (points to win: one for each kill, and the match also needs a won round), `second` (team membership mask), `respawn` (deathmatch), `tweaks` (recall, jetpack recharge and game speed in percent, extra swords, health as a multiple, and `portals` and `pits`, which are closed with solid floor or wall if they are off), `drop` (players can put the sword down), `recall` (they can call it back) and `seed` (an unsigned 64-bit integer, the same seed gives the same luck).
- `step` does not change the state it gets, and makes one tick. There are 60 ticks in a second. At another `tweaks.speed` there are more or fewer: call `state.due()` once for each sixtieth of a second, and make as many steps as it says. The rules never wait; whoever calls them keeps the time.
- `events` say what happened in this tick (`Slash`, `Deflect`, `Death` and so on, with who and where). They are for sound and pictures only, and nothing in the rules reads them. The list is `What` in [sim/state.blood](../sim/state.blood).
- When `state.phase` is `MatchOver`, `state.winner` is the slot that won.

## The input format

One byte for each player and tick, with these added up:

| Value | Button | Value | Button |
|-------|--------|-------|--------|
| 1 | Left  | 16 | Jump (hold in the air for the jetpack) |
| 2 | Right | 32 | Attack |
| 4 | Up    | 64 | Throw |
| 8 | Down  | 128 | Reserved in the simulation. The network uses this bit to request a pause. |

It says what is **held** in this tick. The rules find out themselves what was pressed anew. Keyboards,
gamepads and bots all give this byte. Empty slots give 0.

## The state format

`state.to_bytes()` gives the whole match in 2610 bytes (a little more in the campaign or with the sword drop), and `from_bytes(bytes)` gives it back, or fails with
`BadBytes` if they are damaged or from an unsupported version. It checks lengths, versions and the numbers used as places in lists,
but not whether a match makes sense, so a server should never accept a state from a player.
`state.checksum()` is a 64-bit number (FNV-1a over those bytes) to find out whether two computers still agree.

Numbers are little-endian. `i32` and `u32` take 4 bytes, `u64` takes 8, and yes/no and choices take 1. Places are
in 1/256 of a unit, speeds in 1/256 of a unit per tick, and a small arena is 640 by 360 units and a big one 864 by 486.

| Bytes | What |
|-------|------|
| 1 | Version 7 for standard arenas or 20 for changed game options and for campaign and sword-drop states. Version 12 appended five Player 2 ranks to the version 11 layout, and version 13 appends the spare sword of both players, version 14 their sword magnet, version 15 the move that is being practised and how far both players are, and version 16 what foes do about a thrown sword (8 bytes), the stage of the last arena and the ticks until its next ones come. Version 18 appends the number of players, the difficulty, which of them are bots, the eighth skill of everyone, and the skills and safe places of the third and the fourth. Version 19 appends who has already used Second Wind in this level, and the ninth and tenth skill of everyone. Version 20 appends two yes/no values, the options `portals` and `pits`. The reader also accepts versions 19, 18, 17, 16, 15, 14, 13 and 12, and version 11, whose shared ranks go to both heroes. |
| 41 | `tick` u32, `phase` u8, `left`, `clock`, `freeze`, `round`, `winner`, `goal` i32, `arena` u8, `rotate` u8, `second` u8, `respawn` yes/no, `rng` u64 |
| 8 × 95 | The robots |
| 8 × 37 | The swords. With extra swords the other 8 or 16 come at the very end of version 17, after the tweaks. In memory `state.arena` is 16 bits and also says whether they are closed (`NO_PORTALS`, `NO_PITS`), and only the plain number is in the bytes |
| 72 × 21 | The shuriken |

The order inside of a robot, a sword and a shuriken is that of the `pass` functions in [sim/bytes.blood](../sim/bytes.blood),
which do both the writing and the reading. If you change a field, raise `VERSION` there.

## Alternative design using state snapshots

1. **The server decides.** It runs `step` 60 times a second for each match, with the newest byte it has from each player. Clients send only their byte and the tick it is for, never places or hits.
2. **The server sends the state,** for example 20 times a second. 2610 bytes are small enough to begin with, and a lot of them stay the same from one to the next.
3. **The client does not wait.** It runs the same `step` with its own presses at once. When a state from the server comes, it takes that one and makes the steps since then again with the presses it remembers. Measure the cost of replay against the frame budget.
4. **Compare checksums** now and then, to notice when something is wrong.
5. **Trust nobody.** Accept one byte per player and tick, clear bit 128, ignore ticks that are too old or too far ahead, and limit how much anyone can send.

Server and clients need the same version of `sim`: another number in the tuning file is another game. Bots run on the
server, from the package `bots`, which only needs `sim`.

The order of the presses is all that has to be the same everywhere. So it is enough if one computer, for example the
host's, collects them and tells everyone which eight bytes belong to each tick; the states are only needed for whoever
joins late or lost track.

## Where it fits into the game

[Play.tick](../game/play.blood) gathers input, advances the simulation and handles events for sounds and effects. [Rollback](../game/rollback.blood) also calls `step` to replay inputs after a correction. It keeps the resulting state so those events do not play twice.

The same match needs the same arena, seats, goal and seed. The [server](../tools/lan.mjs) distributes match inputs and state checks. Keep bot decisions consistent across clients by using the same input masks for each tick.

The [browser client](../web/lan.js) passes events to WebAssembly with `game.tell`. The game reports its input through Playlet as `net-input`. The [build](../tools/build.mjs) routes that report to `canvas.netInput`, which the client sends over the lobby WebSocket or a direct guest’s data channel.
