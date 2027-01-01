---
type: Reference
title: "Last Strike map atlas"
description: "Full maps, route guides, enemy locations and timing for campaign and multiplayer."
tags: [game, maps]
sources:
  - id: openwiki-source-235b16422c9c323d932cb96d
    resource: repo://sim/arena.blood
  - id: openwiki-source-87cd461bb819b2daf28bb2be
    resource: repo://sim/arenas.blood
  - id: openwiki-source-2a927ab423cdaa0ffd6f1fbb
    resource: repo://sim/levels.blood
  - id: openwiki-source-da147929d89b65e96b326eaf
    resource: repo://sim/quest.blood
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
generated: { by: "codex", at: "2027-01-01T01:31:34.443Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T01:31:34.443Z
---

# Last Strike map atlas

[![Sakura Valley opening scene](art/sakura-valley-battle-scale.webp)](https://jace4711.github.io/delta-blade-2701/art/)

[Open the environment art gallery ↗](https://jace4711.github.io/delta-blade-2701/art/) · Compare backdrops with staged encounters, checkpoint lighting and hazard states. The gallery links to the drawing code.

Pick a map below for a printable diagram and a route guide. [Watch the moving platforms and hazards online](https://jace4711.github.io/delta-blade-2701/art/atlas.html) or [download the interactive atlas](atlas.html) for offline use. On GitHub, choose **Download raw file** and open the saved HTML in a browser.

Choose a layout, zoom in and switch off layers to see the footing under a crowded fight. Press **Play** or drag the clock through the first 3,600 ticks (3,600 ÷ 60 = 60 seconds). Only platforms and hazards animate. **Reset** returns to the opening positions.

## Campaign

| Level | Route | Enemy entries | Placed pickups |
| --- | --- | --- | --- |
| 1 | [Sakura Valley](campaign/sakura-valley.md) · Learn the plunge beyond C1 | 16 | 4 |
| 2 | [Lantern Rooftops](campaign/lantern-rooftops.md) · Throw across the roofs | 19 | 4 |
| 3 | [Moonlit Shrine](campaign/moonlit-shrine.md) · Ride the moving platform | 20 | 5 |
| 4 | [Sky Castle](campaign/sky-castle.md) · Chain fuel cells between lightning strikes | 31 | 11 |
| 5 | [Ember Forge](campaign/ember-forge.md) · Cross the furnace between jets | 30 | 6 |
| 6 | [Iron Colossus](campaign/iron-colossus.md) · Climb to the Iron Shogun | 24 | 8 |

Read each route from **IN** through **C1** and **C2** to **OUT**. Crossing a checkpoint brings back a fallen partner. After a wipe, use the last checkpoint and check cover again. A new ambush may be waiting. At the exit, finish alerted enemies and queued encounters. You can sneak past unaware patrols.

Use the numbered tables to plan around the player's trigger position and the enemy's starting position. The two can be far apart. The tables list scheduled enemies and fixed items. Reinforcements, hidden enemies and drops can vary. See [campaign rules](../guide.md#campaign) and [enemy moves and counters](../guide.md#campaign-enemies-and-bosses).

## Multiplayer

| Arena | Where to fight |
| --- | --- |
| [Foundry](arenas/foundry.md) | Hold the center shelf over the long floor. |
| [Skybridge](arenas/skybridge.md) | Use the bridges over the two gaps. |
| [Clockwork](arenas/clockwork.md) | Meet the low shuttle or take a side lift. |
| [Reactor](arenas/reactor.md) | Move between the side beams and the center. |
| [Depot](arenas/depot.md) | Change elevation to break a thrower's line of sight. |
| [Skyline](arenas/skyline.md) | Use the trams to cross the breaks in the floor. |
| [Core](arenas/core.md) | Follow the pulses through five beams. |
| [Generated arenas](arenas/generated-arenas.md) | Match the center feature, shelves and floor to one of 239 layouts. |

Opponents draw from the same numbered starts as you. On small maps, violet starts join the pool at five fighters. Large maps use all eight positions even in a duel. Look for **A**, **B** and **C** when a lost sword returns. Multiplayer has no checkpoint gates, scheduled enemies or campaign pickups.

## Reading a map

Coordinates are game units from the upper left. Move right to increase x and down to increase y. Grid lines are 100 units apart. Follow a numbered marker's line to its exact point. Starts and enemies use feet, items use centers and rectangular platforms and hazards use their upper left corners.

| Symbol | Meaning |
| --- | --- |
| Pale edge on slate | Solid terrain. Red along the bottom marks a fall through open space. |
| **M** and dashed track | Moving deck and both end positions. Static maps show the start. |
| **H** and shaded strip | Hazard footprint. Static red shows the entire danger zone. On the clock, gray means quiet, gold warns and red deals damage. |
| Rose or gold number | Campaign enemy entry. Gold marks a patrol. |
| **T**, **C**, **H**, **P** diamonds | Thicket, canopy, heap or post. These can conceal enemies. |
| Green **G** diamond | Grass. Crouch here or in a thicket to hide. |
| **+**, **S**, **F** circles | Heart, skill scroll or fuel cell. |
| Blue or violet number | Multiplayer starting position. Gold diamonds mark sword returns. |

For a platform, double the sum of travel time and one pause to get its round trip. For a hazard, add warning, active and quiet times. The first warning offset applies only once. Divide ticks by 60 for seconds.
