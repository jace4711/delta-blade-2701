---
type: Reference
title: "Campaign enemy — Duelist"
description: "Recognize the Duelist, read its warning, and practice counters with battle art and animated poses."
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

# Duelist

The white scarf and pale armor resemble a Guard’s outline. The difference shows when you swing first. An alert Duelist can turn aside a cut from the front.

![Duelist approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 1–6 | 6 | 6 | Sakura Valley |

Duelists appear in the valley and can hide at ground level from Moonlit Shrine onward. In the final hall, watch for one alongside the Iron Shogun in co-op.

## Battle

![Duelist attacking blue Kitsune in a staged Sakura Valley encounter](battle.png)

A frontal cut against the guard can draw a counter. Stop the returning sword with Attack, then press Attack again. That second slash deals 3 × 2 = 6 during stagger and finishes the Duelist.

## Moves and reactions

The Duelist can feint after level 1. If it drops the warning, keep your distance and wait. You can also strike from behind or come down from above with a plunge. A guarding Duelist can bounce a thrown sword back.

![Duelist motion studies showing approach, warning, slash, stagger](moves.gif)

**Reading the warning.** In Sakura Valley, a regular attack starts with 19 × 106% rounded down to 20 ticks, plus 0–12 random ticks. At 60 ticks per second, 20–32 ticks last about 0.33–0.53 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show approach, warning, slash, stagger. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Iron Shogun](../iron-shogun/README.md)
