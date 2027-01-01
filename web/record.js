// F4 records matches, so that bots can learn from them. Nothing leaves this browser until somebody saves the file.
// The game sends a part of up to ten seconds at a time; see `game/record.blood`.

const KEY = "delta-blade-2701-record";
const wait = request => new Promise((done, fail) => {
  request.onsuccess = () => done(request.result);
  request.onerror = () => fail(request.error);
});
async function parts(mode) {
  const open = indexedDB.open("delta-blade-2701-matches", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("parts", { autoIncrement: true });
  return (await wait(open)).transaction("parts", mode).objectStore("parts");
}

export function watchRecord(canvas, toggle, hold) {
  const box = document.querySelector("#record"), text = box.querySelector("span");
  const keep = box.querySelector(".keep"), drop = box.querySelector(".drop");
  // Rules change, so a part belongs to the commit that it was played with.
  const build = box.dataset.build;
  const session = crypto.randomUUID?.() ?? String(Date.now());
  let on = false, seconds = 0, sure, since = 0, folder = false;
  const show = () => {
    box.hidden = !on;
    text.textContent = "● REC " + (seconds < 60 ? Math.round(seconds) + " s" : Math.floor(seconds / 60) + " min") + (folder ? ", saved in the recordings folder" : "");
    keep.disabled = drop.disabled = !seconds;
    drop.textContent = sure ? "Really delete?" : "Delete";
  };
  const fail = error => { console.error("Recording", error); text.textContent = "● REC FAILED: " + error.message; };
  const calm = () => { clearTimeout(sure); sure = undefined; };
  function turn() {
    on = !on;
    toggle();
    try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* It just does not stay on. */ }
    show();
  }
  addEventListener("keydown", event => {
    if (event.key !== "F4" || event.altKey || event.ctrlKey) return;
    event.preventDefault();
    if (event.repeat) return;
    since = performance.now();
    hold(true);
  }, true);
  addEventListener("keyup", event => {
    if (event.key !== "F4") return;
    hold(false);
    // Holding it is for something else.
    if (since && performance.now() - since < 500) turn();
    since = 0;
  }, true);
  canvas.addEventListener("fight", event => box.classList.toggle("fight", event.detail));
  canvas.addEventListener("match", async event => {
    try {
      const line = [build, session, Date.now(), event.detail].join(";") + "\n";
      const packed = new Blob([line]).stream().pipeThrough(new CompressionStream("gzip"));
      const data = await new Response(packed).arrayBuffer();
      const ticks = event.detail.split(";")[4].length / 16;
      await wait((await parts("readwrite")).add({ data, ticks }));
      seconds += ticks / 60;
      // The server on this computer, `tools/serve.mjs`, writes it into a folder. No other place takes it.
      if (["localhost", "127.0.0.1"].includes(location.hostname)) {
        folder = await fetch("/recording", { method: "POST", body: data }).then(answer => answer.status === 204, () => false);
      }
      show();
    } catch (error) { fail(error); }
  });
  keep.onclick = async () => {
    try {
      // Several gzip files after each other are one gzip file.
      const all = await wait((await parts("readonly")).getAll());
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob(all.map(part => part.data)));
      link.download = "last-strike-matches-" + new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-") + ".gz";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch (error) { fail(error); }
    canvas.focus();
  };
  drop.onclick = async () => {
    if (!sure) {
      sure = setTimeout(() => { calm(); show(); }, 4000);
      return show();
    }
    calm();
    try {
      await wait((await parts("readwrite")).clear());
      seconds = 0;
      show();
    } catch (error) { fail(error); }
    canvas.focus();
  };
  (async () => {
    for (const part of await wait((await parts("readonly")).getAll())) seconds += part.ticks / 60;
    show();
  })().catch(fail);
  let was = "0";
  try { was = localStorage.getItem(KEY); } catch { /* Off. */ }
  if (was === "1") turn();
}
