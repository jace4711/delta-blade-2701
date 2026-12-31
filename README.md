# Delta Blade 2701

A sword fight for two to four robots on one screen. One hit destroys a robot, the last one standing wins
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

|                 | Left keyboard | Right keyboard | Gamepad            |
|-----------------|---------------|----------------|--------------------|
| Move and aim    | W A S D       | Arrow keys     | Left stick or D-pad |
| Jump, jetpack   | W or Space    | Up             | A                  |
| Attack          | F             | K              | X                  |
| Throw the sword | G             | L              | B                  |
| Pause           | Escape        | Escape         | Start              |

- **Jump:** tap for a short hop, hold for a high one. Hold jump in the air for the **jetpack**; the bar next to the robot is its fuel.
- **Attack** slashes. Two slashes that meet push both robots back.
- **Down and attack in the air** plunges onto whoever is below. If you miss, you are stuck for a moment.
- **Throw** your sword the way you aim. Then you are unarmed until you touch any sword that lies around.
- **Attack while unarmed** throws a shuriken. You have three, and they come back slowly.
- **Slash at the right moment** to knock away a flying sword or break a shuriken.

All of these can be changed under SETTINGS, CHANGE THE CONTROLS. For three or four people, use gamepads:
many keyboards miss keys when a lot of them are held at once.

## Change how it feels

Every number is in one file, [sim/tuning.blood](sim/tuning.blood), with a note on what it does: speeds, jump
height, fuel, how long a slash lasts, and so on. Change one, run `npm run build`, and load the page again.

The arenas are lists of boxes in [sim/arenas.blood](sim/arenas.blood). The name of the game is only in
[game/title.blood](game/title.blood).

## Check that everything works

```powershell
npm test
```

runs the tests of the rules, the controls and the settings.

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
| `web`      | The page, and what only a browser can do, such as gamepads. |
| `headless` | Matches without a screen. |
| `tools`    | The scripts behind the commands above. |

[NEXT-SERVER.md](NEXT-SERVER.md) explains how to run the rules on a server for play over the internet.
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
