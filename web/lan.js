// Playlet's USB key codes for the right keyboard. Never forward arbitrary game events.
const keys = new Map(Object.entries({ ArrowLeft: 80, ArrowRight: 79, ArrowUp: 82, ArrowDown: 81, KeyK: 14, KeyL: 15 }));

export function connect(token, canvas, word, game) {
  const url = "/signal/" + token;
  const relay = new URLSearchParams(location.search).has("relay");
  const peer = new RTCPeerConnection({ iceTransportPolicy: relay ? "relay" : "all" });
  const events = new EventSource(url);
  const held = new Set();
  let channel;
  word.style.cssText = "inset:0 0 auto;margin:0;padding:4px;background:#0b0d16cc;pointer-events:none";
  word.textContent = game ? "Waiting for guest · Enter opens the lobby" : "Connecting to host…";

  function release() {
    if (game) {
      for (const code of held) game.tell(2, code);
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
    word.textContent = "Disconnected · Reload both links to reconnect";
  }

  function controls(link) {
    channel = link;
    channel.onclose = stop;
    channel.onopen = () => {
      word.textContent = game ? "Guest connected · Enter opens the lobby" : "Arrows to move · K to join/attack · L to leave/throw";
    };
    if (game) {
      channel.onmessage = ({ data }) => {
        if (data === "release") return release();
        if (typeof data !== "string") return;
        const [action, key] = data.split(" ");
        const code = keys.get(key);
        if (!code || !["keydown", "keyup"].includes(action)) return;
        const down = action === "keydown";
        if (held.has(code) === down) return;
        if (down) held.add(code);
        else held.delete(code);
        game.tell(down ? 1 : 2, code);
        if (key === "KeyK") word.textContent = "";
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
        if (!keys.has(e.code) || channel?.readyState !== "open") return;
        e.preventDefault();
        if (!e.repeat) channel.send(type + " " + e.code);
        if (e.code === "KeyK") word.textContent = "";
      });
    }
    addEventListener("blur", release);
  }

  addEventListener("pagehide", stop);
  events.onerror = stop;
  events.addEventListener("ice", ({ data }) => {
    try {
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
        word.textContent = "No TURN relay available";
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
