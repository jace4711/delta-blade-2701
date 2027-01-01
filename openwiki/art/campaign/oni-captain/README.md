---
type: Reference
title: "Campaign enemy — Oni captain"
description: "Recognize the Oni captain, read its warning, and practice counters with battle art and animated poses."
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

# Oni captain

The red captain carries a long dark club studded with gold diamonds. Watch the club head move behind the horns during the windup. It sweeps down past the front foot.

![Oni captain approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 3–6 | 12 | 18 | Moonlit Shrine |

The captain first appears in Moonlit Shrine. A co-op captain has 18 health and can bring an archer. Clear the line of fire before committing to a second swing.

## Battle

![Oni captain attacking blue Kitsune in a staged Moonlit Shrine encounter](battle.png)

Four regular slashes deal 4 × 3 = 12 health solo. In co-op it takes 6 × 3 = 18. Stop the club with your sword, then swing again during the opening for 3 × 2 = 6 damage. Follow a block with a plunge or thrown sword for 6 × 2 = 12.

## Moves and reactions

Do not assume a fixed two-swing pattern. The captain can take a short or long pause. At a distance it may leap toward you. Step sideways before it drops or time a slash to meet the plunge.

![Oni captain motion studies showing approach, warning, club swing, stagger, leap, plunge](moves.gif)

**Reading the warning.** In Moonlit Shrine, a regular attack starts with 21 × 90% rounded down to 18 ticks, plus 0–12 random ticks. At 60 ticks per second, 18–30 ticks last about 0.30–0.50 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–6 show approach, warning, club swing, stagger, leap, plunge. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 6 × 360 = 2,160 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Playable Oni](../../oni/README.md)
