---
type: "Reference"
title: "Build, play and test Delta Blade 2701"
openwiki_generated: true
verified:
  - by: openwiki/0.7.0
    at: 2026-12-31T05:38:12.453Z
sources:
  - id: openwiki-source-0082cf869525abcd5a68d595
    resource: repo://.github/workflows/game.yml
  - id: openwiki-source-8037e2358a2c4f9b2c722a11
    resource: repo://AGENTS.md
  - id: openwiki-source-5b54a58d1b51cd490b0e7162
    resource: repo://package.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
generated: { by: "codex", at: "2026-12-31T05:38:12.453Z" }
---

# Build, play and test Delta Blade 2701

## Run locally

Use Node.js 24 or newer. On Apple Silicon, enter the development shell with `nix develop`. From the repository root, install dependencies with `npm ci --ignore-scripts`, then run `npm run build`. Run `npm start` and open the printed URL. Rebuild after editing source or assets. The build replaces `build/web/`.

## Play on a trusted LAN

After building, run `npm run lan` and open the host link locally. Use **Copy link** to share the same guest link with up to seven friends on the trusted network. Guests join automatically without installing the game. Keep all game tabs visible. Switching tabs pauses play.

The launcher uses HTTP on all IPv4 interfaces. Anyone with the guest link can take an open seat. Restart the launcher to rotate the links. For remote play, follow the [internet setup](../README.md#invite-friends-over-the-internet).

## Find the right code

Start in `sim/` for the rules, including `sim/tuning.blood` for movement and combat settings and `sim/arenas.blood` for layouts. Robot controllers live in `bots/`. For input and rendering, look in `game/`. Browser gamepads and guest connections live in `web/`.

## Verify changes

Run `npm test` for LAN and Blood tests. For simulation changes, `npm run matches` checks headless bot matches for stalls and replay differences. For browser changes, rebuild before running `npm run test:browser` and inspect the screenshots in `build/pictures/`.

To reproduce the guest-link check from CI, run `node tools/guest-browser.mjs` after building. It checks that a guest can join a host in Chrome using only the link.
