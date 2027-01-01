// In the place of a goal, this says that someone waits to join after the round.
export const NEWS = 15;

// Playlet button pulses carry a fresh bit field even when consecutive masks match.
export function bits(game, base, value) {
  for (let i = 0; value; i++, value >>>= 1) {
    if (value & 1) game.tell(8, base + i, 9, base + i);
  }
}

// `cpu` is how good the bots on the guest seats are. `cpus` has a number for each seat: 0 for no bot, or 1 to 6.
export function seats(game, players, id, picks = players, guests = 0, cpu = 1, cpus = []) {
  // P1 lobby bits above the ready flag. Zero means the legacy Medium default.
  bits(game, 357, cpu + 1);
  bits(game, 241, guests);
  for (const [i, level] of cpus.entries()) if (i) bits(game, 357 + 8 * i, level);
  for (const [index, player] of players.entries()) {
    bits(game, 229 + player, 1);
    bits(game, 352 + 8 * player, picks[index] & 15);
    bits(game, 328 + 2 * player, picks[index] >> 4);
  }
  bits(game, 237, id);
}

export function begin(game, seed, players, id, server = false, picks, guests, quick, cpu, cpus, next) {
  if (next) {
    bits(game, 245, 1);
    bits(game, 224, next.arena);
    bits(game, 256, next.goal);
  }
  if (quick) bits(game, 244, 1);
  bits(game, 251, server || id ? 3 : 1);
  seats(game, players, id, picks, guests, cpu, cpus);
  bits(game, 160, seed);
  game.frame(0);
}

export function controls(game, masks, host = 0) {
  bits(game, 237, host);
  bits(game, 33, (masks[host] & ~127) | (masks[0] & 127));
  if (masks.some(mask => mask & 128)) bits(game, 56, 1);
  for (const [i, mask] of masks.entries()) {
    // Only the server can mark an absent guest. A player's bit 7 still means pause.
    if (i || mask === null) bits(game, 352 + 8 * i, mask === null ? 128 : mask & 127);
  }
}

export function confirm(game, masks, goal, host = 0) {
  bits(game, 32, 1);
  controls(game, masks, host);
  if (goal === NEWS) bits(game, 246, 1);
  else if (goal) bits(game, 224, 16 | goal);
}
