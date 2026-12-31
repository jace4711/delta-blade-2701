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
  - id: openwiki-source-ed001c12dbdbc50106eea029
    resource: repo://tools/campaign.test.mjs
  - id: openwiki-source-ac0ae85e5ba0b4b4a7e0aa8b
    resource: repo://tools/direct-browser.mjs
  - id: openwiki-source-92cf6c98765b64c2b71fb278
    resource: repo://tools/lan.mjs
  - id: openwiki-source-4823faee21a18ff599098408
    resource: repo://tools/lan.test.mjs
  - id: openwiki-source-d481a77ba38e6a8bf3ce56b8
    resource: repo://tools/matches.mjs
  - id: openwiki-source-88eb32f040b416fde9ed4d78
    resource: repo://web/campaign.html
  - id: openwiki-source-384f7098386e8af05f3511c8
    resource: repo://web/coop.js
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
generated: { by: "codex", at: "2026-12-31T09:17:06.914Z" }
verified:
  - by: openwiki/0.7.0
    at: 2026-12-31T09:17:06.914Z
---


The host sets **CPU difficulty** for the whole room, from Easy through Impossible. In private and LAN rooms, change **Guest seats** from **Humans only** to a number to fill vacant seats with CPUs.
# Build, play and test Delta Blade 2701

[Full guide](guide.md) · [Server and simulation](server.md) · [Oni](art/oni/README.md) · [Ronin](art/shinobi/README.md) · [Credits](credits.md)

## Run locally

Use Node.js 24 or newer. On Apple Silicon, enter the development shell with `nix develop`. From the repository root, run `npm ci --ignore-scripts` followed by `npm run build`, then `npm start` and open the printed URL. Rebuild after editing source or assets. The build replaces `build/web/`.

In local menus, hover to highlight an item and left-click to select it. Click **Play**, click **Enter or Start to go on** once you have at least two fighters, then click an arena to start.

## Chapter I

Choose **Campaign** at the lower left. Start **Needle Pass** solo or select **Host co-op**
and privately share the six-digit code with a friend. They enter it under **Join as Aya**
on the same build. See the [campaign controls](guide.md#campaign--the-bell-thief).
Run `node --test tools/campaign.test.mjs` for the focused campaign checks.

## Play online

Choose **Multiplayer → Quick Play** to find or host a public room on the same build. No code is required. Hosts start against one bot and can change the bots in the lobby. If a guest or host drops, their fighter stops receiving input for the rest of the match. Late arrivals replace the bots after the current round, or join the next match if there are no bots. Strangers may see your IP address.

**Direct play** works from a static build. Everyone opens the same game version. Choose **Multiplayer → Host game**, click **Copy link** and send it privately. Guests open the link to join automatically. You can also share the six-digit code for guests to enter under **Join with code**. If prompted, refresh both pages and share a new room code. Until everyone locks in, hosts in either lobby can highlight a guest with the pointer or Tab and press **K**, or select the card and click **Kick**. Removed guests can rejoin while the lobby is open. [Direct play](guide.md#direct-play-with-webrtc) uses PeerJS Cloud for signaling and Cloudflare STUN for address discovery. Peers can see your IP address. If the host leaves a match, another player takes over hosting. In Quick Play the old fighter stays idle until the next match. In private rooms a CPU takes over immediately. In a Quick Play lobby, guests automatically try to take over hosting if the host leaves. Lock in again after reconnecting.

Private and LAN hosts choose a shared CPU difficulty. Quick Play hosts can change each bot separately. Switching tabs during an arena match requests a pause for everyone. The lobby marks your seat with **You**.

In the lobby, use W/S for your fighter and A/D for color, or click the buttons below the cards. You can choose while waiting for others. Click **Lock in** when ready or **Unlock** to change your pick. With at least two players, the last lock opens arena selection automatically. The host can hover over an arena and click to start.

The host uses A/D for color, W/S for Ronin or Oni and Enter to lock in. Guests can use WASD, arrows or a gamepad to choose and F, K or gamepad A or X to lock in. Both roles support gamepads. Guests attack and throw with F/G, K/L or gamepad X/B. Press the same key again to unlock. Once everyone is ready, the host can choose an arena or press Escape to revisit fighter selection.

## Choose a fighter

On the join screen, highlight a seat with Left or Right. Press Space or gamepad Y to switch that player or bot between Ronin and Oni. Online, choose your fighter before arena selection.

## Find the right code

Start in `sim/` for the rules, including `sim/tuning.blood` for movement and combat settings and `sim/arenas.blood` for layouts. Robot controllers live in `bots/`. For input and rendering, look in `game/`. Browser gamepads and guest connections live in `web/`.

## Verify changes

Agents run focused checks only. For mouse navigation, run `node tools/test.mjs -k "mouse selects"`, rebuild and check the affected controls in a browser.

For a full manual verification, run `npm test` for LAN and Blood tests. For simulation changes, `npm run matches` checks headless bot matches for stalls and replay differences. For browser changes, rebuild before running `npm run test:browser` and inspect the screenshots in `build/pictures/`.

To reproduce the guest-link check from pull requests, run `node tools/guest-browser.mjs` after building. It checks that a guest can join a host in Chrome using only the link.
