// Moves the skill from one browser to another as a short code, since no server keeps it.

const PREFIX = "delta-blade-2701.";

// `12-3-1534-50-20-d3`: matches won and lost, the rating inside, rounds won and lost, and a check against typing mistakes.
export function code(won, lost, rating, roundsWon = 0, roundsLost = 0) {
  const text = [won, lost, rating, roundsWon, roundsLost].join("-");
  return text + "-" + check(text);
}

// The text to save, or undefined if it is not a code.
export function parse(text) {
  const parts = /^(\d{1,5})-(\d{1,5})-(\d{3,4})(?:-(\d{1,5})-(\d{1,5}))?-([a-z0-9]{2})$/.exec(text.trim().toLowerCase());
  if (!parts || check(parts.slice(1, 6).filter(part => part !== undefined).join("-")) !== parts[6]) return;
  const [won, lost, rating, roundsWon, roundsLost] = parts.slice(1, 6).map(part => Number(part ?? 0));
  if (Math.max(won, lost, roundsWon, roundsLost) > 65535 || rating < 500) return;
  return ["r", roundsWon, roundsLost, won, lost, rating].join(",");
}

function check(text) {
  const sum = Array.from(text).reduce((value, letter) => (value * 31 + letter.charCodeAt(0)) % 1296, 7);
  return sum.toString(36).padStart(2, "0");
}

export function watchSkill(canvas, release) {
  canvas.addEventListener("skill", event => {
    const [key, ...now] = event.detail.split(","), mine = code(...now);
    // After the frame that asked for it.
    setTimeout(() => {
      release();
      const typed = prompt("This is your skill. Copy the code to take it to another browser.\n\nTo bring one here, replace it with the code from there. That overwrites the skill in this browser.", mine);
      release();
      if (typed === null || typed.trim() === mine) return;
      const text = parse(typed);
      if (!text) return alert("That is not a skill code. Nothing was changed.");
      try { localStorage.setItem(PREFIX + key, text); }
      catch { return alert("Could not save your skill. Check browser storage and try again."); }
      location.reload();
    });
  });
}
