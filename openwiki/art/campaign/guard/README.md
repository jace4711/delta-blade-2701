---
type: Reference
title: "Campaign enemy — Guard"
description: "Recognize the Guard, read its warning, and practice counters with battle art and animated poses."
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

# Guard

A pointed hood, red scarf and drawn sword identify the Guard. Compare the scarf with the white one on the [Duelist](../duelist/README.md). Of the two, only the Duelist can block a frontal cut.

![Guard approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 1–6 | 3 | 3 | Sakura Valley |

A Guard can also wait inside ground cover. Some patrol with a lantern. A patrol that never sees you can be left behind.

## Battle

![Guard attacking blue Kitsune in a staged Sakura Valley encounter](battle.png)

One clean slash takes all 3 health points. Step inside sword reach as the Guard closes, cut once and keep moving. If the sword is already coming down, face it and slash to stop it.

## Moves and reactions

The raised sword can be a feint from level 2 onward. If the light disappears early, wait for the next approach. A Guard can jump after a higher target or cross a short gap.

![Guard motion studies showing approach, warning, slash, stagger](moves.gif)

**Reading the warning.** In Sakura Valley, a regular attack starts with 20 × 106% rounded down to 21 ticks, plus 0–12 random ticks. At 60 ticks per second, 21–33 ticks last about 0.35–0.55 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show approach, warning, slash, stagger. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Playable Kage](../../kage/README.md)
