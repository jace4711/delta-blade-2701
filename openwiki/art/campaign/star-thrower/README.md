---
type: Reference
title: "Campaign enemy — Star thrower"
description: "Recognize the Star thrower, read its warning, and practice counters with battle art and animated poses."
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

# Star thrower

The pink scarf sits above empty hands. Look for the throwing arm and a row of spinning stars. The pink [Kite archer](../kite-archer/README.md) carries a bow instead.

![Star thrower approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 3–6 | 2 | 2 | Moonlit Shrine |

The thrower can replace a Guard in Moonlit Shrine. In co-op a Shield monk can cover its approach.

## Battle

![Star thrower attacking blue Kitsune in a staged Moonlit Shrine encounter](battle.png)

Hold Down on level ground until all three stars have passed. Starting a slash raises you again, so either stay low through the volley or deliberately cut the stars. One slash or two shuriken beat the thrower.

## Moves and reactions

The thrower steps back at close range. The three stars leave four ticks apart, so the first and last releases span 2 × 4 = 8 ticks (8 ÷ 60 ≈ 0.13 seconds). They break on a slash instead of flying back.

![Star thrower motion studies showing approach, warning, volley, withdraw](moves.gif)

**Reading the warning.** In Moonlit Shrine, a regular volley starts with 26 × 90% rounded down to 23 ticks, plus 0–12 random ticks. At 60 ticks per second, 23–35 ticks last about 0.38–0.58 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show approach, warning, volley, withdraw. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Shield monk](../shield-monk/README.md)
