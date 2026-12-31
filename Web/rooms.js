/* Saltwall  •  invitation-only browser play. Only the host runs the round.
 * Signalling is idle until the player clicks Host or Join. No camera or microphone.
 * All data arriving on guest connections is parsed as player intent by the host.
 */
(() => {
  "use strict";
  const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const VERSION = "saltwall-0100-";
  const NETWORK = {secure: true, debug: 0, config: {
    iceServers: [{urls:"stun:stun.cloudflare.com:3478"}, {urls:"stun:stun.l.google.com:19302"}]
  }};
  const random = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), a => ALPHABET[a&31]).join("");
  const roomKey = () => new URLSearchParams(location.hash.slice(1)).get("room") || "";
  let peer, code, generation = 0, pending = [], active = new Map(), serial = 1, hosting = false;
  let opened = false, publicRoom = false, connectionTimer, disconnectionTimer;
  let diagnostic = "Idle";
  function record(text) {
    diagnostic = text;
    document.documentElement.dataset.session = text;
  }
  function enqueue(row) {
    if (pending.length > 256) pending.shift();
    pending.push(row);
  }
  function leave() {
    generation++;
    clearTimeout(connectionTimer);
    clearTimeout(disconnectionTimer);
    for (const c of active.values()) c.close();
    active.clear();
    if (peer) peer.destroy();
    peer = null;
    opened = false;
    hosting = false;
    publicRoom = false;
    serial = 1;
    pending = [];
    record("Idle");
    code = "";
  }
  function fail(why) {
    record(why);
    enqueue("error|0|" + why);
  }
  function watch(c, id) {
    const gen = generation;
    let registered = false, finished = false, allowance = 170, last = performance.now();
    const current = () => gen===generation;
    const end = () => {
      if (!current() || finished) return;
      finished = true;
      if (registered) {
        active.delete(id);
        enqueue("left|" + id);
        record(hosting ? "Host with " + active.size + " guests" : "Host closed");
      } else if (!hosting) fail("Could not reach the host. Check the invite or network.");
    };
    c.on("open",() => {
      if (!current() || finished) { c.close(); return; }
      if (hosting && active.size >= 9) {
        c.send("full");
        setTimeout(() => c.close(), 450);
        return;
      }
      active.set(id,c);
      registered = true;
      if (hosting) {
        enqueue("join|" + id);
        record("Host with " + active.size + " guests");
      } else {
        opened = true;
        clearTimeout(connectionTimer);
        record("Connected");
      }
    });
    c.on("data", payload => {
      if (!current() || finished || !registered) return;
      if (typeof payload!=="string" || payload.length>(hosting ? 210 : 3600)) return;
      if (hosting && !payload.startsWith("i|") && !payload.startsWith("g|") && !payload.startsWith("c|") && !payload.startsWith("b|")) return;
      if (!hosting && payload==="full") { fail("All ten places are taken."); return; }
      const now = performance.now();
      allowance = Math.min(170, allowance + (now-last)*.11);
      last = now;
      if (allowance < 1) return;
      allowance -= 1;
      enqueue("data|" + id + "|" + payload);
    });
    c.on("error",end);
    c.on("close",end);
    c.on("iceStateChanged",s => {
      if (s==="failed" || s==="closed") end();
    });
  }
  function start(method, key) {
    leave();
    hosting = method==="host";
    code = hosting ? random(8) : String(key).toUpperCase();
    const gen = generation;
    if (!window.Peer || !window.RTCPeerConnection || !window.isSecureContext) {
      fail("Online rooms require a secure browser and WebRTC.");
      return "";
    }
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
      fail("Enter the eight characters in the invite.");
      return "";
    }
    record("Connecting to signalling");
    const id = hosting ? VERSION+code : VERSION+"guest-"+random(16);
    try {
      peer = new window.Peer(id,NETWORK);
      connectionTimer = setTimeout(() => {
        if (gen!==generation || opened) return;
        fail(hosting ? "Room service unavailable. You can still practice." : "Direct link failed. Try a different network.");
      },18000);
      peer.on("open",() => {
        if (gen!==generation) return;
        clearTimeout(disconnectionTimer);
        publicRoom = true;
        if (hosting) {
          opened = true;
          clearTimeout(connectionTimer);
          enqueue("ready|0|"+code);
          record("Room open");
        } else if (!opened) {
          record("Reaching host");
          const c = peer.connect(VERSION+code,{label:"control",serialization:"raw",reliable:false});
          if (c) watch(c,1);
          else fail("Cannot contact this host.");
        }
      });
      peer.on("connection", c => {
        if (gen!==generation || !hosting || c.label!=="control" || c.serialization!=="raw") {
          c.close();
          return;
        }
        watch(c, ++serial);
      });
      peer.on("disconnected",() => {
        if (gen!==generation) return;
        publicRoom = false;
        disconnectionTimer = setTimeout(()=>{
          if (gen===generation && peer && !peer.destroyed && peer.disconnected) {
            try { peer.reconnect(); } catch {}
          }
        },1700);
      });
      peer.on("error", err => {
        if (gen!==generation) return;
        if (opened && (err.type==="peer-unavailable" || err.type==="webrtc" || err.type==="network")) return;
        const reason = {
          "peer-unavailable":"Room not found. Check that the host has the game open.",
          "unavailable-id":"This code is already in use. Host again.",
          "network":"The room service could not be reached.",
          "server-error":"Room service unavailable. Practice is still available.",
          "socket-error":"Room service unavailable. Check your connection."
        }[err.type];
        if (!opened) fail(reason || "Connection failed. Please try again.");
      });
    } catch { fail("The browser could not open a connection."); }
    return code;
  }
  function send(id,data) {
    for (const [n,c] of active) {
      if ((id!==0 && id!==n) || !c.open) continue;
      if ((data.startsWith("s|") || data.startsWith("i|")) && (c.dataChannel?.bufferedAmount||0)>65536) continue;
      try { c.send(data); } catch { c.close(); }
    }
  }
  function pull() {
    if (!pending.length) return "";
    const events = pending;
    pending = [];
    return events.join("\n");
  }
  function invite() {
    if (!code) return "";
    return location.origin + location.pathname + "#room=" + code;
  }
  window.GCCRoom = {start, leave, send, pull, invite, roomKey,
    status:()=>diagnostic, listed:()=>publicRoom,
    copy: async () => {
      try { await navigator.clipboard.writeText(invite()); enqueue("copied|0"); }
      catch { enqueue("nocopy|0"); }
    }};
  window.addEventListener("pagehide",leave);
})();

