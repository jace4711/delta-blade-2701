import { watchPads } from "./pads.js";

// Only the guest can press the virtual pad buttons in game/settings.blood.
const keys = new Map(Object.entries({ ArrowLeft: 192, ArrowRight: 193, ArrowUp: 194, ArrowDown: 195, KeyK: 196, KeyL: 197 }));

export function connect(token, canvas, word, game) {
  const url = "/signal/" + token;
  const relay = new URLSearchParams(location.search).has("relay");
  const peer = new RTCPeerConnection({ iceTransportPolicy: relay ? "relay" : "all" });
  const events = new EventSource(url);
  const held = new Set();
  let channel;
  const lobby = document.querySelector("#lobby");
  const notice = document.querySelector("#notice");
  const proceed = document.querySelector("#proceed");
  const invite = document.querySelector("#invite");
  const other = document.querySelector(game ? "#guest-state" : "#host-state");
  document.querySelector(game ? "#host-state" : "#guest-state").textContent = "You";
  document.querySelector("#controls").textContent = game
    ? "WASD to move · F to attack · G to throw"
    : "Arrows to move · K to attack · L to throw";
  other.textContent = "Waiting";
  other.parentElement.classList.add("waiting");
  notice.textContent = game ? "Send your friend the guest link and keep this tab open." : "Waiting for the host to open the lobby.";
  proceed.hidden = !game;
  lobby.oncancel = (event) => event.preventDefault();
  // Playlet listens on window, including while the dialog has focus.
  lobby.onkeydown = lobby.onkeyup = (event) => event.stopPropagation();
  lobby.showModal();
  word.remove();

  events.addEventListener("invites", ({ data }) => {
    if (!game) return;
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
    notice.textContent = game ? "Your friend is here. Choose an arena to play." : "You’re in! The host will choose an arena.";
    if (game) {
      proceed.disabled = false;
      proceed.onclick = () => {
        if (channel.readyState !== "open") return;
        channel.send("start");
        lobby.close();
        canvas.focus();
        game.tell(8, 251, 9, 251);
        watchPads(game.tell);
      };
    }
  }

  function release() {
    if (game) {
      for (const code of held) game.tell(9, code);
      held.clear();
      game.tell(8, 250, 9, 250);
    } else if (channel?.readyState === "open") channel.send("release");
  }

  function stop() {
    if (peer.signalingState === "closed") return;
    release();
    events.close();
    for (const sender of peer.getSenders()) sender.track?.stop();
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
    if (!game) {
      channel.onmessage = ({ data }) => {
        if (data === "start") lobby.close();
      };
    } else {
      channel.onmessage = ({ data }) => {
        if (lobby.open) return;
        if (data === "release") return release();
        if (typeof data !== "string") return;
        const [action, key] = data.split(" ");
        const code = keys.get(key);
        if (code === undefined || !["keydown", "keyup"].includes(action)) return;
        const down = action === "keydown";
        if (held.has(code) === down) return;
        if (down) held.add(code);
        else held.delete(code);
        game.tell(down ? 8 : 9, code);
      };
    }
  }

  if (game) {
    const stream = canvas.captureStream(60);
    peer.addTrack(stream.getVideoTracks()[0], stream);
    controls(peer.createDataChannel("controls"));
  } else {
    const video = document.createElement("video");
    video.autoplay = video.muted = video.playsInline = true;
    video.setAttribute("aria-label", canvas.getAttribute("aria-label"));
    video.style.cssText = "width:100%;height:100%;object-fit:contain";
    canvas.replaceWith(video);
    peer.ontrack = ({ streams }) => { video.srcObject = streams[0]; };
    peer.ondatachannel = ({ channel }) => controls(channel);
    for (const type of ["keydown", "keyup"]) {
      addEventListener(type, (e) => {
        if (type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey)) return;
        if (lobby.open || !keys.has(e.code) || channel?.readyState !== "open") return;
        e.preventDefault();
        if (!e.repeat) channel.send(type + " " + e.code);
      });
    }
    addEventListener("blur", release);
  }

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
        if (description.type !== (game ? "answer" : "offer")) return stop();
        await peer.setRemoteDescription(description);
        if (game) return;
      } else if (!game) return stop();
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
