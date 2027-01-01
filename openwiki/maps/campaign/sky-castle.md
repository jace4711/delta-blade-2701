---
type: Reference
title: "Sky Castle"
description: "Full route, hazards, checkpoints, pickup coordinates and enemy locations for campaign level 4."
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

# Sky Castle

[![Sky Castle at battle scale](../art/sky-castle-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#sky-castle)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#sky-castle) · [Drawing code](../../../game/land.blood)

**Level 4** · 4,200 × 600 units · 31 scheduled encounters · 11 placed pickups

![Sky Castle from the starting gate through both checkpoints to the exit](sky-castle.svg)

[Open full map](sky-castle.svg) · [Map key](../atlas.md#reading-a-map) · [All levels](../atlas.md#campaign)

## Route and checkpoints

| Start | C1 | C2 | Exit |
| --- | --- | --- | --- |
| (60, 540) | (1120, 500) | (2450, 340) | (4140, 330) |

Reach the gate’s x coordinate to activate it. The two middle gates save progress and revive fallen partners. The exit waits for active enemies and pending encounters. Unalerted patrols and hidden foes can be bypassed.

### Start to C1

Take the jetpack scroll before the first wall. Fly through the fuel cell at (850, 420) to clear the approach to C1.

![Sky Castle route from Start to C1](sky-castle-1.svg)

### C1 to C2

Climb the steps before x = 1640. The first lightning column ends at the wall, so wait for quiet before crossing its top. The diagonal platform leads toward C2.

![Sky Castle route from C1 to C2](sky-castle-2.svg)

### C2 to Exit

The fuel at x = 2620 and x = 3370 lies inside full-height hazards. Time each refill for a quiet crossing. Use the lift near x = 3090 to conserve fuel for the last jump.

![Sky Castle route from C2 to Exit](sky-castle-3.svg)

## Terrain and hazards

Bottom openings at x = 740–960, 2100–2330, 2550–3640. Platforms can span the openings. A fall costs one heart and returns you to the last secure footing if you survive.

### Moving platforms

Positions use the top left corner. The deck starts at A, travels to B, pauses, returns and pauses again. Times are simulation ticks.

| Deck | Size | A → B | Trip | Rest at each end | Full cycle |
| --- | --- | --- | --- | --- | --- |
| M1 | 80 × 12 | (2110, 345) → (2240, 300) | 130 | 40 | 2 × (130 + 40) = 340 ticks |
| M2 | 70 × 12 | (3090, 380) → (3090, 250) | 120 | 40 | 2 × (120 + 40) = 320 ticks |

At 60 ticks per second, 320 ÷ 60 ≈ 5.33 s, 340 ÷ 60 ≈ 5.67 s.

### Lightning

The first warning starts at the listed tick. Each hazard then repeats warning → active → quiet. The active interval excludes the end tick. X and Y are the edges of the danger zone.

| Zone | X | Y | First warning | First active | Cycle in ticks |
| --- | --- | --- | --- | --- | --- |
| H1 | 1668–1690 | 0–230 | 0 | 50–90 | 50 + 40 + 110 = 200 |
| H2 | 2604–2626 | 0–600 | 40 | 90–130 | 50 + 40 + 120 = 210 |
| H3 | 3358–3380 | 0–600 | 90 | 140–180 | 50 + 40 + 120 = 210 |

At 60 ticks per second, 200 ÷ 60 ≈ 3.33 s, 210 ÷ 60 = 3.5 s. An unprotected hit costs one heart.

## Pickups

**+** Heart · **S** Scroll · **F** Fuel. Hearts restore one missing heart. Collect fuel while airborne. Cells reset when all living players land. Enemy drops vary and are excluded from these fixed positions.

| Item | Center (x, y) |
| --- | --- |
| Jetpack scroll | (200, 524) |
| Fuel cell | (850, 420) |
| Heart | (1370, 280) |
| Heart | (2010, 234) |
| Fuel cell | (2215, 230) |
| Fuel cell | (2620, 235) |
| Fuel cell | (2880, 200) |
| Fuel cell | (3125, 190) |
| Fuel cell | (3370, 200) |
| Fuel cell | (3595, 200) |
| Heart | (3955, 200) |

## Enemy locations

Numbers match the map. Trigger x is the lead player’s minimum progress for that entry. Feet mark the planned location. Gold numbers indicate patrols, with the patrol distance on either side. Slot limits, substitutions, rear attacks and co-op reinforcements can change the encounter. Select an enemy for its moves and counters.

| No. | Foe | Feet (x, y) | Trigger x | Patrol |
| --- | --- | --- | --- | --- |
| 1 | [Tengu](../../art/campaign/tengu/README.md) | (480, 330) | 250 | — |
| 2 | [Guard](../../art/campaign/guard/README.md) | (640, 540) | 440 | — |
| 3 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (850, 380) | 600 | — |
| 4 | [Guard](../../art/campaign/guard/README.md) | (1020, 500) | 800 | — |
| 5 | [Tengu](../../art/campaign/tengu/README.md) | (1060, 380) | 860 | — |
| 6 | [Duelist](../../art/campaign/duelist/README.md) | (1420, 500) | 1180 | — |
| 7 | [Archer](../../art/campaign/archer/README.md) | (1520, 360) | 1230 | — |
| 8 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (1380, 230) | 1235 | — |
| 9 | [Tengu](../../art/campaign/tengu/README.md) | (1560, 200) | 1330 | — |
| 10 | [Guard](../../art/campaign/guard/README.md) | (1850, 320) | 1600 | ±50 |
| 11 | [Archer](../../art/campaign/archer/README.md) | (2005, 250) | 1650 | ±30 |
| 12 | [Duelist](../../art/campaign/duelist/README.md) | (2040, 320) | 1700 | ±40 |
| 13 | [Kite archer](../../art/campaign/kite-archer/README.md) | (2230, 260) | 1960 | — |
| 14 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (2300, 180) | 2020 | — |
| 15 | [Guard](../../art/campaign/guard/README.md) | (2420, 340) | 2100 | — |
| 16 | [Tengu](../../art/campaign/tengu/README.md) | (2745, 200) | 2470 | — |
| 17 | [Kite archer](../../art/campaign/kite-archer/README.md) | (2860, 250) | 2560 | — |
| 18 | [Shield monk](../../art/campaign/shield-monk/README.md) | (2750, 310) | 2570 | — |
| 19 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (3000, 150) | 2720 | — |
| 20 | [Archer](../../art/campaign/archer/README.md) | (3010, 250) | 2760 | — |
| 21 | [Tengu](../../art/campaign/tengu/README.md) | (3240, 220) | 2960 | — |
| 22 | [Star thrower](../../art/campaign/star-thrower/README.md) | (3270, 330) | 3020 | — |
| 23 | [Kite archer](../../art/campaign/kite-archer/README.md) | (3400, 220) | 3150 | — |
| 24 | [Duelist](../../art/campaign/duelist/README.md) | (3500, 260) | 3230 | — |
| 25 | [Tengu](../../art/campaign/tengu/README.md) | (3560, 150) | 3300 | — |
| 26 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (3800, 180) | 3480 | — |
| 27 | [Oni captain](../../art/campaign/oni-captain/README.md) | (3850, 330) | 3560 | — |
| 28 | [Tengu](../../art/campaign/tengu/README.md) | (3950, 150) | 3640 | — |
| 29 | [Shield monk](../../art/campaign/shield-monk/README.md) | (3990, 330) | 3700 | — |
| 30 | [Kite archer](../../art/campaign/kite-archer/README.md) | (4080, 300) | 3760 | — |
| 31 | [Duelist](../../art/campaign/duelist/README.md) | (4050, 330) | 3800 | — |

## Cover and ambushes

Crouch in grass or thickets to hide. Grass never holds a foe. The other diamonds mark potential hiding places, rerolled after a wipe. Canopies can hide a plunging Ambusher.

| Marker | Locations (x, y) |
| --- | --- |
| T · Thicket | (620, 540) · (1360, 500) · (2520, 340) · (3050, 250) · (3530, 260) · (4000, 330) |
| C · Canopy | (1070, 390) · (3790, 180) |
| H · Heap | (700, 540) · (1240, 500) · (2790, 310) · (3205, 330) · (3880, 330) |
| P · Post | (310, 540) · (1000, 500) · (1580, 500) · (2350, 340) · (2970, 250) · (3300, 330) · (3670, 330) |
| G · Grass | (1745, 320) · (1830, 320) · (1930, 320) · (2075, 320) |

[Checkpoint and pickup rules](../atlas.md#campaign) · [Enemy roster](../../guide.md#campaign-enemies-and-bosses)
