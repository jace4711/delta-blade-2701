---
type: Reference
title: "Campaign enemy — Smith"
description: "Recognize the Smith, read its warning, and practice counters with battle art and animated poses."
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

# Smith

A smoking forge rides on the Smith’s back. The hammer rises slowly and glows as the head heats up. Look for a brief tremble at the top of the lift.

![Smith approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 5–6 | 6 | 6 | Ember Forge |

The Smith appears on the forge floor and inside Iron Colossus. In co-op an archer can cover the ground wave with a second attack.

## Battle

![Smith attacking blue Kitsune in a staged Ember Forge encounter](battle.png)

The distance at release decides what happens. At 42 horizontal units or closer, meet the hammer with a slash. Farther away, jump over the wave or cut it. A pit interrupts the wave. A plunge or thrown sword can remove all 6 health at once.

## Moves and reactions

Compare the hammer swing with the low fire-wave pose. Both start with the same lift. If you move away during the warning, be ready for fire even if the Smith began the attack beside you.

![Smith motion studies showing approach, warning, hammer, stagger, fire wave](moves.gif)

**Reading the warning.** In Ember Forge, a regular attack starts with 32 × 82% rounded down to 26 ticks, plus 0–12 random ticks. At 60 ticks per second, 26–38 ticks last about 0.43–0.63 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–5 show approach, warning, hammer, stagger, fire wave. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 5 × 360 = 1,800 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Iron Shogun](../iron-shogun/README.md)
