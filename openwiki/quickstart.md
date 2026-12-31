---
type: "Reference"
title: "Build, play and test Delta Blade 2701"
description: "Build the browser game, invite players through the Multiplayer menu and verify changes."
tags: [game, multiplayer, testing]
openwiki_generated: true
verified:
  - by: openwiki/0.7.0
    at: 2026-12-31T05:54:02.712Z
sources:
  - id: openwiki-source-0082cf869525abcd5a68d595
    resource: repo://.github/workflows/game.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-1f3f1df9f804f8256a1fea73
    resource: repo://game/game.blood
  - id: openwiki-source-8c4945d690283acdcbf4c382
    resource: repo://game/screens.blood
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-2b309722e5cb41143b6017f2
    resource: repo://tools/serve.mjs
  - id: openwiki-source-6bd55789d9525d96ad868f5f
    resource: repo://web/main.js
generated: { by: "codex", at: "2026-12-31T05:54:02.712Z" }
---

# Build, play and test Delta Blade 2701

## Run locally

Use Node.js 24 or newer. On Apple Silicon, enter the development shell with `nix develop`. From the repository root, run `npm ci --ignore-scripts` followed by `npm run build`, then `npm start` and open the printed URL. Rebuild after editing source or assets. The build replaces `build/web/`.

In local menus, hover to highlight an item and left-click to select it. Click **Play**, click **Enter or Start to go on** once you have at least two fighters, then click an arena to start. Online matches keep their existing host controls.

## Play on a trusted LAN

From `npm start`, choose **Multiplayer → Create LAN link**. This starts one LAN lobby and reuses it until you stop the server with Ctrl+C. Alternatively, run `npm run lan` and open the private host link on that computer. Use **Copy link** to share the same guest link with up to seven friends. Keep the game tabs visible.

Guests load the game from the host without installing anything. Switching tabs pauses play for everyone.

Players can open the link directly or select **Multiplayer** below **Play**, paste the link and choose **Join lobby**. The lobby marks your seat with **You**. Once everyone joins, the host clicks **Choose fighters** to lock the roster.

The host uses A/D for color, W/S for Ronin or Oni and Enter to lock in. Guests use Left/Right for color, Up/Down for Ronin or Oni and K to lock in. Press the same key again to unlock. Once everyone is ready, the host can choose an arena or press Escape to revisit fighter selection.

The launcher uses HTTP on all IPv4 interfaces. Anyone with the guest link can take an open seat. Restart the launcher to rotate the links. For remote play, follow the [internet setup](../README.md#invite-friends-over-the-internet).

## Choose a fighter

On the join screen, highlight a seat with Left or Right. Press Space or gamepad Y to switch that player or bot between Ronin and Oni. Online, choose your fighter before arena selection.

## Find the right code

Start in `sim/` for the rules, including `sim/tuning.blood` for movement and combat settings and `sim/arenas.blood` for layouts. Robot controllers live in `bots/`. For input and rendering, look in `game/`. Browser gamepads and guest connections live in `web/`.

## Verify changes

Agents run focused checks only. For mouse navigation, run `node tools/test.mjs -k "mouse selects"`, rebuild and check the affected controls in a browser.

For a full manual verification, run `npm test` for LAN and Blood tests. For simulation changes, `npm run matches` checks headless bot matches for stalls and replay differences. For browser changes, rebuild before running `npm run test:browser` and inspect the screenshots in `build/pictures/`.

To reproduce the guest-link check from CI, run `node tools/guest-browser.mjs` after building. It checks that a guest can join a host in Chrome using only the link.
