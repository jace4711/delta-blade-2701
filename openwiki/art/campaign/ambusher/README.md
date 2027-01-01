---
type: Reference
title: "Campaign enemy — Ambusher"
description: "Recognize the Ambusher, read its warning, and practice counters with battle art and animated poses."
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

# Ambusher

The violet scarf belongs to a sword fighter that can wait above a path or spring out at ground level. A shaking hiding place can give it away before the hood comes into view.

![Ambusher approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 1–6 | 6 | 6 | Sakura Valley |

The Ambusher comes from randomized hiding places across all seven levels. It can also replace a Guard in the first two levels or join one in co-op.

## Battle

![Ambusher attacking blue Kitsune in a staged Sakura Valley encounter](battle.png)

Cut the occupied hiding place before the enemy emerges for a one-hit defeat. Once exposed, the Ambusher takes two ordinary slashes (2 × 3 = 6) or a single plunge or thrown sword.

## Moves and reactions

Overhead cover shakes for 12 ÷ 60 = 0.20 seconds before the drop. Some wait until you run past. Ground ambushers can jump across you or start a shortened sword warning. Turn back if one crosses overhead.

![Ambusher motion studies showing approach, warning, slash, stagger, leap, plunge](moves.gif)

**Reading the warning.** In Sakura Valley, a regular attack starts with 16 × 106% rounded down to 16 ticks, plus 0–12 random ticks. At 60 ticks per second, 16–28 ticks last about 0.27–0.47 seconds. This is the regular ground attack. Hiding places use a separate timer.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–6 show approach, warning, slash, stagger, leap, plunge. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 6 × 360 = 2,160 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Guard](../guard/README.md)
