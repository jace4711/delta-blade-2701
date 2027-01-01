---
type: Reference
title: "Depot"
description: "Full multiplayer map, starting positions, sword returns, hazards and tactics for Depot."
tags: [game, maps]
sources:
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

# Depot

[![Depot at battle scale](../art/depot-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#depot)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#depot) · [Drawing code](../../../game/scenery.blood)

**864 × 486 units** · Large arena, built for bigger groups. Supports up to eight fighters.

![Depot with numbered starting positions and gold sword returns](depot.svg)

[Full map](depot.svg) · [Map key](../atlas.md#reading-a-map) · [All arenas](../atlas.md#multiplayer)

## Strategy

Use the staggered shelves to change height between throws. The long floor is fast but exposes you to attacks from both sides.

Reach the central shelf at y = 240 by way of the inner steps at y = 312. The two highest inner platforms leave the middle open for a plunge.

All three sword returns are on the y = 382 tier. In teams, hold the middle one while a partner covers a side ladder.

## Terrain and hazards

The bottom is continuous.  No timed damage zones. No moving platforms.

## Spawns and sword recovery

Opponents use the same starting pool as you. The numbers are positions, not player slots. Starts shuffle each round. All eight positions enter the pool even in a duel.

| Start | Feet (x, y) | Facing |
| --- | --- | --- |
| 1 | (50, 454) | Right |
| 2 | (814, 454) | Left |
| 3 | (50, 312) | Right |
| 4 | (814, 312) | Left |
| 5 | (290, 454) | Right |
| 6 | (574, 454) | Left |
| 7 | (50, 168) | Right |
| 8 | (814, 168) | Left |

**Lost sword returns** · A (432, 382) · B (155, 382) · C (709, 382). A lost sword returns to one of these points after 180 ÷ 60 = 3 seconds. A weapon lying on the ground can be picked up directly.

There are no campaign checkpoints, consumables or scheduled enemies. In deathmatch, respawns favor the start farthest from its nearest living opponent. [Match rules](../../guide.md#play)
