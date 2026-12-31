# Delta Blade 2701

A sword fight for two to eight robots. It is called Robot Brawl on the screen for now. Two slashes or six shuriken destroy a robot, the last one standing wins
the round, and the first to win five rounds wins the match. It runs in a web browser and is written in
[Blood](https://github.com/anomalyco/blood) with the game engine [Playlet](https://github.com/bbarker/playlet).

## Install, build and start

You need Windows 10 or 11 (64-bit) and [Node.js](https://nodejs.org) 24 or newer. In PowerShell:

```powershell
winget install --id OpenJS.NodeJS.LTS -e
```

Then, in the folder of the game, **build** it:

```powershell
npm run build
```

The first build downloads Blood and the other tools into the folder `.tools`, checks that they arrived
unchanged, and takes a few minutes. Nothing is installed anywhere else. Later builds take seconds.

**Start** it, and open the address that it prints, usually http://localhost:8080:

```powershell
npm start
```

On a Mac with Apple Silicon, run `nix develop` first, which brings the tools (see `flake.nix`).

The finished game is the folder `build/web`. It is only files, so any web host can show it. Opening
`index.html` with a double click does not work, because browsers want a web server for this.

## Play

Choose PLAY, let everyone press their attack button to join, and choose an arena. Bots can fill the other places.
Space or Start on the title begins a fight against one bot at once.

Up to six people can play on one computer: two on the keyboard and four with gamepads, which is the most that
Chrome and Edge allow. The other places are for bots. The small arenas are for up to four robots. With five or more,
only the three big ones can be chosen, and the camera follows the fight.

|                 | Left keyboard | Right keyboard | Gamepad            |
|-----------------|---------------|----------------|--------------------|
| Move and aim    | W A S D       | Arrow keys     | Left stick or D-pad |
| Jump, jetpack   | W or Space    | Up             | A                  |
| Attack          | F             | K              | X                  |
| Throw the sword | G             | L              | B                  |
| Pause           | Escape        | Escape         | Start              |

- **Jump:** tap for a short hop, hold for a high one. Hold jump in the air for the **jetpack**; the bar next to the robot is its fuel.
- **Attack** slashes. Two hits destroy a robot. Two slashes that meet push both robots back.
- **Health** comes back with every round. A slash takes half of it and a shuriken a sixth, so they add up. The bar under a robot shows what is left.
- **Down and attack in the air** plunges onto whoever is below, and destroys them. If you miss, you are stuck for a moment.
- **Throw** your sword the way you aim. It destroys whoever it hits. Then you are unarmed until you touch any sword that lies around.
- **Attack while unarmed** throws three shuriken in a row, to the left or to the right, every 1.2 seconds.
- **Slash at the right moment** to knock away a flying sword or break a shuriken.
- **The last kill** of each round is shown again at 80 % speed. Hold attack to skip it: more than half of the players have to do it together, and bots have no vote. The numbers are at the top of [game/replay.blood](game/replay.blood).

All of these can be changed under SETTINGS, CHANGE THE CONTROLS. For three or more people, use gamepads:
many keyboards miss keys when a lot of them are held at once.

## Two computers on a trusted LAN

After building, run `npm run lan` on the host. Open the host link there.
Share only the guest link for the network both computers use. Keep both tabs
visible. Both browsers need WebRTC, WebGL 2 and WebAssembly. The guest needs a keyboard.

1. Open the host link and click **Copy link** in the lobby. If several addresses
   appear, select the network you share with your friend first.
2. Send your friend the copied link. Opening it joins them automatically.
3. When both players are connected, click **Choose arena**. Use the arrow keys
   to pick an arena and press Enter to fight.

The host controls blue with WASD and F/G by default. The guest controls orange
with the arrows and K/L. Spawn positions can switch sides between rounds.

Both browsers render and play audio locally. Each sends its own inputs at 60 ticks
per second. Both predict up to 12 ticks (200 ms) using the last remote input,
then replay from the last confirmed state. Longer delays stall play until inputs
arrive. The host chooses the arena and controls menus. Both players can pause by
switching away from the tab.
If disconnected, both players can click **Rejoin lobby** to start over.

The launcher serves the build on all IPv4 interfaces and exchanges connection
details over HTTP. Keep it off public networks. Anyone with the guest URL can
take the guest seat when free. Stop with Ctrl+C. Restart to rotate both links.

## Invite a friend over the internet

Build first. Use a dedicated, locally managed [named Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/local-management/create-local-tunnel/)
with a DNS route to your hostname. Run on the computer with the tunnel credentials.

    GAME_HOSTNAME=game.example.com GAME_TUNNEL=your-tunnel npm run internet

Open the private host link locally. Click **Copy link** in the lobby and send
the copied HTTPS guest link to one friend. Use the same controls as LAN play. Keep the server
running and both tabs visible. Ctrl+C stops hosting. Restarting generates new
links. Anyone with the guest link can watch and control Player 2 when free.

The tunnel carries the page and signaling. Inputs use direct WebRTC
where possible. For networks that block direct connections, create a
[Cloudflare TURN key](https://developers.cloudflare.com/realtime/turn/generate-credentials/)
with `npx cf realtime turn keys create --name delta-blade`. Store the two values
outside the repo in `~/.cloudflared/delta-blade.env` with permissions 600.

    TURN_KEY_ID=<uid>
    TURN_KEY_API_TOKEN=<secret>

The server reads the file each time a pair connects. Environment variables take
precedence. Only temporary credentials valid for one hour reach the browsers.
If credentials are missing or the API fails, the server logs a warning and tries
direct play. To test TURN alone, insert `?relay` before the # in both links.

## Change how it feels

Every number is in one file, [sim/tuning.blood](sim/tuning.blood), with a note on what it does: speeds, jump
height, fuel, how long a slash lasts, and so on. Change one, run `npm run build`, and load the page again.

The arenas are lists of boxes in [sim/arenas.blood](sim/arenas.blood). The name of the game is only in
[game/title.blood](game/title.blood).

## Check that everything works

```powershell
npm test
```

runs the tests of the rules, the controls, the settings and the connection between two computers.

```powershell
npm run matches
```

plays 1,000 matches between bots without a screen, and looks for robots that are stuck, matches that never
end, and matches that go another way when they are played again.

```powershell
npm run test:browser
```

plays whole matches in Chrome and Edge, and saves pictures of all screens in `build/pictures`. Build the game first.

## What is where

| Folder     | What it is |
|------------|------------|
| `sim`      | The rules, and nothing else. They know nothing about drawing, sound, keys or browsers. |
| `bots`     | Bots. They press the same buttons as people, and see everything a moment late. |
| `game`     | Screens, drawing, sound, music and settings. |
| `web`      | The page, and what only a browser can do, such as gamepads and the connection to a guest (`lan.js`). |
| `headless` | Matches without a screen. |
| `tools`    | The scripts behind the commands above. |

[NEXT-SERVER.md](NEXT-SERVER.md) explains how the rules could run on a server, for more than one guest.
[CREDITS.md](CREDITS.md) lists what others have made.

## Versions

| What | Version |
|------|---------|
| Blood | 0.0.28 |
| Playlet | commit `41c93287ca3caa513bfbf2d5ab5bb036b5b470df` |
| LLVM (clang and wasm-ld) | 23.1.7 |
| Binaryen (wasm-opt) | 129 |
| Node.js | 24 or newer |

The first four are fixed in [tools/setup.mjs](tools/setup.mjs) and in the `package.blood` files.
