---
type: Reference
title: "Campaign enemy — Lantern ghost"
description: "Recognize the Lantern ghost, read its warning, and practice counters with battle art and animated poses."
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

# Lantern ghost

One eye, paper ribs and a long red tongue distinguish the floating lantern from the scenery. The body changes from orange to pale yellow while it prepares a fire drop.

![Lantern ghost approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 4–6 | 2 | 2 | Sky Castle |

The ghost tries to hover above your route. It starts a warning when you are more than 40 units below it and less than 30 units away horizontally. A Tengu can join it in co-op.

## Battle

![Lantern ghost attacking blue Kitsune in a staged Sky Castle encounter](battle.png)

Keep moving past the eye when the paper brightens. The fire can drift slightly toward you as it falls. Step clear, then rise alongside with the jetpack and slash. Two shuriken also deal its 2 health.

## Moves and reactions

Watch the color change in the warning loop and the fireball separating from the tongue in the next row. The ghost climbs and descends to follow you. Avoid hovering directly underneath it.

![Lantern ghost motion studies showing hover, warning, fire drop, rise](moves.gif)

**Reading the warning.** In Sky Castle, a regular fire drop starts with 22 × 84% rounded down to 18 ticks, plus 0–12 random ticks. At 60 ticks per second, 18–30 ticks last about 0.30–0.50 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show hover, warning, fire drop, rise. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Tengu](../tengu/README.md)
