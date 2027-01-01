---
type: Reference
title: "Ember Forge"
description: "Full route, hazards, checkpoints, pickup coordinates and enemy locations for campaign level 5."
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

# Ember Forge

[![Ember Forge at battle scale](../art/ember-forge-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#ember-forge)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#ember-forge) · [Drawing code](../../../game/land.blood)

**Level 5** · 4,200 × 360 units · 30 scheduled encounters · 6 placed pickups

![Ember Forge from the starting gate through both checkpoints to the exit](ember-forge.svg)

[Open full map](ember-forge.svg) · [Map key](../atlas.md#reading-a-map) · [All levels](../atlas.md#campaign)

## Route and checkpoints

| Start | C1 | C2 | Exit |
| --- | --- | --- | --- |
| (60, 312) | (1240, 300) | (2760, 300) | (4130, 312) |

Reach the gate’s x coordinate to activate it. The two middle gates save progress and revive fallen partners. The exit waits for active enemies and pending encounters. Unalerted patrols and hidden foes can be bypassed.

### Start to C1

Deal with the Smith below the first heart before boarding the shuttle. Ride across the 310-unit gap to the ledge before C1.

![Ember Forge route from Start to C1](ember-forge-1.svg)

### C1 to C2

Wait for the first fire jet to shut off, then pass the Smith at x = 1520. Use the raised shelves over the patrols before the gap at x = 2480.

![Ember Forge route from C1 to C2](ember-forge-2.svg)

### C2 to Exit

Follow the fuel at (2590, 225) to C2. Cross each remaining jet separately. Cut the ground waves from the final Smiths so you can save a jump for the Lancer.

![Ember Forge route from C2 to Exit](ember-forge-3.svg)

## Terrain and hazards

Bottom openings at x = 480–550, 850–1160, 1580–1650, 1890–1960, 2480–2700, 3120–3190, 3410–3480. Platforms can span the openings. A fall costs one heart and returns you to the last secure footing if you survive.

### Moving platforms

Positions use the top left corner. The deck starts at A, travels to B, pauses, returns and pauses again. Times are simulation ticks.

| Deck | Size | A → B | Trip | Rest at each end | Full cycle |
| --- | --- | --- | --- | --- | --- |
| M1 | 80 × 12 | (860, 300) → (1070, 300) | 120 | 40 | 2 × (120 + 40) = 320 ticks |

At 60 ticks per second, 320 ÷ 60 ≈ 5.33 s.

### Fire jets

The first warning starts at the listed tick. Each hazard then repeats warning → active → quiet. The active interval excludes the end tick. X and Y are the edges of the danger zone.

| Zone | X | Y | First warning | First active | Cycle in ticks |
| --- | --- | --- | --- | --- | --- |
| H1 | 1420–1446 | 0–300 | 0 | 60–100 | 60 + 40 + 150 = 250 |
| H2 | 2948–2974 | 0–300 | 60 | 120–160 | 60 + 40 + 150 = 250 |
| H3 | 3686–3704 | 0–312 | 30 | 90–130 | 60 + 40 + 170 = 270 |

At 60 ticks per second, 250 ÷ 60 ≈ 4.17 s, 270 ÷ 60 = 4.5 s. An unprotected hit costs one heart.

## Pickups

**+** Heart · **S** Scroll · **F** Fuel. Hearts restore one missing heart. Collect fuel while airborne. Cells reset when all living players land. Enemy drops vary and are excluded from these fixed positions.

| Item | Center (x, y) |
| --- | --- |
| Heart | (755, 180) |
| Heart | (1765, 208) |
| Heart | (2225, 180) |
| Fuel cell | (2590, 225) |
| Heart | (3295, 214) |
| Heart | (3780, 190) |

## Enemy locations

Numbers match the map. Trigger x is the lead player’s minimum progress for that entry. Feet mark the planned location. Gold numbers indicate patrols, with the patrol distance on either side. Slot limits, substitutions, rear attacks and co-op reinforcements can change the encounter. Select an enemy for its moves and counters.

| No. | Foe | Feet (x, y) | Trigger x | Patrol |
| --- | --- | --- | --- | --- |
| 1 | [Guard](../../art/campaign/guard/README.md) | (420, 312) | 170 | — |
| 2 | [Smith](../../art/campaign/smith/README.md) | (720, 300) | 470 | — |
| 3 | [Guard](../../art/campaign/guard/README.md) | (790, 300) | 540 | — |
| 4 | [Archer](../../art/campaign/archer/README.md) | (760, 194) | 570 | — |
| 5 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (1130, 190) | 880 | — |
| 6 | [Duelist](../../art/campaign/duelist/README.md) | (1225, 300) | 1000 | — |
| 7 | [Smith](../../art/campaign/smith/README.md) | (1520, 300) | 1260 | — |
| 8 | [Archer](../../art/campaign/archer/README.md) | (1520, 246) | 1270 | — |
| 9 | [Lancer](../../art/campaign/lancer/README.md) | (1760, 276) | 1450 | — |
| 10 | [Tengu](../../art/campaign/tengu/README.md) | (1820, 150) | 1520 | — |
| 11 | [Guard](../../art/campaign/guard/README.md) | (2060, 300) | 1720 | ±50 |
| 12 | [Archer](../../art/campaign/archer/README.md) | (2220, 194) | 1820 | ±35 |
| 13 | [Shield monk](../../art/campaign/shield-monk/README.md) | (2300, 300) | 1860 | ±50 |
| 14 | [Duelist](../../art/campaign/duelist/README.md) | (2420, 300) | 1960 | ±35 |
| 15 | [Lantern ghost](../../art/campaign/lantern-ghost/README.md) | (2590, 150) | 2260 | — |
| 16 | [Lancer](../../art/campaign/lancer/README.md) | (2735, 300) | 2420 | — |
| 17 | [Smith](../../art/campaign/smith/README.md) | (3060, 300) | 2790 | — |
| 18 | [Star thrower](../../art/campaign/star-thrower/README.md) | (3055, 246) | 2800 | — |
| 19 | [Tengu](../../art/campaign/tengu/README.md) | (3100, 150) | 2860 | — |
| 20 | [Oni captain](../../art/campaign/oni-captain/README.md) | (3330, 282) | 3020 | — |
| 21 | [Kite archer](../../art/campaign/kite-archer/README.md) | (3440, 220) | 3100 | — |
| 22 | [Guard](../../art/campaign/guard/README.md) | (3530, 312) | 3250 | — |
| 23 | [Smith](../../art/campaign/smith/README.md) | (3640, 312) | 3330 | — |
| 24 | [Star thrower](../../art/campaign/star-thrower/README.md) | (3610, 256) | 3340 | — |
| 25 | [Duelist](../../art/campaign/duelist/README.md) | (3800, 312) | 3460 | — |
| 26 | [Archer](../../art/campaign/archer/README.md) | (3780, 204) | 3500 | — |
| 27 | [Tengu](../../art/campaign/tengu/README.md) | (3900, 150) | 3560 | — |
| 28 | [Oni captain](../../art/campaign/oni-captain/README.md) | (3950, 312) | 3640 | — |
| 29 | [Smith](../../art/campaign/smith/README.md) | (4040, 312) | 3720 | — |
| 30 | [Lancer](../../art/campaign/lancer/README.md) | (4060, 312) | 3780 | — |

## Cover and ambushes

Crouch in grass or thickets to hide. Grass never holds a foe. The other diamonds mark potential hiding places, rerolled after a wipe. Canopies can hide a plunging Ambusher.

| Marker | Locations (x, y) |
| --- | --- |
| T · Thicket | (440, 312) · (1180, 300) · (1555, 300) · (2840, 300) · (3095, 300) · (3510, 312) · (4000, 312) |
| C · Canopy | (660, 110) · (1765, 110) · (2900, 110) · (3615, 110) · (3950, 110) |
| H · Heap | (830, 300) · (1370, 300) · (1670, 276) · (3000, 300) · (3380, 282) · (3730, 312) |
| P · Post | (310, 312) · (580, 300) · (1470, 300) · (1870, 276) · (2720, 300) · (3215, 282) · (3860, 312) |
| G · Grass | (1990, 300) · (2110, 300) · (2210, 300) · (2375, 300) |

[Checkpoint and pickup rules](../atlas.md#campaign) · [Enemy roster](../../guide.md#campaign-enemies-and-bosses)
