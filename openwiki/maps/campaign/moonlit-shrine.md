---
type: Reference
title: "Moonlit Shrine"
description: "Full route, hazards, checkpoints, pickup coordinates and enemy locations for campaign level 3."
tags: [game, maps]
sources:
  - id: openwiki-source-235b16422c9c323d932cb96d
    resource: repo://sim/arena.blood
  - id: openwiki-source-2a927ab423cdaa0ffd6f1fbb
    resource: repo://sim/levels.blood
  - id: openwiki-source-da147929d89b65e96b326eaf
    resource: repo://sim/quest.blood
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
generated: { by: "codex", at: "2027-01-01T01:31:34.443Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T01:31:34.443Z
---

# Moonlit Shrine

[![Moonlit Shrine at battle scale](../art/moonlit-shrine-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#moonlit-shrine)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#moonlit-shrine) · [Drawing code](../../../game/land.blood)

**Level 3** · 4,200 × 360 units · 20 scheduled encounters · 5 placed pickups

![Moonlit Shrine from the starting gate through both checkpoints to the exit](moonlit-shrine.svg)

[Open full map](moonlit-shrine.svg) · [Map key](../atlas.md#reading-a-map) · [All levels](../atlas.md#campaign)

## Route and checkpoints

| Start | C1 | C2 | Exit |
| --- | --- | --- | --- |
| (60, 312) | (1375, 312) | (2830, 312) | (4130, 312) |

Reach the gate’s x coordinate to activate it. The two middle gates save progress and revive fallen partners. The exit waits for active enemies and pending encounters. Unalerted patrols and hidden foes can be bypassed.

### Start to C1

The scroll at x = 200 teaches both shuriken and sword drop. Practice on the opening platforms and reclaim the blade before C1.

![Moonlit Shrine route from Start to C1](moonlit-shrine-1.svg)

### C1 to C2

Wait just past C1 for the ferry across x = 1410–1720. The patrols beyond it occupy two heights. Crouch near x = 1750 and check the upper archer before attacking.

![Moonlit Shrine route from C1 to C2](moonlit-shrine-2.svg)

### C2 to Exit

The heart over x = 3700 sits above the Oni captain’s approach. Block the club first and avoid backing into the Duelist at x = 3800.

![Moonlit Shrine route from C2 to Exit](moonlit-shrine-3.svg)

## Terrain and hazards

Bottom openings at x = 520–590, 1090–1160, 1410–1720, 2150–2220, 2440–2510, 2730–2800, 3160–3230. Platforms can span the openings. A fall costs one heart and returns you to the last secure footing if you survive. No timed damage zones.

### Moving platforms

Positions use the top left corner. The deck starts at A, travels to B, pauses, returns and pauses again. Times are simulation ticks.

| Deck | Size | A → B | Trip | Rest at each end | Full cycle |
| --- | --- | --- | --- | --- | --- |
| M1 | 80 × 12 | (1420, 304) → (1630, 304) | 120 | 40 | 2 × (120 + 40) = 320 ticks |

At 60 ticks per second, 320 ÷ 60 ≈ 5.33 s.

## Pickups

**+** Heart · **S** Scroll · **F** Fuel. Hearts restore one missing heart. Collect fuel while airborne. Cells reset when all living players land. Enemy drops vary and are excluded from these fixed positions.

| Item | Center (x, y) |
| --- | --- |
| Shuriken and sword drop scroll | (200, 296) |
| Heart | (985, 214) |
| Heart | (1990, 190) |
| Heart | (3055, 190) |
| Heart | (3700, 188) |

## Enemy locations

Numbers match the map. Trigger x is the lead player’s minimum progress for that entry. Feet mark the planned location. Gold numbers indicate patrols, with the patrol distance on either side. Slot limits, substitutions, rear attacks and co-op reinforcements can change the encounter. Select an enemy for its moves and counters.

| No. | Foe | Feet (x, y) | Trigger x | Patrol |
| --- | --- | --- | --- | --- |
| 1 | [Guard](../../art/campaign/guard/README.md) | (640, 312) | 300 | — |
| 2 | [Star thrower](../../art/campaign/star-thrower/README.md) | (810, 206) | 440 | — |
| 3 | [Shield monk](../../art/campaign/shield-monk/README.md) | (1010, 282) | 650 | — |
| 4 | [Archer](../../art/campaign/archer/README.md) | (1265, 256) | 890 | — |
| 5 | [Star thrower](../../art/campaign/star-thrower/README.md) | (1850, 256) | 1480 | ±25 |
| 6 | [Duelist](../../art/campaign/duelist/README.md) | (1840, 312) | 1490 | ±60 |
| 7 | [Archer](../../art/campaign/archer/README.md) | (1990, 204) | 1600 | ±35 |
| 8 | [Shield monk](../../art/campaign/shield-monk/README.md) | (2060, 312) | 1690 | ±50 |
| 9 | [Lancer](../../art/campaign/lancer/README.md) | (2320, 290) | 1960 | — |
| 10 | [Star thrower](../../art/campaign/star-thrower/README.md) | (2315, 236) | 1980 | — |
| 11 | [Shield monk](../../art/campaign/shield-monk/README.md) | (2620, 266) | 2250 | — |
| 12 | [Star thrower](../../art/campaign/star-thrower/README.md) | (2610, 212) | 2280 | — |
| 13 | [Guard](../../art/campaign/guard/README.md) | (3300, 312) | 2980 | — |
| 14 | [Star thrower](../../art/campaign/star-thrower/README.md) | (3500, 254) | 3140 | — |
| 15 | [Oni captain](../../art/campaign/oni-captain/README.md) | (3680, 312) | 3330 | — |
| 16 | [Duelist](../../art/campaign/duelist/README.md) | (3800, 312) | 3440 | — |
| 17 | [Archer](../../art/campaign/archer/README.md) | (3700, 202) | 3480 | — |
| 18 | [Star thrower](../../art/campaign/star-thrower/README.md) | (3890, 254) | 3600 | — |
| 19 | [Lancer](../../art/campaign/lancer/README.md) | (4000, 312) | 3660 | — |
| 20 | [Shield monk](../../art/campaign/shield-monk/README.md) | (4040, 312) | 3700 | — |

## Cover and ambushes

Crouch in grass or thickets to hide. Grass never holds a foe. The other diamonds mark potential hiding places, rerolled after a wipe. Canopies can hide a plunging Ambusher.

| Marker | Locations (x, y) |
| --- | --- |
| T · Thicket | (470, 312) · (1060, 282) · (2540, 266) · (3130, 312) · (3600, 312) |
| C · Canopy | (870, 100) · (2680, 90) · (3040, 90) · (3400, 90) · (3830, 80) |
| H · Heap | (280, 312) · (840, 312) · (1350, 312) · (2410, 290) · (2900, 312) · (3440, 312) · (3900, 312) |
| P · Post | (620, 312) · (1190, 312) · (2250, 290) · (3260, 312) · (3980, 312) |
| G · Grass | (1750, 312) · (1900, 312) · (2010, 312) · (2125, 312) |

[Checkpoint and pickup rules](../atlas.md#campaign) · [Enemy roster](../../guide.md#campaign-enemies-and-bosses)
