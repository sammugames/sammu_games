"use strict";
module.exports = function registerSammuAI(app, io) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || "";
  const apiToken = process.env.CLOUDFLARE_API_TOKEN || "";
  const gatewayId = process.env.CF_AI_GATEWAY_ID || "default";
  const chatModel = process.env.SAMMU_AI_CHAT_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
  const configured = Boolean(accountId && apiToken);
  const base = accountId ? "https://api.cloudflare.com/client/v4/accounts/" + encodeURIComponent(accountId) : "";
  const conversations = new Map();
  const limits = new Map();
  const MAX_PROMPT = 1400;
  const MAX_IMAGE_B64 = 4 * 1024 * 1024;

  app.get("/api/sammu-ai/status", (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ ok: true, configured, chat: configured, image: configured, mode: chatModel.startsWith("dynamic/") ? "gateway-fallback" : "workers-ai", name: "Sammu AI" });
  });

  function joinedRoom(socket) {
    const roomId = String(socket.activeServerId || "");
    if (!roomId || roomId === "global") return "";
    const members = io.sockets.adapter.rooms.get(roomId);
    return members && members.has(socket.id) ? roomId : "";
  }

  function allow(socket, kind) {
    const now = Date.now();
    const item = limits.get(socket.id) || { chat: [], image: [] };
    const windowMs = kind === "image" ? 10 * 60 * 1000 : 2 * 60 * 1000;
    const cap = kind === "image" ? 2 : 8;
    item[kind] = item[kind].filter(t => now - t < windowMs);
    if (item[kind].length >= cap) { limits.set(socket.id, item); return false; }
    item[kind].push(now);
    limits.set(socket.id, item);
    return true;
  }

  function emitReply(socket, text) {
    socket.emit("sammuAiReply", { username: "Sammu AI", text: String(text || "").slice(0, 1800) });
  }

  async function askModel(messages) {
    if (!configured) throw new Error("Sammu AI is not configured yet. The site owner needs to add Cloudflare AI environment variables.");
    const response = await fetch(base + "/ai/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiToken, "Content-Type": "application/json", "cf-aig-gateway-id": gatewayId },
      body: JSON.stringify({ model: chatModel, messages, max_tokens: 420, temperature: 0.85, stream: false }),
      signal: AbortSignal.timeout(30000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const code = data && data.errors && data.errors[0] && data.errors[0].code;
      throw new Error("AI provider is busy or unavailable (" + response.status + (code ? ", code " + code : "") + "). Try again shortly.");
    }
    const answer = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (typeof answer !== "string" || !answer.trim()) throw new Error("AI returned an empty reply. Try again.");
    return answer.trim().slice(0, 1800);
  }

  async function generateImage(prompt) {
    if (!configured) throw new Error("Sammu AI image generation is not configured yet.");
    const response = await fetch(base + "/ai/run/@cf/black-forest-labs/flux-1-schnell", {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiToken, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, steps: 4 }),
      signal: AbortSignal.timeout(90000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
      const code = data && data.errors && data.errors[0] && data.errors[0].code;
      throw new Error("Image generator is busy or unavailable (" + response.status + (code ? ", code " + code : "") + ").");
    }
    const raw = typeof data.result === "string" ? data.result : (data.result && (data.result.image || data.result.data)) || data.image;
    if (typeof raw !== "string" || raw.length < 100 || raw.length > MAX_IMAGE_B64) throw new Error("The image service returned an unsupported image size.");
    return "data:image/png;base64," + raw;
  }

  io.on("connection", (socket) => {
    socket.on("disconnect", () => { conversations.delete(socket.id); limits.delete(socket.id); });

    socket.on("sammuAiChat", async (payload) => {
      const roomId = joinedRoom(socket);
      if (!roomId) return emitReply(socket, "Pehle kisi Sammu server mein join karo, phir main wahin chat karunga. 😄");
      if (!allow(socket, "chat")) return emitReply(socket, "Thoda slow, speedrunner! 2 minutes mein 8 AI messages allowed hain.");
      const text = payload && typeof payload.text === "string" ? payload.text.trim().slice(0, MAX_PROMPT) : "";
      if (!text) return emitReply(socket, "Bol kya karna hai? @sammu help se commands dekh lo.");
      if (!configured) return emitReply(socket, "Main abhi setup mode mein hoon. Owner ko Cloudflare AI keys hosting ke Environment settings mein add karni hongi.");
      const system = [
        "You are Sammu AI, the witty, helpful community bot inside Sammu Games / SammuVerse.",
        "Speak naturally in friendly Hinglish or the language the player uses. Be playful and clever, never cruel, bullying, hateful, or sexually explicit.",
        "This is a teen-friendly gaming community. Keep content age-appropriate; do not provide instructions for dangerous activities, weapons, drugs, self-harm, or sexual content.",
        "You can chat, explain games, suggest safe game ideas, and help players understand Sammu Games. Do not claim you executed a site action unless the server actually did it.",
        "Never ask for passwords, API keys, private contact details, or account secrets. Never claim to be human.",
        "You cannot execute arbitrary code, shell commands, bans, mutes, payments, or account changes. If asked, explain that those actions are not available to you."
      ].join(" ");
      const history = conversations.get(socket.id) || [];
      const messages = [{ role: "system", content: system }, ...history.slice(-8), { role: "user", content: text }];
      try {
        socket.emit("sammuAiThinking", { text: "Sammu AI is thinking…" });
        const answer = await askModel(messages);
        conversations.set(socket.id, [...history, { role: "user", content: text }, { role: "assistant", content: answer }].slice(-10));
        io.to(roomId).emit("message", { username: "Sammu AI", text: answer, _serverId: roomId });
      } catch (err) {
        emitReply(socket, err && err.message ? err.message : "AI temporarily unavailable. Try again.");
      }
    });

    socket.on("sammuAiImage", async (payload) => {
      const roomId = joinedRoom(socket);
      if (!roomId) return emitReply(socket, "Image banane ke liye pehle server join karo.");
      if (!allow(socket, "image")) return emitReply(socket, "Image cooldown active hai — 10 minutes mein 2 generations. Thodi der baad try karna.");
      const prompt = payload && typeof payload.prompt === "string" ? payload.prompt.trim().slice(0, MAX_PROMPT) : "";
      if (prompt.length < 4) return emitReply(socket, "Image mein kya dikhana hai? Example: @sammu image bana do neon dragon in space.");
      if (/(porn|nude|naked|sexual|gore|graphic violence|self.?harm|suicide|weapon|gun|bomb)/i.test(prompt)) return emitReply(socket, "Is type ki image main generate nahi kar sakta. Safe, fun gaming artwork try karo.");
      if (!configured) return emitReply(socket, "Image generator abhi setup nahi hua. Owner ko Cloudflare AI environment variables add karne honge.");
      socket.emit("sammuAiThinking", { text: "Sammu AI is creating your image… ✨" });
      try {
        const imageUrl = await generateImage(prompt);
        io.to(roomId).emit("message", { username: "Sammu AI", text: "✨ Generated for the room: " + prompt.slice(0, 180), imageUrl, _serverId: roomId });
      } catch (err) {
        emitReply(socket, err && err.message ? err.message : "Image generation failed. Try a simpler prompt.");
      }
    });
  });
};
