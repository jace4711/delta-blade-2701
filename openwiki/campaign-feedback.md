---
title: Campaign feedback from Jace
description: Jace's verdict on the first version of The Bell Thief, and what the campaign should be instead.
type: "Reference"
openwiki_generated: true
---

# Campaign: make it the same game

**Done on 2026-12-31:** The Bell Thief was replaced by a campaign on the arena's own rules (`sim/quest.blood`, `sim/levels.blood`, `game/quest.blood`, `game/land.blood`). Jace's words below are about the old one, and still hold for new levels.

A note from Jace, for Rodman and the AI that works on the campaign.

Jace played The Bell Thief for about 45 seconds and closed it. It works, but it sucks:

- It is slow and boring.
- It looks like 480p.
- The character is slow and moves completely differently.
- You cannot throw the sword.

**It changed everything. It should do the opposite: change as little as possible.** The campaign needs to be the same game as the arena, with the same style, gameplay, controls and everything.

## Start small

Twenty minutes was a length to aim for, not a reason to make it boring just to fill the time. Do not pad it.

**Start with only the first mission or two, about 5 minutes in all.** Make those fun first. The rest can come later.

## A way to get there

This part is a suggestion by Jace's AI, not Jace's words:

- Play the missions with the rules in `sim/step.blood` and `sim/tuning.blood`, so moving, the jetpack, throwing, shuriken, diving and crouching are the same. `sim/campaign.js` has its own rules today.
- Draw them with the fighters, arenas, effects and sounds of `game/`. `game/campaign.js`, `game/actors.js` and `game/landscape.js` draw everything again, on a canvas of 640 by 360.
- Add only what a campaign needs on top, such as missions against bots.
