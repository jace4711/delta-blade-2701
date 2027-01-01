---
type: Reference
title: "Campaign enemy — Tengu"
description: "Recognize the Tengu, read its warning, and practice counters with battle art and animated poses."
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

# Tengu

Dark iron feathers fan out from a violet horned fighter. Red edges trace the wings. Their angle changes sharply as the Tengu commits to a dive.

![Tengu approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 4–6 | 3 | 3 | Sky Castle |

The Tengu hovers off to one side and above you. In co-op, a Lantern ghost can accompany it and threaten the space directly overhead.

## Battle

![Tengu attacking blue Kitsune in a staged Sky Castle encounter](battle.png)

Let the Tengu commit before changing direction. Its swoop aims at your position at launch. A slash that meets the descent can stop it and send it tumbling down. One clean cut deals all 3 health.

## Moves and reactions

The wings beat while it lines up, then hold a fixed angle for the dive. If it misses, it needs time to set up again. Move toward its landing path and catch it low.

![Tengu motion studies showing hover, warning, swoop, stagger](moves.gif)

**Reading the warning.** In Sky Castle, a regular swoop starts with 24 × 84% rounded down to 20 ticks, plus 0–12 random ticks. At 60 ticks per second, 20–32 ticks last about 0.33–0.53 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show hover, warning, swoop, stagger. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Lantern ghost](../lantern-ghost/README.md)
