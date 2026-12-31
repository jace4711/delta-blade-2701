# Delta Blade 2701

A sword fight for up to four robots on one screen, written in [Blood](https://github.com/anomalyco/blood). Work in progress.

    npm run build
    npm start

## Two computers on a trusted LAN

After building, run `npm run lan` on the host. Open the host link there.
Share only the guest link for the network both computers use. Keep the host
tab visible. Both browsers need WebRTC and the guest needs a keyboard.

1. The host presses Enter on Play.
2. The guest presses K to replace the bot.
3. The host presses Enter to choose an arena, then Enter to fight.

With default bindings the host uses WASD and F/G, the guest uses the arrows
and K/L. The guest sees live video. Audio plays on the host only.
If disconnected, reload both links to start over.

The launcher serves the build on all IPv4 interfaces and exchanges connection
details over HTTP. Keep it off public networks. Anyone with the guest URL can
take the guest seat when free. Stop with Ctrl+C. Restart to rotate both links.
