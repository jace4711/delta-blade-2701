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

## Invite a friend over the internet

Build first. Use a dedicated, locally managed [named Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/local-management/create-local-tunnel/)
with a DNS route to your hostname. Run on the computer with the tunnel credentials.

    GAME_HOSTNAME=game.example.com GAME_TUNNEL=your-tunnel npm run internet

Open the private host link locally and send the full HTTPS guest link, including
the fragment, to one friend. Use the same controls as LAN play. Keep the server
running and the host tab visible. Ctrl+C stops hosting. Restarting generates new
links. Anyone with the guest link can watch and control Player 2 when free.

The tunnel carries the page and signaling. Video and controls use direct WebRTC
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
