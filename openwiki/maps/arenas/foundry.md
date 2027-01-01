---
type: Reference
title: "Foundry"
description: "Full multiplayer map, starting positions, sword returns, hazards and tactics for Foundry."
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

# Foundry

[![Foundry at battle scale](../art/foundry-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#foundry)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#foundry) · [Drawing code](../../../game/scenery.blood)

**640 × 360 units** · Small arena, best for two to four. Supports up to eight fighters.

![Foundry with numbered starting positions and gold sword returns](foundry.svg)

[Full map](foundry.svg) · [Map key](../atlas.md#reading-a-map) · [All arenas](../atlas.md#multiplayer)

## Strategy

Take the center shelf at (320, 196) to watch both lower ledges. Drop to the long floor when a rival commits to a jump.

On the ground, throw along the open lane and follow the sword. The side shelves break a long chase into two jumps.

In teams, keep one fighter on a side ledge and one below the center. Cover the three sword returns without stacking both players on one shelf.

## Terrain and hazards

The bottom is continuous.  No timed damage zones. No moving platforms.

## Spawns and sword recovery

Opponents use the same starting pool as you. The numbers are positions, not player slots. Starts shuffle each round. With up to four fighters, only 1–4 are eligible. With five or more, all eight enter the pool.

| Start | Feet (x, y) | Facing |
| --- | --- | --- |
| 1 | (60, 328) | Right |
| 2 | (580, 328) | Left |
| 3 | (60, 176) | Right |
| 4 | (580, 176) | Left |
| 5 | (152, 256) | Right |
| 6 | (488, 256) | Left |
| 7 | (320, 196) | Right |
| 8 | (320, 328) | Left |

**Lost sword returns** · A (320, 196) · B (152, 256) · C (488, 256). A lost sword returns to one of these points after 180 ÷ 60 = 3 seconds. A weapon lying on the ground can be picked up directly.

There are no campaign checkpoints, consumables or scheduled enemies. In deathmatch, respawns favor the start farthest from its nearest living opponent. [Match rules](../../guide.md#play)
