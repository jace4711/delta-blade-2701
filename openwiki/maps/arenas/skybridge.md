---
type: Reference
title: "Skybridge"
description: "Full multiplayer map, starting positions, sword returns, hazards and tactics for Skybridge."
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

# Skybridge

[![Skybridge at battle scale](../art/skybridge-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#skybridge)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#skybridge) · [Drawing code](../../../game/scenery.blood)

**640 × 360 units** · Small arena, best for two to four. Supports up to eight fighters.

![Skybridge with numbered starting positions and gold sword returns](skybridge.svg)

[Full map](skybridge.svg) · [Map key](../atlas.md#reading-a-map) · [All arenas](../atlas.md#multiplayer)

## Strategy

Two 90-unit gaps flank the center island. Land on the bridges at y = 226 before you spend your last fuel reaching the crown.

The upright divider at x = 312 splits the bottom island. Use it to break a low throwing lane. Jump before turning to meet a pursuer.

Watch the crown for returning swords. With more than four players, a rival can start on top of the divider, directly below the crown.

## Terrain and hazards

Bottom openings at x = 150–240, 400–490. Falling through one eliminates you, even during spawn protection. No timed damage zones. No moving platforms.

## Spawns and sword recovery

Opponents use the same starting pool as you. The numbers are positions, not player slots. Starts shuffle each round. With up to four fighters, only 1–4 are eligible. With five or more, all eight enter the pool.

| Start | Feet (x, y) | Facing |
| --- | --- | --- |
| 1 | (60, 300) | Right |
| 2 | (580, 300) | Left |
| 3 | (200, 226) | Right |
| 4 | (440, 226) | Left |
| 5 | (245, 312) | Right |
| 6 | (395, 312) | Left |
| 7 | (320, 154) | Right |
| 8 | (320, 256) | Left |

**Lost sword returns** · A (320, 154) · B (90, 300) · C (550, 300). A lost sword returns to one of these points after 180 ÷ 60 = 3 seconds. A weapon lying on the ground can be picked up directly.

There are no campaign checkpoints, consumables or scheduled enemies. In deathmatch, respawns favor the start farthest from its nearest living opponent. [Match rules](../../guide.md#play)
