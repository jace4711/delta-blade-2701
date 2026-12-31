// Playlet button pulses carry a fresh bit field even when consecutive masks match.
export function bits(game, base, value) {
  for (let i = 0; value; i++, value >>>= 1) {
    if (value & 1) game.tell(8, base + i, 9, base + i);
  }
}

export function begin(game, seed, guest) {
  bits(game, 251, guest ? 3 : 1);
  bits(game, 160, seed);
  game.frame(0);
}

export function confirm(game, blue, orange, goal) {
  bits(game, 32, 1);
  bits(game, 33, blue);
  bits(game, 49, orange);
  if (goal) bits(game, 224, 16 | goal);
}
