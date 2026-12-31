---
type: "Reference"
title: "Work by others"
description: "Identify third-party software and licensing."
tags: [game, credits]
openwiki_generated: true
verified:
  - by: openwiki/0.7.0
    at: 2026-12-31T09:17:06.914Z
sources:
  - id: openwiki-source-74c5f351439e7180259b5fb5
    resource: repo://game/package.blood
  - id: openwiki-source-5093b074f16e0b77479219b2
    resource: repo://package-lock.json
  - id: openwiki-source-850538979786c24090fa7bbc
    resource: repo://sim/state.blood
  - id: openwiki-source-453611660ffbf02a66fa4bf3
    resource: repo://skills-lock.json
  - id: openwiki-source-b8ad925ff8608957375ba38a
    resource: repo://tools/build.mjs
generated: { by: "codex", at: "2026-12-31T06:53:01.384Z" }
---

# Work by others

The robots, arenas, effects, sounds and music of this game were made for it. They are text and numbers in
the folder `game`; there are no picture or sound files. This is what comes from others:

| What | From | License | Where |
|------|------|---------|-------|
| Playlet, the game engine | [bbarker/playlet](https://github.com/bbarker/playlet) | Mozilla Public License 2.0 | Built into the game. The [build](../tools/build.mjs) adapts `playlet.js` to route multiplayer events, inputs and state. |
| PeerJS | [peers/peerjs](https://github.com/peers/peerjs) | MIT | The browser build includes the client and `peerjs-license.txt` for room-code play. |
| The letters (Unscii 16) | Viljami Salminen, [viznut.fi/unscii](http://viznut.fi/unscii/) | Public domain | Come with Playlet |
| PCG32, the way to make random numbers | Melissa O'Neill, [pcg-random.org](https://www.pcg-random.org) | A method, written again for this game | `sim/state.blood` |
| The Blood skill in `.agents` | [anomalyco/blood](https://github.com/anomalyco/blood) | MIT | Help for programmers, not part of the game |

The idea of a fast sword fight between robots was inspired by DeltaBlade 2700. No code, pictures, sounds,
texts or levels of it were used.
