---
type: Reference
title: "Generated arenas"
description: "Full maps for IDs 16 through 254, with spawn pools, weapon returns, timing and strategies."
tags: [game, maps]
sources:
  - id: openwiki-source-235b16422c9c323d932cb96d
    resource: repo://sim/arena.blood
  - id: openwiki-source-87cd461bb819b2daf28bb2be
    resource: repo://sim/arenas.blood
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
generated: { by: "codex", at: "2027-01-01T01:31:34.443Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T01:31:34.443Z
---

# Generated arenas

[![Generated arena 112 at tick zero](../art/generated-112-layout.webp)](https://jace4711.github.io/delta-blade-2701/art/#generated)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/#generated) · [Drawing code](../../../game/scenery.blood)

Choose **Generated maps** in the arena menu. The game draws from 239 small layouts. The IDs below are reference numbers for matching terrain. The game chooses the layout for you.

[Interactive atlas](../atlas.html) · [Map key](../atlas.md#reading-a-map) · [Named arenas](../atlas.md#multiplayer)

**Out of date:** 84 of these maps have portals now, which the plates do not show yet. Those pits lead back to the top instead of destroying you, and some maps with a whole floor have openings in both walls and a pillar in the middle. `gates` in [sim/arenas.blood](../../../sim/arenas.blood) says which.

## Find your map

Start with the top feature. Each plate has up to 16 complete maps in ID order, read left to right and then down. The three plates in a group place the middle tier near the walls, partway in or together in the center.

**Number key.** Let k = ID − 16. The floor changes every map, low shelves every four, middle shelves every 16 and the feature every 48. There are 4 × 4 × 3 × 5 = 240 combinations. The exclusive upper bound of 255 leaves 255 − 16 = 239 layouts. The last plate ends at 254.

## Spawn and pickup key

All maps are 640 × 360 units. Starts 1 and 2 are (60, 328) and (580, 328). Starts 3 and 4 use the middle tier at y = 184. Starts 5 and 6 use the low tier at y = 256. Starts 7 and 8 are (150, 328) and (490, 328). Each pair faces inward. Up to four fighters draw from starts 1–4. Larger groups draw from all eight.

A, B and C mark sword returns at starts 3, 4 and 5 respectively. Lost swords return after 180 ÷ 60 = 3 seconds. There are no checkpoint gates, fixed enemies or consumables. Watch the red bottom edge for pits.

| Floor in each group of four | Openings on the bottom | Tactic |
| --- | --- | --- |
| First | None | Use the floor for long throws. |
| Second | 170–240 and 400–470 | Hold the wide middle island. |
| Third | 250–390 | Leave fuel to cross the central gap. |
| Fourth | 190–270 and 370–450 | Do not get pinned on the narrow island. |

| Tier | Left platform x range | Left start x | Right start x |
| --- | --- | --- | --- |
| Low 1 | 92–212 | 152 | 488 |
| Low 2 | 12–108 | 60 | 580 |
| Low 3 | 230–320 | 270 | 370 |
| Low 4 | 150–230 | 190 | 450 |
| Middle 1 | 12–108 | 60 | 580 |
| Middle 2 | 130–230 | 180 | 460 |
| Middle 3 | 220–320 | 270 | 370 |

Right shelves mirror left shelves across x = 320. Each tier rises 72 units.

## Center crown · 16–63

Take the fixed ledge at x = 270–370, y = 112. Watch both approaches before diving.

### Outer middle tier · 16–31

[Open maps 16–31 at full size](set-16.svg)

![Center crown layouts 16 through 31](set-16.svg)

### Inset middle tier · 32–47

[Open maps 32–47 at full size](set-32.svg)

![Center crown layouts 32 through 47](set-32.svg)

### Central middle tier · 48–63

[Open maps 48–63 at full size](set-48.svg)

![Center crown layouts 48 through 63](set-48.svg)

## Moving tram · 64–111

Board the tram at an end stop. A rival below can punish a missed landing.

### Moving platforms

Positions use the top left corner. The deck starts at A, travels to B, pauses, returns and pauses again. Times are simulation ticks.

| Deck | Size | A → B | Trip | Rest at each end | Full cycle |
| --- | --- | --- | --- | --- | --- |
| M1 | 60 × 12 | (130, 112) → (450, 112) | 200 | 30 | 2 × (200 + 30) = 460 ticks |

At 60 ticks per second, 460 ÷ 60 ≈ 7.67 s.

### Outer middle tier · 64–79

[Open maps 64–79 at full size](set-64.svg)

![Moving tram layouts 64 through 79](set-64.svg)

### Inset middle tier · 80–95

[Open maps 80–95 at full size](set-80.svg)

![Moving tram layouts 80 through 95](set-80.svg)

### Central middle tier · 96–111

[Open maps 96–111 at full size](set-96.svg)

![Moving tram layouts 96 through 111](set-96.svg)

## Single beam · 112–159

Leave the center stripe before it fires. Cross from a side shelf during quiet.

### Beams

The first warning starts at the listed tick. Each hazard then repeats warning → active → quiet. The active interval excludes the end tick. X and Y are the edges of the danger zone.

| Zone | X | Y | First warning | First active | Cycle in ticks |
| --- | --- | --- | --- | --- | --- |
| H1 | 305–335 | 0–328 | 200 | 290–350 | 90 + 60 + 300 = 450 |

At 60 ticks per second, 450 ÷ 60 = 7.5 s. An active beam can eliminate a fighter even at full health.

### Outer middle tier · 112–127

[Open maps 112–127 at full size](set-112.svg)

![Single beam layouts 112 through 127](set-112.svg)

### Inset middle tier · 128–143

[Open maps 128–143 at full size](set-128.svg)

![Single beam layouts 128 through 143](set-128.svg)

### Central middle tier · 144–159

[Open maps 144–159 at full size](set-144.svg)

![Single beam layouts 144 through 159](set-144.svg)

## Twin beams · 160–207

The second beam starts 240 ÷ 60 = 4 seconds after the first. Cross behind one pulse and wait between the stripes.

### Beams

The first warning starts at the listed tick. Each hazard then repeats warning → active → quiet. The active interval excludes the end tick. X and Y are the edges of the danger zone.

| Zone | X | Y | First warning | First active | Cycle in ticks |
| --- | --- | --- | --- | --- | --- |
| H1 | 210–240 | 0–328 | 150 | 240–300 | 90 + 60 + 330 = 480 |
| H2 | 400–430 | 0–328 | 390 | 480–540 | 90 + 60 + 330 = 480 |

At 60 ticks per second, 480 ÷ 60 = 8 s. An active beam can eliminate a fighter even at full health.

### Outer middle tier · 160–175

[Open maps 160–175 at full size](set-160.svg)

![Twin beams layouts 160 through 175](set-160.svg)

### Inset middle tier · 176–191

[Open maps 176–191 at full size](set-176.svg)

![Twin beams layouts 176 through 191](set-176.svg)

### Central middle tier · 192–207

[Open maps 192–207 at full size](set-192.svg)

![Twin beams layouts 192 through 207](set-192.svg)

## High pair · 208–254

The fixed shelves span x = 90–170 and 470–550 at y = 112. Throw across the gap or drop to the middle tier.

### Outer middle tier · 208–223

[Open maps 208–223 at full size](set-208.svg)

![High pair layouts 208 through 223](set-208.svg)

### Inset middle tier · 224–239

[Open maps 224–239 at full size](set-224.svg)

![High pair layouts 224 through 239](set-224.svg)

### Central middle tier · 240–254

[Open maps 240–254 at full size](set-240.svg)

![High pair layouts 240 through 254](set-240.svg)
