---
type: Reference
title: "Campaign enemy — Shield monk"
description: "Recognize the Shield monk, read its warning, and practice counters with battle art and animated poses."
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

# Shield monk

The green horns frame the helmet. A tall green shield with a gold diamond covers the front, and the short blade reaches past it when the monk swings.

![Shield monk approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 2–6 | 3 | 3 | Lantern Rooftops |

A monk can also accompany a Star thrower in co-op. Separate them so the stars do not arrive while you are dealing with the shield.

## Battle

![Shield monk attacking blue Kitsune in a staged Lantern Rooftops encounter](battle.png)

A frontal slash can provoke a reply. Wait for the shield to drop with the swing, block with Attack, then cut again. A single clean slash from behind also deals all 3 health.

## Moves and reactions

The shield stays up through the warning while the monk is free to guard. During the strike or stagger it comes down. A plunge bypasses the frontal guard once you have learned it.

![Shield monk motion studies showing approach, warning, shield strike, stagger](moves.gif)

**Reading the warning.** In Lantern Rooftops, a regular attack starts with 24 × 96% rounded down to 23 ticks, plus 0–12 random ticks. At 60 ticks per second, 23–35 ticks last about 0.38–0.58 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show approach, warning, shield strike, stagger. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Star thrower](../star-thrower/README.md)
