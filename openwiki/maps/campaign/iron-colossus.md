---
type: Reference
title: "Iron Colossus"
description: "Full route, hazards, checkpoints, pickup coordinates and enemy locations for campaign level 6."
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

# Iron Colossus

[![Iron Colossus at battle scale](../art/iron-colossus-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#iron-colossus)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#iron-colossus) · [Drawing code](../../../game/land.blood)

**Level 6** · 4,200 × 600 units · 24 scheduled encounters · 8 placed pickups

![Iron Colossus from the starting gate through both checkpoints to the exit](iron-colossus.svg)

[Open full map](iron-colossus.svg) · [Map key](../atlas.md#reading-a-map) · [All levels](../atlas.md#campaign)

## Route and checkpoints

| Start | C1 | C2 | Exit |
| --- | --- | --- | --- |
| (60, 540) | (1590, 240) | (3010, 300) | (4140, 270) |

Reach the gate’s x coordinate to activate it. The two middle gates save progress and revive fallen partners. The exit waits for active enemies and pending encounters. Unalerted patrols and hidden foes can be bypassed.

### Start to C1

Climb via the first lift. The heart at (1400, 120) is above the Duelist. Wait for H1 to clear before pushing past the Smith and Lancer to C1.

![Iron Colossus route from Start to C1](iron-colossus-1.svg)

### C1 to C2

Chain the two airborne fuel cells at x = 1900 and x = 2335 across the central gaps. Land before doubling back for fuel. Use the grass on the long ledge before C2.

![Iron Colossus route from C1 to C2](iron-colossus-2.svg)

### C2 to Exit

Ride the second lift and take the heart near x = 3410. The final fuel cell is inside H2. Cross during quiet and save the two hall hearts for the Iron Shogun’s furious phase.

![Iron Colossus route from C2 to Exit](iron-colossus-3.svg)

## Terrain and hazards

Bottom openings at x = 500–570, 830–900, 1020–3560. Platforms can span the openings. A fall costs one heart and returns you to the last secure footing if you survive.

### Moving platforms

Positions use the top left corner. The deck starts at A, travels to B, pauses, returns and pauses again. Times are simulation ticks.

| Deck | Size | A → B | Trip | Rest at each end | Full cycle |
| --- | --- | --- | --- | --- | --- |
| M1 | 70 × 12 | (1040, 400) → (1040, 250) | 120 | 40 | 2 × (120 + 40) = 320 ticks |
| M2 | 70 × 12 | (3250, 360) → (3250, 230) | 120 | 40 | 2 × (120 + 40) = 320 ticks |

At 60 ticks per second, 320 ÷ 60 ≈ 5.33 s.

### Beams

The first warning starts at the listed tick. Each hazard then repeats warning → active → quiet. The active interval excludes the end tick. X and Y are the edges of the danger zone.

| Zone | X | Y | First warning | First active | Cycle in ticks |
| --- | --- | --- | --- | --- | --- |
| H1 | 1480–1506 | 0–240 | 0 | 60–100 | 60 + 40 + 150 = 250 |
| H2 | 3508–3530 | 0–600 | 40 | 100–140 | 60 + 40 + 130 = 230 |

At 60 ticks per second, 230 ÷ 60 ≈ 3.83 s, 250 ÷ 60 ≈ 4.17 s. An unprotected hit costs one heart.

## Pickups

**+** Heart · **S** Scroll · **F** Fuel. Hearts restore one missing heart. Collect fuel while airborne. Cells reset when all living players land. Enemy drops vary and are excluded from these fixed positions.

| Item | Center (x, y) |
| --- | --- |
| Heart | (1400, 120) |
| Fuel cell | (1900, 235) |
| Fuel cell | (2335, 225) |
| Heart | (2745, 180) |
| Heart | (3410, 206) |
| Fuel cell | (3518, 190) |
| Heart | (3750, 198) |
| Heart | (4030, 198) |

## Enemy locations

Numbers match the map. Trigger x is the lead player’s minimum progress for that entry. Feet mark the planned location. Gold numbers indicate patrols, with the patrol distance on either side. Slot limits, substitutions, rear attacks and co-op reinforcements can change the encounter. Select an enemy for its moves and counters.

| No. | Foe | Feet (x, y) | Trigger x | Patrol |
| --- | --- | --- | --- | --- |
| 1 | [Shield monk](../../art/campaign/shield-monk/README.md) | (420, 540) | 200 | — |
| 2 | [Smith](../../art/campaign/smith/README.md) | (740, 520) | 470 | — |
| 3 | [Archer](../../art/campaign/archer/README.md) | (745, 464) | 500 | — |
| 4 | [Tengu](../../art/campaign/tengu/README.md) | (960, 300) | 700 | — |
| 5 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (1090, 170) | 800 | — |
| 6 | [Duelist](../../art/campaign/duelist/README.md) | (1400, 240) | 1215 | — |
| 7 | [Archer](../../art/campaign/archer/README.md) | (1400, 134) | 1230 | — |
| 8 | [Smith](../../art/campaign/smith/README.md) | (1545, 240) | 1360 | — |
| 9 | [Lancer](../../art/campaign/lancer/README.md) | (1575, 240) | 1400 | — |
| 10 | [Star thrower](../../art/campaign/star-thrower/README.md) | (1570, 186) | 1405 | — |
| 11 | [Kite archer](../../art/campaign/kite-archer/README.md) | (1850, 240) | 1660 | — |
| 12 | [Tengu](../../art/campaign/tengu/README.md) | (1960, 200) | 1740 | — |
| 13 | [Guard](../../art/campaign/guard/README.md) | (2000, 330) | 1810 | — |
| 14 | [Shield monk](../../art/campaign/shield-monk/README.md) | (2170, 290) | 1910 | — |
| 15 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (2335, 130) | 2080 | — |
| 16 | [Duelist](../../art/campaign/duelist/README.md) | (2740, 300) | 2490 | ±50 |
| 17 | [Archer](../../art/campaign/archer/README.md) | (2745, 194) | 2520 | ±30 |
| 18 | [Smith](../../art/campaign/smith/README.md) | (2900, 300) | 2560 | ±40 |
| 19 | [Guard](../../art/campaign/guard/README.md) | (2985, 300) | 2640 | ±35 |
| 20 | [Oni captain](../../art/campaign/oni-captain/README.md) | (3180, 360) | 3030 | — |
| 21 | [Tengu](../../art/campaign/tengu/README.md) | (3290, 150) | 3060 | — |
| 22 | [Shield monk](../../art/campaign/shield-monk/README.md) | (3410, 220) | 3150 | — |
| 23 | [Kite archer](../../art/campaign/kite-archer/README.md) | (3420, 130) | 3240 | — |
| 24 | [Iron Shogun](../../art/campaign/iron-shogun/README.md) | (3950, 270) | 3620 | — |

## Cover and ambushes

Crouch in grass or thickets to hide. Grass never holds a foe. The other diamonds mark potential hiding places, rerolled after a wipe. Canopies can hide a plunging Ambusher.

| Marker | Locations (x, y) |
| --- | --- |
| T · Thicket | (460, 540) · (680, 520) · (1440, 240) · (2030, 330) · (3450, 220) |
| H · Heap | (600, 520) · (960, 380) · (1530, 240) · (1800, 280) · (3150, 360) · (3600, 270) |
| P · Post | (300, 540) · (1340, 240) · (1670, 240) · (2140, 290) · (3360, 220) |
| G · Grass | (2540, 300) · (2640, 300) · (2790, 300) · (2945, 300) |

[Checkpoint and pickup rules](../atlas.md#campaign) · [Enemy roster](../../guide.md#campaign-enemies-and-bosses)
