---
type: Reference
title: Oni
description: "Explore Oni’s original concept, eight colors, duel with Ronin, pose sheets and 16 animated moves and reactions."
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
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
generated: { by: "codex", at: "2027-01-01T00:37:11.498Z" }
---

# Oni

Two curved horns rise above a dark mask. Bronze shoulder plates taper down to a narrow waist, and long claws extend past the wrist guards. Compare the raised knee in the center with the wide stance on the right.

![Oni standing ready, airborne and crouching in profile](current-concept.png)

[Original concept](concept.png) · [All eight colors](current-selection.png) · [Battle](battle.png) · [Transparent pose sheet](current-poses.png) · [Animated moves](current-moves.gif)

## Selection

![Oni in blue, orange, green, pink, yellow, red, white and violet](current-selection.png)

[Choose Oni](../../quickstart.md#choose-a-fighter) and pick a color independently. Look at the horns and the chest mark. Blue carries a ring and orange carries a triangle.

## Battle

![Oni in blue on the left swinging a sword toward Ronin](battle.png)

The heavy plates give Oni the same six health as Ronin in versus. Try landing one slash, then throw your sword past your rival. While unarmed, press Attack or Throw to send three shuriken. If all three connect, the slash and volley take 3 + 3 × 1 = 6 health. Touch a resting sword to rearm.

## Moves and reactions

Watch the horns during the slash. The helmet tips back in the windup and follows the shoulders forward through the swing. Compare the sword throw with the unarmed stance to see the empty claw after release.

![Oni performing the 16 actions listed below, in reading order](current-moves.gif)

| Sheet rows | Preview, left to right |
| --- | --- |
| 1–4 | Idle, run, crouch, turn |
| 5–8 | Jump, jetpack, airborne, plunge landing |
| 9–12 | Slash, sword throw, shuriken, plunge |
| 13–16 | Clash recoil, unarmed stance, sword pickup, knockout |

The [game renderer](../../../game/art.blood) builds Oni from separate head, torso and limb sprites for each color. The [current sheet](current-poses.png) uses the [game poses](../../../game/robot.blood). Each cell measures 160 × 180 px, giving 8 × 160 = 1,280 px across and 16 × 180 = 2,880 px down. Keep the cells aligned to preserve the jump and plunge.

The preview shows one star from the volley and reduces large flashes to keep adjacent poses visible. Both previews hold each frame for 140 ms, so a loop lasts 8 × 140 = 1,120 ms. See [battle timing and controls](../../guide.md#fighter-moves) for live play.

## Original artwork

[Transparent concept](concept.png) · [Selection screen](selection.png) · [Original pose sheet](poses.png) · [Original motion studies](moves.gif)

The first airborne frame scales the transparent concept directly. The other poses reuse the horned helmet, bronze armor, claws and limbs. The original sheet follows the same row order with 80 × 72 px cells, giving 8 × 80 = 640 px across and 16 × 72 = 1,152 px down. Thrown weapons leave the frame on the right.

[All fighters](../../guide.md#art-references)
