---
type: Reference
title: "Campaign enemy — Kite archer"
description: "Recognize the Kite archer, read its warning, and practice counters with battle art and animated poses."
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

# Kite archer

A white diamond kite with a red center carries a pink archer. The small ribbon diamonds trail behind it. Aim for the hanging fighter, where the bow and the arrow line up.

![Kite archer approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 4–6 | 2 | 2 | Sky Castle |

The kite adjusts its height to match yours. It wants room for a horizontal shot. If you rise or drop, it follows to find another firing line.

## Battle

![Kite archer attacking blue Kitsune in a staged Sky Castle encounter](battle.png)

Face the bow and slash the arrow back. You can also jet up alongside the archer between shots. One slash or two shuriken are enough. Leave fuel for the landing.

## Moves and reactions

The kite sways while the archer steadies for a shot. The arrow travels horizontally. The rising row shows how the archer can reposition after the shot, independent of the ribbon’s sway.

![Kite archer motion studies showing hover, warning, arrow, rise](moves.gif)

**Reading the warning.** In Sky Castle, a regular shot starts with 34 × 84% rounded down to 28 ticks, plus 0–12 random ticks. At 60 ticks per second, 28–40 ticks last about 0.47–0.67 seconds. Count to the end of the warning. The attack itself takes additional time to reach you.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–4 show hover, warning, arrow, rise. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 4 × 360 = 1,440 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Ground archer](../archer/README.md)
