import { watchPads } from "./pads.js";
import { bits, timeline } from "./rollback.js";

export function connect(token, canvas, word, game, host) {
  const url = "/signal/" + token;
  const relay = new URLSearchParams(location.search).has("relay");
  const peer = new RTCPeerConnection({ iceTransportPolicy: relay ? "relay" : "all" });
  const events = new EventSource(url);
  const match = timeline(host);
  let channel, running = false, starting = false;
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  const lobby = document.querySelector("#lobby");
  const notice = document.querySelector("#notice");
  const proceed = document.querySelector("#proceed");
  const invite = document.querySelector("#invite");
  const other = document.querySelector(host ? "#guest-state" : "#host-state");
  document.querySelector(host ? "#host-state" : "#guest-state").textContent = "You";
  document.querySelector("#controls").textContent = host
    ? "WASD to move · K for shurikens · L to attack · G to throw"
    : "Arrows to move · K to attack · L to throw";
  other.textContent = "Waiting";
  other.parentElement.classList.add("waiting");
  notice.textContent = host ? "Send your friend the guest link and keep this tab open." : "Waiting for the host to open the lobby.";
  proceed.hidden = !host;
  lobby.oncancel = (event) => event.preventDefault();
  // Playlet listens on window, including while the dialog has focus.
  lobby.onkeydown = lobby.onkeyup = (event) => event.stopPropagation();
  lobby.showModal();
  word.remove();

  events.addEventListener("invites", ({ data }) => {
    if (!host) return;
    const links = JSON.parse(data);
    const field = invite.querySelector("input");
    const copy = invite.querySelector("button");
    field.value = links[0];
    if (links.length > 1) {
      const network = document.createElement("select");
      network.setAttribute("aria-label", "Network address");
      for (const link of links) network.add(new Option(new URL(link).hostname, link));
      network.onchange = () => {
        field.value = network.value;
        copy.textContent = "Copy link";
      };
      invite.before(network);
    }
    invite.hidden = false;
    field.onclick = () => field.select();
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        copy.textContent = "Copied!";
      } catch {
        field.select();
        notice.textContent = "Copy the selected link using your keyboard.";
      }
    };
  });

  function ready() {
    other.textContent = "Connected";
    other.parentElement.classList.remove("waiting");
    notice.textContent = host ? "Your friend is here. Choose an arena to play." : "You’re in! The host will choose an arena.";
    if (host) {
      proceed.disabled = false;
      proceed.onclick = () => {
        if (channel.readyState !== "open") return;
        starting = proceed.disabled = true;
        channel.send(JSON.stringify({ seed }));
      };
    }
  }

  function begin(number) {
    running = true;
    lobby.close();
    canvas.focus();
    game.tell(8, 251, 9, 251);
    if (!host) game.tell(8, 252, 9, 252);
    bits(game, 160, number);
    game.frame(0);
    if (host) watchPads(game.tell);
    let next = performance.now();
    function loop(now) {
      if (!running) return;
      next = Math.max(next, now - 50);
      while (next <= now && !match.blocked) {
        match.tick(game, () => canvas.netInput, data => channel.send(data));
        next += match.interval;
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  function release() {
    game.tell(12, 8, 250, 9, 250);
  }
  if (!host) {
    const keys = new Map(Object.entries({ ArrowLeft: 192, ArrowRight: 193, ArrowUp: 194, ArrowDown: 195, KeyK: 196, KeyL: 197 }));
    for (const type of ["keydown", "keyup"]) {
      addEventListener(type, e => {
        if (!running || !keys.has(e.code) || e.repeat) return;
        if (type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey)) return;
        e.preventDefault();
        game.tell(type === "keydown" ? 8 : 9, keys.get(e.code));
      });
    }
    addEventListener("blur", release);
  }

  function stop() {
    if (peer.signalingState === "closed") return;
    release();
    events.close();
    running = false;
    peer.close();
    if (!lobby.open) lobby.showModal();
    other.textContent = "Offline";
    other.parentElement.classList.add("waiting");
    notice.textContent = "Connection closed. Both players can rejoin using the same links.";
    proceed.hidden = proceed.disabled = false;
    proceed.textContent = "Rejoin lobby";
    proceed.onclick = () => location.reload();
  }

  function controls(link) {
    channel = link;
    channel.onclose = stop;
    channel.onopen = ready;
    if (channel.readyState === "open") ready();
    channel.onmessage = ({ data }) => {
      if (typeof data !== "string" || data.length > 100) return stop();
      try {
        const packet = JSON.parse(data);
        if (running) {
          if (!match.receive(packet)) stop();
        } else if (!host && Number.isInteger(packet?.seed) && packet.seed > 0 && packet.seed <= 0xffffffff) {
          channel.send("true");
          begin(packet.seed);
        } else if (host && packet === true && starting) {
          begin(seed);
        } else stop();
      } catch (error) {
        console.error(error);
        stop();
      }
    };
  }

  if (host) controls(peer.createDataChannel("rollback-v2"));
  else peer.ondatachannel = ({ channel: link }) => {
    if (link.label !== "rollback-v2" || channel) return stop();
    controls(link);
  };

  addEventListener("pagehide", stop);
  events.onerror = stop;
  events.addEventListener("ice", ({ data }) => {
    try {
      notice.textContent = "Both players are here. Connecting…";
      peer.setConfiguration({ iceServers: JSON.parse(data), iceTransportPolicy: relay ? "relay" : "all" });
    } catch (error) {
      console.error(error);
      stop();
    }
  });
  peer.onconnectionstatechange = () => {
    if (peer.connectionState === "disconnected") release();
    if (peer.connectionState === "failed") stop();
  };
  // Send a complete description so candidates cannot overtake the offer.
  events.onmessage = async ({ data }) => {
    try {
      notice.textContent = "Both players are here. Connecting…";
      if (data !== "ready") {
        const description = JSON.parse(data);
        if (description.type !== (host ? "answer" : "offer")) return stop();
        await peer.setRemoteDescription(description);
        if (host) return;
      } else if (!host) return stop();
      await peer.setLocalDescription();
      if (peer.iceGatheringState !== "complete") {
        await new Promise((resolve) => {
          peer.onicegatheringstatechange = () => {
            if (peer.iceGatheringState === "complete") resolve();
          };
        });
      }
      if (relay && !peer.localDescription.sdp.includes(" typ relay ")) {
        stop();
        notice.textContent = "No TURN relay available";
        return;
      }
      const response = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(peer.localDescription),
      });
      if (!response.ok) stop();
    } catch (error) {
      console.error(error);
      stop();
    }
  };
}
