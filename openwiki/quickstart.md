---
type: "Reference"
title: "Build, play and test Delta Blade 2701"
description: "Build the browser game, invite players through the Multiplayer menu and verify changes."
tags: [game, multiplayer, testing]
openwiki_generated: true
sources:
  - id: openwiki-source-0082cf869525abcd5a68d595
    resource: repo://.github/workflows/game.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-1f3f1df9f804f8256a1fea73
    resource: repo://game/game.blood
  - id: openwiki-source-d1e452b189844b2922aace60
    resource: repo://game/rollback.blood
  - id: openwiki-source-8c4945d690283acdcbf4c382
    resource: repo://game/screens.blood
  - id: openwiki-source-41de62fb6b1b80dfbb4aae62
    resource: repo://game/settings.blood
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-87cd461bb819b2daf28bb2be
    resource: repo://sim/arenas.blood
  - id: openwiki-source-98cc568282c9cc424237ceb3
    resource: repo://sim/tuning.blood
  - id: openwiki-source-dbf1ad606a31ec06b3648a11
    resource: repo://tools/browser-test.mjs
  - id: openwiki-source-b8ad925ff8608957375ba38a
    resource: repo://tools/build.mjs
  - id: openwiki-source-3431179fd80e2e1c7caf0109
    resource: repo://tools/cloudflare.mjs
  - id: openwiki-source-1bc778b11a4a4cf48915f5c0
    resource: repo://tools/guest-browser.mjs
  - id: openwiki-source-198a88bcbc5d43fd515f233c
    resource: repo://tools/internet.mjs
  - id: openwiki-source-92cf6c98765b64c2b71fb278
    resource: repo://tools/lan.mjs
  - id: openwiki-source-d481a77ba38e6a8bf3ce56b8
    resource: repo://tools/matches.mjs
  - id: openwiki-source-2b309722e5cb41143b6017f2
    resource: repo://tools/serve.mjs
  - id: openwiki-source-0e9061c0550ceeed2cb5e23b
    resource: repo://web/index.html
  - id: openwiki-source-fe4ab5066d891f36f5924b2a
    resource: repo://web/lan.js
  - id: openwiki-source-6bd55789d9525d96ad868f5f
    resource: repo://web/main.js
  - id: openwiki-source-dc4c807ba047d15bd25d3b0a
    resource: repo://web/match.js
  - id: openwiki-source-21f38f2a50210722e59074f7
    resource: repo://web/peer.js
  - id: openwiki-source-338ac318e7229dd28bb325b1
    resource: repo://web/rollback.js
generated: { by: "codex", at: "2026-12-31T06:53:01.384Z" }
verified:
  - by: openwiki/0.7.0
    at: 2026-12-31T06:58:09.560Z
---

# Build, play and test Delta Blade 2701

[Full guide](guide.md) · [Server and simulation](server.md) · [Oni](art/oni/README.md) · [Ronin](art/shinobi/README.md) · [Credits](credits.md)

## Run locally

Use Node.js 24 or newer. On Apple Silicon, enter the development shell with `nix develop`. From the repository root, run `npm ci --ignore-scripts` followed by `npm run build`, then `npm start` and open the printed URL. Rebuild after editing source or assets. The build replaces `build/web/`.

In local menus, hover to highlight an item and left-click to select it. Click **Play**, click **Enter or Start to go on** once you have at least two fighters, then click an arena to start.

## Play online

**Direct play** works from a static build. Everyone opens the same game version. Choose **Multiplayer → Host game** and privately share the six-digit code. Guests select **Join with code**. Check each guest ID with your friend before clicking **Allow**. [Direct play](guide.md#direct-play-with-webrtc) uses PeerJS Cloud for signaling and Cloudflare STUN for address discovery. Peers can see your IP address. Keep the host connected.

**Lobby links** are an alternative if a network blocks direct play. Tunnel hosting downloads `cloudflared` on first use unless you supply `CLOUDFLARED_BIN`. Run `npm start` and choose **Multiplayer → Create Cloudflare link**. Use **Copy link** to copy the public guest URL and **Open lobby** to join. Join first to host. The current host can copy the link again after a handoff.

Guests load the game from the host without installing anything. Switching tabs pauses play for everyone.

Players can open the link directly or select **Multiplayer** below **Play**, paste the link and choose **Join lobby**. The lobby marks your seat with **You**. The first player gets P1 and the **HOST** badge. If they leave the lobby, the longest-connected remaining player moves to P1 and takes over.

In either lobby, use W/S for your fighter and A/D for color, or click the buttons below the cards. You can choose while waiting for others. Once everyone joins, the host clicks **Confirm fighters** to close the roster. Everyone keeps their picks and can still change them before locking in.

Click your portrait to switch fighters, your color name to cycle colors and **Choosing** to lock in. Click **Ready** to unlock. Once everyone is ready, the host can hover to highlight an arena and click to start. The host also controls shared menus with the mouse.

The host uses A/D for color, W/S for Ronin or Oni and Enter to lock in. Guests can use WASD, arrows or a gamepad to choose and F, K or gamepad A or X to lock in. Both roles support gamepads. Guests attack and throw with F/G, K/L or gamepad X/B. Press the same key again to unlock. Once everyone is ready, the host can choose an arena or press Escape to revisit fighter selection.

Anyone with the link can take an open seat. The same tunnel is reused until you stop the server with Ctrl+C. For a temporary link from the terminal, run `npm run internet` with both tunnel variables unset. See [internet setup](guide.md#invite-friends-over-the-internet).

## Choose a fighter

On the join screen, highlight a seat with Left or Right. Press Space or gamepad Y to switch that player or bot between Ronin and Oni. Online, choose your fighter before arena selection.

## Find the right code

Start in `sim/` for the rules, including `sim/tuning.blood` for movement and combat settings and `sim/arenas.blood` for layouts. Robot controllers live in `bots/`. For input and rendering, look in `game/`. Browser gamepads and guest connections live in `web/`.

## Verify changes

Agents run focused checks only. For mouse navigation, run `node tools/test.mjs -k "mouse selects"`, rebuild and check the affected controls in a browser.

For a full manual verification, run `npm test` for LAN and Blood tests. For simulation changes, `npm run matches` checks headless bot matches for stalls and replay differences. For browser changes, rebuild before running `npm run test:browser` and inspect the screenshots in `build/pictures/`.

To reproduce the guest-link check from CI, run `node tools/guest-browser.mjs` after building. It checks that a guest can join a host in Chrome using only the link.
