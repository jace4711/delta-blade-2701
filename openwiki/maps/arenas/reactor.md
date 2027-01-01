---
type: Reference
title: "Reactor"
description: "Full multiplayer map, starting positions, sword returns, hazards and tactics for Reactor."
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

# Reactor

[![Reactor at battle scale](../art/reactor-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#reactor)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#reactor) · [Drawing code](../../../game/scenery.blood)

**640 × 360 units** · Small arena, best for two to four. Supports up to eight fighters.

![Reactor with numbered starting positions and gold sword returns](reactor.svg)

[Full map](reactor.svg) · [Map key](../atlas.md#reading-a-map) · [All arenas](../atlas.md#multiplayer)

## Strategy

The two side beams fire together. Move inward before they go live, then leave the center when its warning starts.

The upper center ledge straddles H3. Its ends are outside the stripe, so move sideways instead of trying to jump over a full-height beam.

Return C sits inside the center beam. Wait for it to shut off before collecting a sword there. In teams, split between opposite safe lanes.

## Terrain and hazards

The bottom is continuous.  No moving platforms.

### Beams

The first warning starts at the listed tick. Each hazard then repeats warning → active → quiet. The active interval excludes the end tick. X and Y are the edges of the danger zone.

| Zone | X | Y | First warning | First active | Cycle in ticks |
| --- | --- | --- | --- | --- | --- |
| H1 | 142–174 | 0–328 | 120 | 210–270 | 90 + 60 + 240 = 390 |
| H2 | 466–498 | 0–328 | 120 | 210–270 | 90 + 60 + 240 = 390 |
| H3 | 304–336 | 0–328 | 315 | 405–465 | 90 + 60 + 240 = 390 |

At 60 ticks per second, 390 ÷ 60 = 6.5 s. An active beam can eliminate a fighter even at full health.

## Spawns and sword recovery

Opponents use the same starting pool as you. The numbers are positions, not player slots. Starts shuffle each round. With up to four fighters, only 1–4 are eligible. With five or more, all eight enter the pool.

| Start | Feet (x, y) | Facing |
| --- | --- | --- |
| 1 | (60, 328) | Right |
| 2 | (580, 328) | Left |
| 3 | (60, 248) | Right |
| 4 | (580, 248) | Left |
| 5 | (186, 168) | Right |
| 6 | (454, 168) | Left |
| 7 | (250, 248) | Right |
| 8 | (390, 248) | Left |

**Lost sword returns** · A (252, 248) · B (388, 248) · C (320, 328). A lost sword returns to one of these points after 180 ÷ 60 = 3 seconds. A weapon lying on the ground can be picked up directly.

There are no campaign checkpoints, consumables or scheduled enemies. In deathmatch, respawns favor the start farthest from its nearest living opponent. [Match rules](../../guide.md#play)
