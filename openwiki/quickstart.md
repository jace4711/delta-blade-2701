---
type: "Reference"
title: "Build, play and test Last Strike"
description: "Build the browser game, invite players through the Multiplayer menu and verify changes."
tags: [game, multiplayer, testing]
openwiki_generated: true
sources:
  - id: openwiki-source-0082cf869525abcd5a68d595
    resource: repo://.github/workflows/game.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-708c6480a89ef81fab53a2c5
    resource: repo://game/art.blood
  - id: openwiki-source-1f3f1df9f804f8256a1fea73
    resource: repo://game/game.blood
  - id: openwiki-source-0395079cc8149f52926017e8
    resource: repo://game/quest.blood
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
  - id: openwiki-source-ac0ae85e5ba0b4b4a7e0aa8b
    resource: repo://tools/direct-browser.mjs
  - id: openwiki-source-1bc778b11a4a4cf48915f5c0
    resource: repo://tools/guest-browser.mjs
  - id: openwiki-source-92cf6c98765b64c2b71fb278
    resource: repo://tools/lan.mjs
  - id: openwiki-source-d481a77ba38e6a8bf3ce56b8
    resource: repo://tools/matches.mjs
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
generated: { by: "codex", at: "2027-01-01T01:31:34.443Z" }
verified:
  - by: openwiki/0.7.0
    at: 2027-01-01T01:36:07.124Z
---


Private and LAN hosts can choose Easy, Medium, Hard, Expert, Impossible or AI under **CPU difficulty**. AI is the strongest bot. In private and LAN rooms, change **Guest seats** from **Humans only** to a number to fill vacant seats with CPUs.
# Build, play and test Last Strike

[Full guide](guide.md) · [Server and simulation](server.md) · [Oni](art/oni/README.md) · [Credits](credits.md)

## Run locally

Use Node.js 24 or newer. On Apple Silicon, enter the development shell with `nix develop`. From the repository root, run `npm ci --ignore-scripts` followed by `npm run build`, then `npm start` and open the printed URL. Rebuild after editing source or assets. The build replaces `build/web/`.

In local menus, hover to highlight an item and left-click to select it. Click **Play**, click **Enter or Start to go on** once you have at least two fighters, then click an arena to start.

## Map atlas

Find [campaign routes and checkpoint maps](maps/atlas.md#campaign) or [multiplayer arenas and spawn locations](maps/atlas.md#multiplayer). Use the [environment art gallery](https://jace4711.github.io/delta-blade-2701/art/) for backgrounds, battle scale and hazard states. The [interactive atlas](https://jace4711.github.io/delta-blade-2701/art/atlas.html) lets you step through moving platforms and hazard cycles.

## Campaign

Choose **Campaign** in the title menu, then a level. See the [levels and controls](guide.md#campaign) and [campaign enemies and bosses](guide.md#campaign-enemies-and-bosses).
In **Campaign**, choose **Local Player** and have your partner press A or attack on a second gamepad, or attack on the other half of the keyboard. For online co-op, choose **Invite Online** and share the private link or room code. Once both players lock in, the host chooses a level. Both players get the full point budget earned on the host’s save. The guest can press Enter or gamepad A between levels to spend Player 2’s points. The host saves both trees.
Run `node tools/quest.mjs` to let the computer play them all, for example after changing a level.

## Play online

Choose **Multiplayer → Quick Play** to find or host a public room on the same build. Choose **Connect** to continue or **Cancel** to leave before contacting other players. No code is required. Hosts start against one bot and can change the bots in the lobby. If a guest or host drops, their fighter stops receiving input for the rest of the match. Late arrivals replace the bots after the current round, or join the next match if there are no bots. Strangers may see your IP address.

**Direct play** works from a static build. Everyone opens the same game version. Choose **Multiplayer → Host game**, click **Copy link** and send it privately. If copying fails, copy the selected link manually. Guests open the link and choose **Connect**. A valid link admits them for 15 minutes after creation. If you share the six-digit code instead, guests choose **Join with code** and the host must approve the request. Open **•••** for **Leave lobby** or choose **Close room** to stop new arrivals and **Reopen room** to create a fresh link. If prompted, refresh both pages and share a new room code. Until everyone locks in, hosts in either lobby can highlight a guest with the pointer or Tab and press **K**, or select the card and click **Kick**. Kicking a guest invalidates the old private link. They can request admission again by code. [Direct play](guide.md#direct-play-with-webrtc) uses PeerJS Cloud for signaling and Cloudflare STUN for address discovery. Peers can see your IP address. If the host leaves a match, another player takes over hosting. In Quick Play the old fighter stays idle until the next match. In private rooms a CPU takes over immediately. In a Quick Play lobby, guests automatically try to take over hosting if the host leaves. Lock in again after reconnecting.

Private and LAN hosts choose a shared CPU difficulty. Quick Play hosts can change each bot separately. Switching tabs during an arena match requests a pause for everyone. The lobby marks your seat with **You**.

In the lobby, use W/S for your fighter and A/D for color, or click the buttons below the cards. You can choose while waiting for others. Click **Lock in** when ready or **Unlock** to change your pick. In arena rooms with at least two players, the last lock opens arena selection automatically. The host can hover over an arena and click to start.

The host uses A/D for color, W/S to change fighters and Enter to lock in. Guests can use WASD, arrows or a gamepad to choose and F, K or gamepad A or X to lock in. Both roles support gamepads. Guests attack and throw with F/G, K/L or gamepad X/B. Press the same key again to unlock. Once everyone is ready, the host can choose an arena or press Escape to revisit fighter selection.

## Choose a fighter

On the join screen, highlight a seat with Left or Right. Press Space or gamepad Y to switch that player or bot between [Oni](art/oni/README.md), [Kitsune](art/kitsune/README.md), [Kage](art/kage/README.md), [Shogun](art/shogun/README.md), [Raijin](art/raijin/README.md) and [Dokuro](art/dokuro/README.md). Finish the campaign to unlock Dokuro. Online, choose your fighter before arena selection.

Each fighter comes in eight colors. Open a fighter above for artwork and animated poses, or see [fighter moves](guide.md#fighter-moves) for attack timing and recovery.

## Find the right code

Start in `sim/` for the rules, including `sim/tuning.blood` for movement and combat settings and `sim/arenas.blood` for layouts. Robot controllers live in `bots/`. For input and rendering, look in `game/`. Browser gamepads and guest connections live in `web/`.

## Verify changes

Agents run focused checks only. For mouse navigation, run `node tools/test.mjs -k "mouse selects"`, rebuild and check the affected controls in a browser.

For a full manual verification, run `npm test` for LAN and Blood tests. For simulation changes, `npm run matches` checks headless bot matches for stalls and replay differences. For browser changes, rebuild before running `npm run test:browser` and inspect the screenshots in `build/pictures/`.

To reproduce the guest-link check from pull requests, run `node tools/guest-browser.mjs` after building. It checks that a guest can join a host in Chrome using only the link.
