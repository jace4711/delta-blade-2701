---
type: Reference
title: "Skyline"
description: "Full multiplayer map, starting positions, sword returns, hazards and tactics for Skyline."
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

# Skyline

[![Skyline at battle scale](../art/skyline-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/#skyline)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#skyline) · [Drawing code](../../../game/scenery.blood)

**864 × 486 units** · Large arena, built for bigger groups. Supports up to eight fighters.

![Skyline with numbered starting positions and gold sword returns](skyline.svg)

[Full map](skyline.svg) · [Map key](../atlas.md#reading-a-map) · [All arenas](../atlas.md#multiplayer)

## Strategy

Each side has a 200-unit break in the floor. Take the low trams across or climb the side lifts toward the central roof.

The trams move inward together. From the center island, wait for them to reach their inner stops before leaving for either side.

The crown at (432, 160) has a sword return. Drop via the center shelf at y = 306 to avoid landing between the island and a departing tram.

## Terrain and hazards

Bottom openings at x = 162–362, 502–702. Falling through one eliminates you, even during spawn protection. No timed damage zones.

### Moving platforms

Positions use the top left corner. The deck starts at A, travels to B, pauses, returns and pauses again. Times are simulation ticks.

| Deck | Size | A → B | Trip | Rest at each end | Full cycle |
| --- | --- | --- | --- | --- | --- |
| M1 | 70 × 12 | (172, 442) → (284, 442) | 130 | 30 | 2 × (130 + 30) = 320 ticks |
| M2 | 70 × 12 | (622, 442) → (510, 442) | 130 | 30 | 2 × (130 + 30) = 320 ticks |
| M3 | 54 × 12 | (204, 320) → (204, 190) | 150 | 30 | 2 × (150 + 30) = 360 ticks |
| M4 | 54 × 12 | (606, 190) → (606, 320) | 150 | 30 | 2 × (150 + 30) = 360 ticks |

At 60 ticks per second, 320 ÷ 60 ≈ 5.33 s, 360 ÷ 60 = 6 s.

## Spawns and sword recovery

Opponents use the same starting pool as you. The numbers are positions, not player slots. Starts shuffle each round. All eight positions enter the pool even in a duel.

| Start | Feet (x, y) | Facing |
| --- | --- | --- |
| 1 | (60, 424) | Right |
| 2 | (804, 424) | Left |
| 3 | (50, 300) | Right |
| 4 | (814, 300) | Left |
| 5 | (259, 368) | Right |
| 6 | (605, 368) | Left |
| 7 | (46, 168) | Right |
| 8 | (818, 168) | Left |

**Lost sword returns** · A (432, 160) · B (80, 424) · C (784, 424). A lost sword returns to one of these points after 180 ÷ 60 = 3 seconds. A weapon lying on the ground can be picked up directly.

There are no campaign checkpoints, consumables or scheduled enemies. In deathmatch, respawns favor the start farthest from its nearest living opponent. [Match rules](../../guide.md#play)
