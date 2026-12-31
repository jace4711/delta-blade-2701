# Delta Blade 2701

A sword fight for up to four robots on one screen, written in [Blood](https://github.com/anomalyco/blood). Work in progress.

    npm run build
    npm start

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
