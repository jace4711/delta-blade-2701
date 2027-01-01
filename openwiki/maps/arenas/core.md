---
type: Reference
title: "Core"
description: "Full multiplayer map, starting positions, sword returns, hazards and tactics for Core."
tags: [game, maps]
sources:
  - id: openwiki-source-235b16422c9c323d932cb96d
    resource: repo://sim/arena.blood
  - id: openwiki-source-87cd461bb819b2daf28bb2be
    resource: repo://sim/arenas.blood
  - id: openwiki-source-cdb4ad49dad95967ca27867e
    resource: repo://sim/step.blood
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
generated: { by: "codex", at: "2027-01-01T01:31:34.443Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T01:31:34.443Z
---

# Core

[![Core at battle scale](../art/core-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#core)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#core) · [Drawing code](../../../game/scenery.blood)

**864 × 486 units** · Large arena, built for bigger groups. Supports up to eight fighters.

![Core with numbered starting positions and gold sword returns](core.svg)

[Full map](core.svg) · [Map key](../atlas.md#reading-a-map) · [All arenas](../atlas.md#multiplayer)

## Strategy

Read three beats across five beams. The outer pair fires first, then the center, then the inner pair. Cross immediately behind each pulse.

The y = 178 ledges overlap the inner beams. Step off those stripes before the last beat. The outer lanes are clear during that beat.

Use the gaps between the center and inner beams for sword recovery. Return A is at x = 395, just left of the center stripe.

## Terrain and hazards

The bottom is continuous.  No moving platforms.

### Beams

The first warning starts at the listed tick. Each hazard then repeats warning → active → quiet. The active interval excludes the end tick. X and Y are the edges of the danger zone.

| Zone | X | Y | First warning | First active | Cycle in ticks |
| --- | --- | --- | --- | --- | --- |
| H1 | 130–160 | 0–454 | 150 | 240–300 | 90 + 60 + 330 = 480 |
| H2 | 704–734 | 0–454 | 150 | 240–300 | 90 + 60 + 330 = 480 |
| H3 | 417–447 | 0–454 | 310 | 400–460 | 90 + 60 + 330 = 480 |
| H4 | 318–348 | 0–454 | 470 | 560–620 | 90 + 60 + 330 = 480 |
| H5 | 516–546 | 0–454 | 470 | 560–620 | 90 + 60 + 330 = 480 |

At 60 ticks per second, 480 ÷ 60 = 8 s. An active beam can eliminate a fighter even at full health.

## Spawns and sword recovery

Opponents use the same starting pool as you. The numbers are positions, not player slots. Starts shuffle each round. All eight positions enter the pool even in a duel.

| Start | Feet (x, y) | Facing |
| --- | --- | --- |
| 1 | (50, 454) | Right |
| 2 | (814, 454) | Left |
| 3 | (50, 386) | Right |
| 4 | (814, 386) | Left |
| 5 | (235, 454) | Right |
| 6 | (629, 454) | Left |
| 7 | (50, 248) | Right |
| 8 | (814, 248) | Left |

**Lost sword returns** · A (395, 386) · B (240, 386) · C (624, 386). A lost sword returns to one of these points after 180 ÷ 60 = 3 seconds. A weapon lying on the ground can be picked up directly.

There are no campaign checkpoints, consumables or scheduled enemies. In deathmatch, respawns favor the start farthest from its nearest living opponent. [Match rules](../../guide.md#play)
