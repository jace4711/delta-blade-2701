---
type: "Reference"
title: "Straw-hat Ronin"
description: "Find Ronin character artwork, pose timing and moves."
tags: [game, art]
openwiki_generated: true
sources:
  - id: openwiki-source-708c6480a89ef81fab53a2c5
    resource: repo://game/art.blood
generated: { by: "codex", at: "2026-12-31T05:53:45.679Z" }
verified:
  - by: openwiki/0.7.0
    at: 2026-12-31T22:05:02.562Z
---

# Straw-hat Ronin

The [game renderer](../../../game/art.blood) builds Straw-hat Ronin from separate head, torso and limb sprites for each color.

[Character concept](concept.png) · [Transparent pose sheet](poses.png) · [Selection](selection.png) · [Battle](battle.png)

![Straw-hat Ronin motion studies](moves.gif)

The first airborne frame shows the approved character scaled directly from the transparent concept. The other poses reuse the hat, armor, limbs and sash from that image.

Read the preview left to right, then top to bottom. Each move occupies one row of the sheet, with eight 80 × 72 px cells in playback order. Keep the cell origins aligned when stepping through a move. The sheet is 8 × 80 = 640 px wide and 16 × 72 = 1,152 px tall.

| Sheet rows | Moves in order |
| --- | --- |
| 1–4 | Idle, run, crouch, turn |
| 5–8 | Jump, jet boost, airborne, land |
| 9–12 | Slash, sword throw, star throw, plunge |
| 13–16 | Recoil, unarmed, pickup, knockout |

The preview holds each pose for 140 ms (14 hundredths of a second), so each study repeats after 8 × 140 = 1,120 ms. These are visual references. Use simulation timing for gameplay. Crouch and turn are proposed transitions. Thrown weapons exit the frame on the right.
