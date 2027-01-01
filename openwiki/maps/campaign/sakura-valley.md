---
type: Reference
title: "Sakura Valley"
description: "Full route, hazards, checkpoints, pickup coordinates and enemy locations for campaign level 1."
tags: [game, maps]
sources:
  - id: openwiki-source-2a927ab423cdaa0ffd6f1fbb
    resource: repo://sim/levels.blood
  - id: openwiki-source-da147929d89b65e96b326eaf
    resource: repo://sim/quest.blood
generated: { by: "codex", at: "2027-01-01T01:31:34.443Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T01:31:34.443Z
---

# Sakura Valley

[![Sakura Valley at battle scale](../art/sakura-valley-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#sakura-valley)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#sakura-valley) · [Drawing code](../../../game/land.blood)

**Level 1** · 3,400 × 360 units · 16 scheduled encounters · 4 placed pickups

![Sakura Valley from the starting gate through both checkpoints to the exit](sakura-valley.svg)

[Open full map](sakura-valley.svg) · [Map key](../atlas.md#reading-a-map) · [All levels](../atlas.md#campaign)

> **Out of date.** On 2027-01-01 this level was shortened to 1,900 units with 8 scheduled encounters. The maps, coordinates and tables on this page still show the old layout. `sim/levels.blood` has the new one.

## Route and checkpoints

| Start | C1 | C2 | Exit |
| --- | --- | --- | --- |
| (60, 312) | (1170, 284) | (2130, 296) | (3345, 312) |

Reach the gate’s x coordinate to activate it. The two middle gates save progress and revive fallen partners. The exit waits for active enemies and pending encounters. Unalerted patrols and hidden foes can be bypassed.

### Start to C1

Cross the first gap at x = 560 and use the short steps to reach C1. Take the plunge scroll just beyond it at (1350, 296).

![Sakura Valley route from Start to C1](sakura-valley-1.svg)

### C1 to C2

Crouch in the grass near x = 1435 before the two stacked patrols. Save the heart above them for the return path if you are already full.

![Sakura Valley route from C1 to C2](sakura-valley-2.svg)

### C2 to Exit

Meet the Duelist before C2 on solid ground. Beyond the last pit at x = 2300, watch for the Lancer at x = 2860 and a final Duelist near the exit.

![Sakura Valley route from C2 to Exit](sakura-valley-3.svg)

## Terrain and hazards

Bottom openings at x = 560–630, 1640–1710, 1960–2030, 2230–2300. Platforms can span the openings. A fall costs one heart and returns you to the last secure footing if you survive. No timed damage zones. No moving platforms.

## Pickups

**+** Heart · **S** Scroll · **F** Fuel. Hearts restore one missing heart. Collect fuel while airborne. Cells reset when all living players land. Enemy drops vary and are excluded from these fixed positions.

| Item | Center (x, y) |
| --- | --- |
| Plunge scroll | (1350, 296) |
| Heart | (1545, 190) |
| Heart | (2595, 190) |
| Heart | (3020, 240) |

## Enemy locations

Numbers match the map. Trigger x is the lead player’s minimum progress for that entry. Feet mark the planned location. Gold numbers indicate patrols, with the patrol distance on either side. Slot limits, substitutions, rear attacks and co-op reinforcements can change the encounter. Select an enemy for its moves and counters.

| No. | Foe | Feet (x, y) | Trigger x | Patrol |
| --- | --- | --- | --- | --- |
| 1 | [Guard](../../art/campaign/guard/README.md) | (520, 312) | 170 | — |
| 2 | [Guard](../../art/campaign/guard/README.md) | (840, 312) | 470 | — |
| 3 | [Guard](../../art/campaign/guard/README.md) | (950, 202) | 600 | — |
| 4 | [Guard](../../art/campaign/guard/README.md) | (1000, 312) | 640 | — |
| 5 | [Guard](../../art/campaign/guard/README.md) | (1530, 312) | 1175 | ±70 |
| 6 | [Guard](../../art/campaign/guard/README.md) | (1550, 204) | 1190 | ±35 |
| 7 | [Guard](../../art/campaign/guard/README.md) | (1840, 312) | 1450 | ±60 |
| 8 | [Duelist](../../art/campaign/duelist/README.md) | (2085, 296) | 1700 | — |
| 9 | [Guard](../../art/campaign/guard/README.md) | (2480, 312) | 2140 | — |
| 10 | [Guard](../../art/campaign/guard/README.md) | (2590, 204) | 2220 | — |
| 11 | [Guard](../../art/campaign/guard/README.md) | (2700, 312) | 2360 | — |
| 12 | [Lancer](../../art/campaign/lancer/README.md) | (2860, 312) | 2500 | — |
| 13 | [Guard](../../art/campaign/guard/README.md) | (3000, 254) | 2640 | — |
| 14 | [Guard](../../art/campaign/guard/README.md) | (3100, 312) | 2760 | — |
| 15 | [Guard](../../art/campaign/guard/README.md) | (3260, 312) | 2900 | — |
| 16 | [Duelist](../../art/campaign/duelist/README.md) | (3290, 312) | 2960 | — |

## Cover and ambushes

Crouch in grass or thickets to hide. Grass never holds a foe. The other diamonds mark potential hiding places, rerolled after a wipe. Canopies can hide a plunging Ambusher.

| Marker | Locations (x, y) |
| --- | --- |
| T · Thicket | (360, 312) · (900, 312) · (2370, 312) · (2650, 312) · (3050, 312) |
| C · Canopy | (470, 110) · (790, 130) · (1165, 110) · (2475, 110) · (2880, 120) · (3160, 110) |
| H · Heap | (700, 312) · (2190, 296) · (2560, 312) · (2930, 312) |
| P · Post | (250, 312) · (1010, 312) · (2070, 296) · (2790, 312) · (3220, 312) |
| G · Grass | (1345, 312) · (1435, 312) · (1610, 312) · (1745, 312) · (1925, 312) |

[Checkpoint and pickup rules](../atlas.md#campaign) · [Enemy roster](../../guide.md#campaign-enemies-and-bosses)
