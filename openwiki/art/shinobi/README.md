---
type: Reference
title: Straw-hat Ronin
description: "Explore Straw-hat Ronin’s original concept, eight colors, duel with Oni, pose sheets and 16 animated moves and reactions."
tags: [game, art]
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T00:37:11.498Z
sources:
  - id: openwiki-source-708c6480a89ef81fab53a2c5
    resource: repo://game/art.blood
  - id: openwiki-source-7ac14828c6a22600323dc232
    resource: repo://game/robot.blood
  - id: openwiki-source-13987881d311d7955917c862
    resource: repo://sim/rules_tests.blood
generated: { by: "codex", at: "2027-01-01T00:37:11.498Z" }
---

# Straw-hat Ronin

A broad straw hat shades a single bright eye. The brim points forward above the sword hand, and a red sash hangs behind the hip. The hat stays easy to spot even when Ronin crouches.

![Ronin standing ready, airborne and crouching in profile](current-concept.png)

[Original concept](concept.png) · [All eight colors](current-selection.png) · [Battle](current-battle.png) · [Transparent pose sheet](current-poses.png) · [Animated moves](current-moves.gif)

## Selection

![Ronin in blue, orange, green, pink, yellow, red, white and violet](current-selection.png)

[Choose Ronin](../../quickstart.md#choose-a-fighter) and pick a color independently. Look under the brim for the chest mark. Yellow carries a diamond and violet carries a dot.

## Battle

![Ronin in yellow on the left swinging a sword toward Oni](current-battle.png)

When Oni throws shuriken from the same floor, hold Down until the last star passes over the hat. Starting a slash brings Ronin back to full height. Against a thrown sword, time Attack to knock the blade away instead.

## Moves and reactions

Watch the sash swing with each stride in the run. In the crouch, the brim drops and the sword levels out. Compare the sword throw with the pickup to see when the blade leaves the hand and returns.

![Ronin performing the 16 actions listed below, in reading order](current-moves.gif)

| Sheet rows | Preview, left to right |
| --- | --- |
| 1–4 | Idle, run, crouch, turn |
| 5–8 | Jump, jetpack, airborne, plunge landing |
| 9–12 | Slash, sword throw, shuriken, plunge |
| 13–16 | Clash recoil, unarmed stance, sword pickup, knockout |

The [game renderer](../../../game/art.blood) builds Straw-hat Ronin from separate head, torso and limb sprites for each color. The [current sheet](current-poses.png) uses the [game poses](../../../game/robot.blood). Each cell measures 160 × 180 px, giving 8 × 160 = 1,280 px across and 16 × 180 = 2,880 px down. Keep the cells aligned to preserve the jump and plunge.

The preview shows one star from the volley and reduces large flashes to keep adjacent poses visible. Both previews hold each frame for 140 ms, so a loop lasts 8 × 140 = 1,120 ms. See [battle timing and controls](../../guide.md#fighter-moves) for live play.

## Original artwork

[Transparent concept](concept.png) · [Selection screen](selection.png) · [Arena battle](battle.png) · [Original pose sheet](poses.png) · [Original motion studies](moves.gif)

The first airborne frame scales the transparent concept directly. The other poses reuse the hat, armor, limbs and sash. The original sheet follows the same row order with 80 × 72 px cells, giving 8 × 80 = 640 px across and 16 × 72 = 1,152 px down. Thrown weapons leave the frame on the right. The original crouch and turn studies show proposed transitions.

[All fighters](../../guide.md#art-references)
