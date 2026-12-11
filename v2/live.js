/* Sammu Games 2.0 — Socket.IO bridge to the existing server */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const byId = (id) => document.getElementById(id);
  const MAX_CHAT_IMAGE = 1200 * 1024;
  let socket = null;
  let activeServer = null;
  let currentPlayers = [];
  let deviceId = localStorage.getItem("sammu-v2-device");
  if (!deviceId) {
    deviceId = (crypto.randomUUID ? crypto.randomUUID() : "dev-" + Date.now() + "-" + Math.random().toString(36).slice(2));
    localStorage.setItem("sammu-v2-device", deviceId);
  }
  const browserFp = [navigator.platform || "web", navigator.language || "en", screen.width + "x" + screen.height].join("|");

  function profile() {
    let name = (byId("username")?.value || byId("profileName")?.textContent || "Guest Player").trim().slice(0, 18);
    if (!name || name === "Guest Player") name = "Player_" + Math.floor(100 + Math.random() * 900);
    let avatar = "🦊";
    const picked = document.querySelector(".pick.selected");
    if (picked) avatar = picked.dataset.avatar || avatar;
    const image = byId("avatarPreview")?.querySelector("img");
    if (image && image.src.startsWith("data:image/")) avatar = image.src;
    return { username: name, avatar, deviceId, browserFp };
  }

  function status(text, ok = false) {
    const pill = document.querySelector(".top .online");
    if (pill) {
      pill.textContent = (ok ? "● " : "○ ") + text;
      pill.style.color = ok ? "#8ff0c5" : "#f3d99b";
      pill.style.borderColor = ok ? "#2c715b" : "#69552a";
    }
  }

  function showMessage(data) {
    const box = byId("chatBox");
    if (!box || !data) return;
    const item = document.createElement("div");
    item.className = "msg";
    const author = document.createElement("b");
    author.textContent = data.username || "SYSTEM";
    item.appendChild(author);
    if (data.text) item.appendChild(document.createTextNode(String(data.text)));
    if (data.imageUrl && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(data.imageUrl)) {
      const img = document.createElement("img");
      img.src = data.imageUrl;
      img.alt = "Shared image";
      img.loading = "lazy";
      img.style.cssText = "display:block;max-width:100%;max-height:240px;border-radius:10px;margin-top:7px";
      item.appendChild(img);
    }
    box.appendChild(item);
    while (box.children.length > 120) box.removeChild(box.firstChild);
    box.scrollTop = box.scrollHeight;
  }

  function renderServers(list) {
    const grid = byId("serverGrid");
    if (!grid || !Array.isArray(list)) return;
    const safeList = list.filter(s => s && (s.type === "official" || s.type === "custom"));
    grid.replaceChildren();
    safeList.forEach(srv => {
      const card = document.createElement("button");
      card.className = "server";
      card.type = "button";
      const state = document.createElement("span");
      state.className = "status";
      state.textContent = srv.expired ? "EXPIRED" : (Number(srv.count || 0) + "/" + Number(srv.max || 20));
      const icon = document.createElement("span");
      icon.className = "emoji";
      icon.textContent = srv.type === "custom" ? "🛠️" : "🌐";
      const title = document.createElement("strong");
      title.textContent = srv.name || "Community server";
      const meta = document.createElement("small");
      meta.textContent = (srv.type === "custom" ? "CUSTOM SERVER" : "OFFICIAL SERVER") + (srv.locked ? " · PASSWORD REQUIRED" : "") + (srv.daysLeft != null ? " · " + srv.daysLeft + " days left" : "");
      card.append(state, icon, title, meta);
      card.disabled = Boolean(srv.expired);
      card.addEventListener("click", () => enterServer(srv));
      grid.appendChild(card);
    });
  }

  function enterServer(srv) {
    if (!socket || !socket.connected) return alert("Server connection is not ready yet. Try again in a moment.");
    let password = "";
    if (srv.locked) {
      password = prompt("Private server password:");
      if (password === null) return;
    }
    activeServer = srv;
    socket.emit("verifyServerAccess", { serverId: srv.id, password, deviceId, browserFp });
  }

  function joinCurrentServer() {
    const p = profile();
    socket.emit("joinRoom", { username: p.username, avatar: p.avatar, deviceId, browserFp, isReconnect: true });
    const card = byId("chatCard");
    if (card) card.classList.remove("hide");
    const title = byId("roomTitle");
    if (title) title.textContent = activeServer?.name || "Server chat";
    const input = byId("chatInput");
    if (input) input.placeholder = "Message " + (activeServer?.name || "your room") + "…";
    showMessage({ username: "SYSTEM", text: "Connected to " + (activeServer?.name || "server") + ". Say hello!" });
    if (byId("chatCard")) byId("chatCard").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function installChatControls() {
    const form = byId("chatForm");
    if (!form) return;
    form.onsubmit = (event) => {
      event.preventDefault();
      const input = byId("chatInput");
      const text = input?.value.trim();
      if (!text) return;
      if (!socket?.connected || !activeServer) return showMessage({ username: "SYSTEM", text: "Join a server before chatting." });
      socket.emit("chatMessage", { text, username: profile().username, avatar: profile().avatar });
      input.value = "";
    };
    const send = form.querySelector("button");
    const upload = document.createElement("input");
    upload.type = "file";
    upload.accept = "image/png,image/jpeg,image/webp,image/gif";
    upload.hidden = true;
    upload.id = "liveChatUpload";
    const attach = document.createElement("button");
    attach.type = "button";
    attach.className = "btn secondary";
    attach.textContent = "＋";
    attach.title = "Share a photo or GIF";
    attach.style.padding = "9px 12px";
    attach.addEventListener("click", () => upload.click());
    upload.addEventListener("change", () => {
      const file = upload.files?.[0];
      if (!file) return;
      if (file.size > MAX_CHAT_IMAGE) {
        alert("Please choose an image or GIF smaller than 1.2 MB.");
        upload.value = "";
        return;
      }
      if (!socket?.connected || !activeServer) {
        alert("Join a server before sharing media.");
        upload.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => socket.emit("chatImage", { image: reader.result, caption: file.name.slice(0, 80), username: profile().username, avatar: profile().avatar });
      reader.readAsDataURL(file);
      upload.value = "";
    });
    form.insertBefore(attach, send);
    form.appendChild(upload);
  }

  function createCustomRoom() {
    if (!socket?.connected) return alert("Connect to the server first.");
    const name = byId("customName")?.value.trim();
    const p = profile();
    if (!name) return alert("Enter a room name.");
    if (p.username.startsWith("Player_")) return alert("Save your username in Profile first.");
    socket.emit("createCustomServer", { name, owner: p.username, theme: "cyber", deviceId, browserFp });
    const form = byId("customForm");
    if (form) form.classList.add("hide");
    const statusLine = byId("saveStatus");
    if (statusLine) statusLine.textContent = "Custom room request sent…";
  }

  function connect() {
    if (typeof window.io !== "function") {
      status("SOCKET CLIENT MISSING");
      return;
    }
    socket = window.io({ transports: ["websocket", "polling"], reconnection: true, reconnectionAttempts: Infinity, timeout: 10000 });
    socket.on("connect", () => {
      status("CONNECTED", true);
      socket.emit("checkOGSignature", { deviceId, browserFp });
      socket.emit("requestServerList");
      if (activeServer) {
        socket.emit("verifyServerAccess", { serverId: activeServer.id, password: "", deviceId, browserFp });
      }
    });
    socket.on("disconnect", () => status("RECONNECTING"));
    socket.on("connect_error", () => status("CONNECTION RETRY"));
    socket.on("serverListUpdate", renderServers);
    socket.on("serverAccessGranted", (srv) => {
      activeServer = srv;
      window.selectedServerId = srv.id;
      joinCurrentServer();
    });
    socket.on("serverAccessDenied", (message) => {
      const msg = String(message || "Access denied");
      if (/created with 7-day free trial/i.test(msg)) {
        showMessage({ username: "SYSTEM", text: msg });
        socket.emit("requestServerList");
      } else {
        alert(msg);
      }
    });
    socket.on("message", showMessage);
    socket.on("updatePlayers", (players) => {
      currentPlayers = Array.isArray(players) ? players : [];
      const roster = byId("rosterName");
      if (roster) {
        roster.textContent = currentPlayers.length ? currentPlayers.map(p => (p.avatar?.startsWith?.("data:image") ? "📸" : (p.avatar || "🙂")) + " " + p.username + (p.isHost ? " 👑" : "")).join(" · ") : "No players yet";
      }
      const subtitle = document.querySelector("#chatCard .sub");
      if (subtitle) subtitle.textContent = currentPlayers.length + " player(s) in this room";
    });
    socket.on("bannedNotice", (message) => {
      activeServer = null;
      alert(String(message || "Access blocked"));
    });
  }

  window.addEventListener("DOMContentLoaded", () => {
    installChatControls();
    const create = byId("addCustom");
    if (create) create.onclick = createCustomRoom;
    const leave = byId("leaveRoom");
    if (leave) leave.onclick = () => {
      activeServer = null;
      if (byId("chatCard")) byId("chatCard").classList.add("hide");
    };
    connect();
  });
})();