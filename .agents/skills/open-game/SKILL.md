---
name: open-game
description: Open Delta Blade 2701 locally when the user asks to launch or play it, including “open the game” in its repository.
---

Reuse a running Delta Blade 2701 server if available. Check the page title at http://localhost:8080/ before assuming it belongs to the game.

Otherwise work from the repository root. If build/web/game.wasm is missing, run npm run build in the project dev shell. Start npm start in a persistent session and use the localhost URL it prints, as the port may vary.

Open the URL in the user's browser and leave the server running. Skip tests and gameplay checks.
