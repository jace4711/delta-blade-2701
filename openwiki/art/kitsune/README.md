---
type: Reference
title: Kitsune
description: "Study Kitsune’s design, eight selection colors, battle stance and 16 animated moves and reactions."
tags: [game, art]
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T00:28:39.775Z
sources:
  - id: openwiki-source-708c6480a89ef81fab53a2c5
    resource: repo://game/art.blood
  - id: openwiki-source-179d8e8b5e41256df78b67c1
    resource: repo://game/kitsune.blood
  - id: openwiki-source-920c0a7b9e5d47dbed9cb170
    resource: repo://game/play.blood
  - id: openwiki-source-7ac14828c6a22600323dc232
    resource: repo://game/robot.blood
  - id: openwiki-source-8c4945d690283acdcbf4c382
    resource: repo://game/screens.blood
  - id: openwiki-source-cdb4ad49dad95967ca27867e
    resource: repo://sim/step.blood
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
generated: { by: "codex", at: "2027-01-01T00:28:39.775Z" }
---

# Kitsune

A white fox mask, torn sleeve and shrine rope with paper streamers identify Kitsune. The three tails use the same sprite, hung at different angles and shaded from back to front.

![Kitsune standing ready, airborne and crouching in profile](concept.png)

[Full concept](concept.png) · [All eight colors](selection.png) · [Battle](battle.png) · [Transparent pose sheet](poses.png) · [Animated moves](moves.gif)

## Selection

![Kitsune in blue, orange, green, pink, yellow, red, white and violet](selection.png)

[Choose Kitsune](../../quickstart.md#choose-a-fighter) and pick a color independently. Each color has its own chest mark.

## Battle

![Kitsune on the left swinging a sword toward Straw-hat Ronin](battle.png)

The mask points in the direction of the throw. Try turning, throwing the sword, then jumping and pressing Attack while unarmed. Each shuriken leaves from a different height as Kitsune rises.

## Moves and reactions

Watch the tails in the idle loop. Each starts its swing a little later than the last. During a run the upper tail folds down toward the other two, narrowing the fan.

![Kitsune performing the 16 actions listed below, in reading order](moves.gif)

| Sheet rows | Preview, left to right |
| --- | --- |
| 1–4 | Idle, run, crouch, turn |
| 5–8 | Jump, jetpack, airborne, plunge landing |
| 9–12 | Slash, sword throw, shuriken, plunge |
| 13–16 | Clash recoil, unarmed stance, sword pickup, knockout |

The [pose sheet](poses.png) has eight frames per row. Each cell measures 160 × 180 px, giving 8 × 160 = 1,280 px across and 16 × 180 = 2,880 px down. Keep the cells aligned to preserve the jump and plunge.

These studies use the [Kitsune artwork](../../../game/kitsune.blood) and [game poses](../../../game/robot.blood). The preview holds each frame for 140 ms, so a loop lasts 8 × 140 = 1,120 ms. It shows one shuriken from the volley and reduces large flashes to keep adjacent poses visible. See [battle timing and controls](../../guide.md#fighter-moves) for live play.

[All fighters](../../guide.md#art-references)
