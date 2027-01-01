---
type: Reference
title: "Clockwork"
description: "Full multiplayer map, starting positions, sword returns, hazards and tactics for Clockwork."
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

# Clockwork

[![Clockwork at battle scale](../art/clockwork-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#clockwork)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#clockwork) · [Drawing code](../../../game/scenery.blood)

**640 × 360 units** · Small arena, best for two to four. Supports up to eight fighters.

![Clockwork with numbered starting positions and gold sword returns](clockwork.svg)

[Full map](clockwork.svg) · [Map key](../atlas.md#reading-a-map) · [All arenas](../atlas.md#multiplayer)

## Strategy

The lower shuttle crosses a 224-unit opening. Wait on a fixed lip until the deck comes close, then ride it across or jump to the high center.

The two side lifts start at opposite heights. Watch the right lift at the opening because start 8 rides it. The left lift comes up as the right one descends.

Use the center perch at (320, 130) to recover a sword. Leave fuel for the return trip if you miss the shuttle.

## Terrain and hazards

Bottom openings at x = 208–432. Falling through one eliminates you, even during spawn protection. No timed damage zones.

### Moving platforms

Positions use the top left corner. The deck starts at A, travels to B, pauses, returns and pauses again. Times are simulation ticks.

| Deck | Size | A → B | Trip | Rest at each end | Full cycle |
| --- | --- | --- | --- | --- | --- |
| M1 | 72 × 12 | (216, 334) → (352, 334) | 150 | 30 | 2 × (150 + 30) = 360 ticks |
| M2 | 72 × 12 | (136, 268) → (136, 168) | 130 | 30 | 2 × (130 + 30) = 320 ticks |
| M3 | 72 × 12 | (432, 168) → (432, 268) | 130 | 30 | 2 × (130 + 30) = 320 ticks |

At 60 ticks per second, 320 ÷ 60 ≈ 5.33 s, 360 ÷ 60 = 6 s.

## Spawns and sword recovery

Opponents use the same starting pool as you. The numbers are positions, not player slots. Starts shuffle each round. With up to four fighters, only 1–4 are eligible. With five or more, all eight enter the pool.

| Start | Feet (x, y) | Facing |
| --- | --- | --- |
| 1 | (80, 328) | Right |
| 2 | (560, 328) | Left |
| 3 | (54, 208) | Right |
| 4 | (586, 208) | Left |
| 5 | (180, 328) | Right |
| 6 | (460, 328) | Left |
| 7 | (320, 130) | Right |
| 8 | (468, 168) | Left |

**Lost sword returns** · A (320, 130) · B (110, 328) · C (530, 328). A lost sword returns to one of these points after 180 ÷ 60 = 3 seconds. A weapon lying on the ground can be picked up directly.

There are no campaign checkpoints, consumables or scheduled enemies. In deathmatch, respawns favor the start farthest from its nearest living opponent. [Match rules](../../guide.md#play)
