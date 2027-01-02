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

// Only durable game records belong in a backup. Other games can share this origin.
const keys = [
  "settings", "arena", "rules", "rating", "rating-rodman", "unrated-rating", "unrated-rating-rodman",
  "campaign-done", ...Array.from({ length: 14 }, (_, i) => "campaign-slot-" + (i + 1)),
];

function valid(key, value) {
  if (!keys.includes(key) || typeof value !== "string" || value.length > 1024) return false;
  if (key === "arena") {
    const a = JSON.parse(value);
    return Number.isInteger(a?.arena) && a.arena >= 0 && a.arena <= 13 &&
      Number.isInteger(a.mode) && a.mode >= 0 && a.mode <= 7 && typeof a.drop === "boolean" && Object.keys(a).length === 3;
  }
  // How fast swords come back and the jetpack fills, how many more swords, the speed and the health.
  if (key === "rules") return /^[0-6],[0-6],[0-2],[0-6],[0-4](,[01],[01])?$/.test(value);
  const parts = value.split(",");
  if (key === "settings") {
    return parts.every(p => /^\d{1,3}$/.test(p)) && [0, 30, 31, 31, 32, 36, 36][Number(parts[0])] === parts.length &&
      (parts.length === 30 || ["0", "1"].includes(parts[30]));
  }
  if (key.startsWith("campaign-")) {
    const now = parts[0] === "v4"; // Seven levels, and since the seventh skill two more numbers, and then four players.
    const second = parts[0] === "v3";
    const exact = now || second || parts[0] === "v2";
    const fields = exact ? parts.slice(1) : parts;
    if (now ? ![35, 37, 56, 64].includes(fields.length) : exact ? fields.length !== (second ? 30 : 25) : ![7, 9, 15, 19, 25].includes(fields.length)) return false;
    return fields[0] >= 1 && fields[0] <= (now ? 7 : 6) && fields.every((p, i) =>
      /^\d{1,10}$/.test(p) && Number(p) <= (exact && i >= 1 && i <= (now ? 14 : 12) ? 2147483647 : 65535));
  }
  const counts = parts[0] === "r" ? 5 : 2;
  const numbers = parts.slice(counts === 5 ? 1 : 0);
  const history = parts.slice(counts);
  return numbers.every(p => /^\d{1,5}$/.test(p) && Number(p) <= 65535) &&
    history.length >= 1 && history.length <= 60 && history.every(p => p >= 500 && p <= 9999);
}

export function backup(storage) {
  const saves = Object.fromEntries(keys.map(key => [key, storage.getItem(PREFIX + key)]).filter(([, value]) => value !== null));
  if (!Object.keys(saves).length) throw new Error("No saved progress or settings yet.");
  return JSON.stringify({ game: "last-strike", version: 1, saves }, null, 2);
}

export function restore(storage, text, approve) {
  const { game, version, saves } = JSON.parse(text) ?? {};
  if (!["last-strike", "delta-blade-2701"].includes(game) || version !== 1 || !saves || typeof saves !== "object" || Array.isArray(saves)) {
    throw new Error("Choose a Last Strike JSON backup.");
  }
  const entries = Object.entries(saves);
  if (!entries.length || !entries.every(([key, value]) => valid(key, value))) {
    throw new Error("Invalid save data. Nothing was changed.");
  }
  const before = entries.map(([key]) => storage.getItem(PREFIX + key));
  if (!approve()) return false;
  let written = 0;
  try {
    for (const [key, value] of entries) {
      storage.setItem(PREFIX + key, value);
      written++;
    }
  } catch {
    try {
      while (written > 0) {
        const i = --written, key = PREFIX + entries[i][0];
        if (before[i] === null) storage.removeItem(key);
        else storage.setItem(key, before[i]);
      }
    } catch {
      throw new Error("Storage failed during recovery. Some saves may have changed.");
    }
    throw new Error("Could not save the import. Previous saves were kept.");
  }
  return true;
}

export function watchSkill(canvas, release, reload, room) {
  const dialog = document.querySelector("#saves");
  const status = dialog.querySelector('[role="status"]');
  const file = dialog.querySelector("#save-file");
  dialog.onclose = () => {
    release();
    canvas.focus();
  };
  dialog.querySelector("#export-save").onclick = () => {
    try {
      const link = document.createElement("a");
      link.download = "last-strike.json";
      link.href = URL.createObjectURL(new Blob([backup(localStorage)], { type: "application/json" }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      status.textContent = "Download requested. Keep the file somewhere safe.";
    } catch (error) { status.textContent = error.message; }
  };
  dialog.querySelector("#import-save").onclick = () => file.click();
  file.onchange = async () => {
    const [selected] = file.files;
    file.value = "";
    if (!selected) return;
    try {
      if (selected.size > 65536) throw new Error("This file is too large to be a game save.");
      const text = await selected.text();
      if (!dialog.open) return;
      const ok = restore(localStorage, text, () => confirm("Replace matching saves and settings with this backup? Other saves will stay. The game will restart and any current match will end."));
      if (ok) reload();
      else status.textContent = "Import cancelled. Nothing was changed.";
    } catch (error) {
      status.textContent = error instanceof SyntaxError ? "Invalid JSON. Nothing was changed." : error.message;
    }
  };
  canvas.addEventListener("skill", event => {
    const [key, ...now] = event.detail.split(","), mine = code(...now);
    function transfer() {
      release();
      const typed = prompt("This is your skill. Copy the code to take it to another browser.\n\nTo bring one here, replace it with the code from there. That overwrites the skill in this browser.", mine);
      release();
      if (typed === null || typed.trim() === mine) return;
      const text = parse(typed);
      if (!text) return alert("That is not a skill code. Nothing was changed.");
      try { localStorage.setItem(PREFIX + key, text); }
      catch { return alert("Could not save your skill. Check browser storage and try again."); }
      location.reload();
    }
    if (room) return setTimeout(transfer);
    release();
    status.textContent = "";
    dialog.querySelector("#skill-code").onclick = transfer;
    dialog.querySelector("#reset-skill").onclick = () => {
      if (!confirm("Reset your skill, match record and skill history? The next ten matches place you again. This cannot be undone. The campaign and settings stay. The game will restart and any current match will end.")) return;
      try { for (const name of [key, "unrated-" + key]) localStorage.removeItem(PREFIX + name); }
      catch { status.textContent = "Could not reset your skill. Check browser storage and try again."; return; }
      reload();
    };
    dialog.showModal();
  });
}
