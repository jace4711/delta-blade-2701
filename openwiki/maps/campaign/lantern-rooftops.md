---
type: Reference
title: "Lantern Rooftops"
description: "Full route, hazards, checkpoints, pickup coordinates and enemy locations for campaign level 2."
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

# Lantern Rooftops

[![Lantern Rooftops at battle scale](../art/lantern-rooftops-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#lantern-rooftops)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#lantern-rooftops) · [Drawing code](../../../game/land.blood)

**Level 2** · 3,800 × 360 units · 19 scheduled encounters · 4 placed pickups

![Lantern Rooftops from the starting gate through both checkpoints to the exit](lantern-rooftops.svg)

[Open full map](lantern-rooftops.svg) · [Map key](../atlas.md#reading-a-map) · [All levels](../atlas.md#campaign)

> **Out of date.** On 2027-01-01 this level was shortened to 2,160 units with 10 scheduled encounters. The maps, coordinates and tables on this page still show the old layout. `sim/levels.blood` has the new one.

## Route and checkpoints

| Start | C1 | C2 | Exit |
| --- | --- | --- | --- |
| (60, 312) | (1590, 276) | (2960, 300) | (3740, 312) |

Reach the gate’s x coordinate to activate it. The two middle gates save progress and revive fallen partners. The exit waits for active enemies and pending encounters. Unalerted patrols and hidden foes can be bypassed.

### Start to C1

Take the sword-throw scroll at x = 200. Use the raised roof at x = 820 to line up a throw, but keep your blade for the Lancer before C1.

![Lantern Rooftops route from Start to C1](lantern-rooftops-1.svg)

### C1 to C2

Slip through the grass around x = 1820 and watch the archer above x = 2020. If spotted, return the arrow before jumping to the next roof.

![Lantern Rooftops route from C1 to C2](lantern-rooftops-2.svg)

### C2 to Exit

Use the heart at (2950, 232) near C2 if injured. Clear the last gap at x = 3100 with a sword ready for the Lancer and Duelist.

![Lantern Rooftops route from C2 to Exit](lantern-rooftops-3.svg)

## Terrain and hazards

Bottom openings at x = 420–490, 750–820, 1060–1130, 1430–1500, 1720–1790, 2170–2240, 2460–2530, 2770–2840, 3100–3170. Platforms can span the openings. A fall costs one heart and returns you to the last secure footing if you survive. No timed damage zones. No moving platforms.

## Pickups

**+** Heart · **S** Scroll · **F** Fuel. Hearts restore one missing heart. Collect fuel while airborne. Cells reset when all living players land. Enemy drops vary and are excluded from these fixed positions.

| Item | Center (x, y) |
| --- | --- |
| Sword throw scroll | (200, 296) |
| Heart | (1360, 180) |
| Heart | (2020, 190) |
| Heart | (2950, 232) |

## Enemy locations

Numbers match the map. Trigger x is the lead player’s minimum progress for that entry. Feet mark the planned location. Gold numbers indicate patrols, with the patrol distance on either side. Slot limits, substitutions, rear attacks and co-op reinforcements can change the encounter. Select an enemy for its moves and counters.

| No. | Foe | Feet (x, y) | Trigger x | Patrol |
| --- | --- | --- | --- | --- |
| 1 | [Guard](../../art/campaign/guard/README.md) | (390, 312) | 150 | — |
| 2 | [Guard](../../art/campaign/guard/README.md) | (640, 290) | 290 | — |
| 3 | [Archer](../../art/campaign/archer/README.md) | (945, 212) | 590 | — |
| 4 | [Shield monk](../../art/campaign/shield-monk/README.md) | (1000, 266) | 650 | — |
| 5 | [Lancer](../../art/campaign/lancer/README.md) | (1250, 300) | 900 | — |
| 6 | [Archer](../../art/campaign/archer/README.md) | (1360, 194) | 980 | — |
| 7 | [Shield monk](../../art/campaign/shield-monk/README.md) | (1900, 312) | 1595 | ±60 |
| 8 | [Archer](../../art/campaign/archer/README.md) | (2020, 204) | 1660 | ±30 |
| 9 | [Guard](../../art/campaign/guard/README.md) | (2085, 312) | 1700 | ±45 |
| 10 | [Guard](../../art/campaign/guard/README.md) | (2340, 284) | 1980 | — |
| 11 | [Duelist](../../art/campaign/duelist/README.md) | (2420, 284) | 2030 | — |
| 12 | [Archer](../../art/campaign/archer/README.md) | (2640, 208) | 2280 | — |
| 13 | [Guard](../../art/campaign/guard/README.md) | (2720, 262) | 2400 | — |
| 14 | [Lancer](../../art/campaign/lancer/README.md) | (3310, 312) | 2980 | — |
| 15 | [Shield monk](../../art/campaign/shield-monk/README.md) | (3420, 312) | 3060 | — |
| 16 | [Archer](../../art/campaign/archer/README.md) | (3460, 204) | 3090 | — |
| 17 | [Guard](../../art/campaign/guard/README.md) | (3600, 312) | 3250 | — |
| 18 | [Duelist](../../art/campaign/duelist/README.md) | (3650, 312) | 3260 | — |
| 19 | [Shield monk](../../art/campaign/shield-monk/README.md) | (3700, 312) | 3330 | — |

## Cover and ambushes

Crouch in grass or thickets to hide. Grass never holds a foe. The other diamonds mark potential hiding places, rerolled after a wipe. Canopies can hide a plunging Ambusher.

| Marker | Locations (x, y) |
| --- | --- |
| T · Thicket | (380, 312) · (1395, 300) · (2430, 284) · (3070, 300) · (3640, 312) |
| C · Canopy | (600, 120) · (980, 100) · (1360, 80) · (2560, 90) · (3370, 90) · (3560, 90) |
| H · Heap | (700, 290) · (1030, 266) · (1680, 276) · (2740, 262) · (3490, 312) |
| P · Post | (300, 312) · (860, 266) · (1180, 300) · (1530, 276) · (2270, 284) · (2870, 300) · (3210, 312) |
| G · Grass | (1820, 312) · (1960, 312) · (2145, 312) |

[Checkpoint and pickup rules](../atlas.md#campaign) · [Enemy roster](../../guide.md#campaign-enemies-and-bosses)
