// Playlet button pulses carry a fresh bit field even when consecutive masks match.
export function bits(game, base, value) {
  for (let i = 0; value; i++, value >>>= 1) {
    if (value & 1) game.tell(8, base + i, 9, base + i);
  }
}

// Only the confirmed prefix can produce effects. Replay the remaining local inputs
// against the last known remote buttons every frame, including after a correction.
export function timeline(host) {
  const local = [], remote = [];
  let sent = 0, received = 0, last = 0, confirmed = 0, peerLead = 0;
  return {
    receive(packet) {
      if (!Array.isArray(packet) || packet.length !== 3 || packet[0] !== received ||
          !Number.isInteger(packet[1]) || packet[1] < 0 || packet[1] > (host ? 255 : 0x1fffff) ||
          !Number.isSafeInteger(packet[2]) || packet[2] < 0 || packet[2] > sent || remote.length >= 24) return false;
      peerLead = received - packet[2];
      remote.push(packet[1]);
      received++;
      return true;
    },
    get blocked() { return local.length >= 12 && !remote.length; },
    // Slow the leading peer slightly when the two reported frame leads differ.
    get interval() { return 1000 / 60 + (sent - received > peerLead + 2 ? 1 : 0); },
    tick(game, sample, send) {
      let first = true;
      do {
        if (!first) bits(game, 253, 1);
        if (local.length && remote.length) {
          const own = local.shift();
          last = remote.shift();
          const blue = host ? own : last;
          bits(game, 32, 1);
          bits(game, 33, blue & 65535);
          bits(game, 229, blue >>> 20);
          bits(game, 49, host ? last : own);
          if (confirmed++ === 0) bits(game, 224, 16 | ((blue >>> 16) & 15));
        }
        bits(game, 232, last & (host ? 127 : 255));
        for (const [i, mask] of local.entries()) bits(game, 256 + 9 * i, 256 | (mask & (host ? 255 : 127)));
        game.frame(1 / 60);
        if (first) {
          const input = sample();
          local.push(input);
          send(JSON.stringify([sent++, input, received]));
          first = false;
        }
      } while (local.length && remote.length);
    },
  };
}
