---
type: Reference
title: "Campaign enemy — Lancer"
description: "Recognize the Lancer, read its warning, and practice counters with battle art and animated poses."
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

# Lancer

Orange armor and a long silver spear mark the Lancer. The shaft levels out during the lunge and the tip lights up while the blow is active.

![Lancer approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 1–3, 5–6 | 6 | 6 | Sakura Valley |

The Lancer can also appear in Sky Castle as a Guard replacement or in cover. Check behind you after passing a hiding place.

## Battle

![Lancer attacking blue Kitsune in a staged Sakura Valley encounter](battle.png)

The Lancer can start its warning from under 88 horizontal units away on level ground. A Guard needs under 40. Face the point and time Attack to meet the thrust. The next cut during stagger deals 3 × 2 = 6, enough to finish it.

## Moves and reactions

Watch the feet as well as the spear. The Lancer surges forward during the windup and active part of the strike. Moving back a single step may still leave you in its path.

![Lancer motion studies showing approach, warning, lunge, stagger](moves.gif)

**Reading the warning.** In Sakura Valley, a regular attack starts with 24 × 106% rounded down to 25 ticks, plus 0–12 random ticks. At 60 ticks per second, 25–37 ticks last about 0.42–0.62 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show approach, warning, lunge, stagger. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Duelist](../duelist/README.md)
