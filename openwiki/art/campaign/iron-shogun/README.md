---
type: Reference
title: "Campaign enemy — Iron Shogun"
description: "Recognize the Iron Shogun, read its warning, and practice counters with battle art and animated poses."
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
  - id: openwiki-source-0395079cc8149f52926017e8
    resource: repo://game/quest.blood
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

# Iron Shogun

A huge iron wheel turns behind the gold armor. The warning ring closes around it before a strike. Watch the lower health bar for the halfway mark and the gold flash that signals an opening.

![Iron Shogun approaching, signaling an attack and striking](concept.png)

[Concept](concept.png) · [Battle](battle.png) · [Animated moves](moves.gif) · [Transparent pose sheet](poses.png)

## Encounters

| Campaign levels | Solo health | Co-op health | First area |
| --- | --- | --- | --- |
| 6 | 54 | 81 | Iron Colossus |

The final fight takes place in the hall at the end of Iron Colossus. The Shogun stays in the hall. A Duelist can reinforce the boss in co-op.

## Battle

![Iron Shogun attacking blue Kitsune in a staged Iron Colossus encounter](battle.png)

**First phase.** The violet wheel turns slowly. An alert Shogun can parry from the front. At 78 horizontal units or closer when the warning ends, it dashes with the sword. Face it and slash to block. Farther away, expect one ground wave. Jump it or cut it.

**Furious phase.** The wheel burns red and spins faster. The change happens at 27 health solo (54 ÷ 2) or 40 in co-op (81 ÷ 2 rounded down). Frontal parries stop. A distant slam now sends fire both ways and an arrow forward above it. Return the arrow with a slash and jump clear of the low wave. Watch for a leap and a downward strike.

**Finishing the fight.** Stopping the sword gives 38 ÷ 60 ≈ 0.63 seconds of stagger. A follow-up cut deals 3 × 2 = 6. Defeating the boss clears the remaining enemies and their projectiles and opens the final gate.

## Moves and reactions

Compare the calm dash and the stagger with the red-wheel slam and plunge. The two ground waves split at the boss’s feet. The arrow travels above the forward wave.

![Iron Shogun motion studies showing approach, warning, sword dash, stagger, fury slam, fury plunge](moves.gif)

**Reading the warning.** In Iron Colossus, a regular attack starts with 26 × 80% rounded down to 20 ticks, plus 0–12 random ticks. At 60 ticks per second, 20–32 ticks last about 0.33–0.53 seconds. A leap or a response to a blocked hit can follow a different rhythm.

The [sheet](poses.png) follows the preview from left to right, then top to bottom. Rows 1–6 show approach, warning, sword dash, stagger, fury slam, fury plunge. Each 320 × 360 px cell holds one pose. The sheet measures 8 × 320 = 2,560 px across and 6 × 360 = 2,160 px down. Each study loops in 8 × 140 = 1,120 ms. These staged [game poses](../../../../game/play.blood) and [campaign effects](../../../../game/land.blood) slow down the action for comparison.

[Campaign roster](../../../guide.md#campaign-enemies-and-bosses) · [Controls](../../../guide.md#play) · [Playable Shogun](../../shogun/README.md)
