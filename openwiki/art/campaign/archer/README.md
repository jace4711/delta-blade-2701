---
type: Reference
title: "Campaign enemy — Archer"
description: "Recognize the Archer, read its warning, and practice counters with battle art and animated poses."
tags: [game, campaign, art]
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T00:49:53.197Z
sources:
  - id: openwiki-source-708c6480a89ef81fab53a2c5
    resource: repo://game/art.blood
  - id: openwiki-source-c9f6ced0fe511f469050c05f
    resource: repo://game/land.blood
  - id: openwiki-source-920c0a7b9e5d47dbed9cb170
    resource: repo://game/play.blood
  - id: openwiki-source-2a927ab423cdaa0ffd6f1fbb
    resource: repo://sim/levels.blood
  - id: openwiki-source-da147929d89b65e96b326eaf
    resource: repo://sim/quest.blood
  - id: openwiki-source-13987881d311d7955917c862
    resource: repo://sim/rules_tests.blood
  - id: openwiki-source-cdb4ad49dad95967ca27867e
    resource: repo://sim/step.blood
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
generated: { by: "codex", at: "2027-01-01T00:49:53.197Z" }
---

# Archer

A yellow scarf and curved wooden bow distinguish the ground archer. The arrow has a long bright shaft, easy to tell apart from a spinning star.

![Archer approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 2–6 | 1 | 1 | Lantern Rooftops |

Look along the roofs for a clear horizontal line between you and the bow. In co-op, archers can back up a Shield monk, Oni captain or Smith.

## Battle

![Archer attacking blue Kitsune in a staged Lantern Rooftops encounter](battle.png)

Face the shot and slash as the arrow reaches your blade. A returned arrow turns cyan and can beat the archer. If another enemy gets in the way, the arrow can hit it instead.

## Moves and reactions

The archer prefers to shoot across level ground. It backs away when crowded and advances when you move far away. Change height during the draw or close in after release. One shuriken is enough once you have that move.

![Archer motion studies showing approach, warning, arrow, withdraw](moves.gif)

**Reading the warning.** In Lantern Rooftops, a regular shot starts with 34 × 96% rounded down to 32 ticks, plus 0–12 random ticks. At 60 ticks per second, 32–44 ticks last about 0.53–0.73 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show approach, warning, arrow, withdraw. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Kite archer](../kite-archer/README.md)
