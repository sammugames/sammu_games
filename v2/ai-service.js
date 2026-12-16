"use strict";

// Multi-provider Sammu AI. All credentials are read only from server environment variables.
module.exports = function registerSammuAI(app, io) {
  const env = process.env;
  const cf = {
    accountId: env.CLOUDFLARE_ACCOUNT_ID || "",
    token: env.CLOUDFLARE_API_TOKEN || "",
    gatewayId: env.CF_AI_GATEWAY_ID || "default",
    model: env.SAMMU_AI_CHAT_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
  };
  const keys = {
    cloudflare: Boolean(cf.accountId && cf.token),
    gemini: Boolean(env.GEMINI_API_KEY || env.GOOGLE_GEMINI_API_KEY),
    huggingface: Boolean(env.HF_TOKEN || env.HUGGINGFACE_API_KEY),
    hackclub: Boolean(env.HACKCLUB_API_KEY || env.HACKCLUB_AI_API_KEY)
  };
  const cfBase = cf.accountId ? "https://api.cloudflare.com/client/v4/accounts/" + encodeURIComponent(cf.accountId) : "";
  const conversations = new Map();
  const limits = new Map();
  const MAX_PROMPT = 1400;
  const MAX_IMAGE_B64 = 4 * 1024 * 1024;
  const defaultOrder = ["cloudflare", "gemini", "huggingface", "hackclub"];
  const providerOrder = (env.SAMMU_AI_PROVIDER_ORDER || defaultOrder.join(","))
    .split(",").map(x => x.trim().toLowerCase())
    .filter((x, i, a) => defaultOrder.includes(x) && a.indexOf(x) === i);

  app.get("/api/sammu-ai/status", (_req, res) => {
    res.set("Cache-Control", "no-store");
    const available = providerOrder.filter(name => keys[name]);
    res.json({
      ok: true,
      configured: available.length > 0,
      chat: available.length > 0,
      image: keys.cloudflare,
      providers: available,
      mode: "multi-provider-fallback",
      name: "Sammu AI"
    });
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

  function emitReply(socket, message) {
    socket.emit("sammuAiReply", { username: "Sammu AI", text: String(message || "").slice(0, 1800) });
  }

  async function postJson(url, token, body, extraHeaders) {
    const response = await fetch(url, {
      method: "POST",
      headers: Object.assign({
        "Authorization": "Bearer " + token,
        "Content-Type": "application/json"
      }, extraHeaders || {}),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data && (data.error && (data.error.message || data.error) || data.message);
      throw new Error("HTTP " + response.status + (detail ? ": " + String(detail).slice(0, 180) : ""));
    }
    return data;
  }

  function readOpenAIText(data) {
    const answer = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (typeof answer !== "string" || !answer.trim()) throw new Error("Provider returned an empty reply.");
    return answer.trim().slice(0, 1800);
  }

  async function callCloudflare(messages) {
    const data = await postJson(cfBase + "/ai/v1/chat/completions", cf.token, {
      model: cf.model, messages, max_tokens: 420, temperature: 0.85, stream: false
    }, { "cf-aig-gateway-id": cf.gatewayId });
    return readOpenAIText(data);
  }

  async function callGemini(messages) {
    const token = env.GEMINI_API_KEY || env.GOOGLE_GEMINI_API_KEY;
    const model = env.SAMMU_GEMINI_MODEL || "gemini-2.5-flash";
    const contents = [];
    let systemInstruction = "";
    for (const item of messages) {
      if (item.role === "system") { systemInstruction += (systemInstruction ? "\\n" : "") + item.content; continue; }
      contents.push({ role: item.role === "assistant" ? "model" : "user", parts: [{ text: item.content }] });
    }
    const body = { contents, generationConfig: { maxOutputTokens: 420, temperature: 0.85 } };
    if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction }] };
    const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(token);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error("HTTP " + response.status + (data.error && data.error.message ? ": " + data.error.message.slice(0, 180) : ""));
    const answer = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
      && data.candidates[0].content.parts.map(part => part.text || "").join("");
    if (typeof answer !== "string" || !answer.trim()) throw new Error("Provider returned an empty reply.");
    return answer.trim().slice(0, 1800);
  }

  async function callOpenAICompatible(provider, messages) {
    let url, token, model;
    if (provider === "huggingface") {
      token = env.HF_TOKEN || env.HUGGINGFACE_API_KEY;
      url = "https://router.huggingface.co/v1/chat/completions";
      model = env.SAMMU_HF_MODEL || "openai/gpt-oss-20b:fastest";
    } else {
      token = env.HACKCLUB_API_KEY || env.HACKCLUB_AI_API_KEY;
      url = "https://ai.hackclub.com/proxy/v1/chat/completions";
      model = env.SAMMU_HACKCLUB_MODEL || "qwen/qwen3-32b";
    }
    const data = await postJson(url, token, { model, messages, max_tokens: 420, temperature: 0.85, stream: false });
    return readOpenAIText(data);
  }

  async function askModel(messages) {
    const available = providerOrder.filter(name => keys[name]);
    if (!available.length) throw new Error("Sammu AI setup pending: add at least one provider key in the hosting Environment settings.");
    const failures = [];
    for (const provider of available) {
      try {
        const answer = provider === "cloudflare" ? await callCloudflare(messages)
          : provider === "gemini" ? await callGemini(messages)
          : await callOpenAICompatible(provider, messages);
        return { answer, provider };
      } catch (err) {
        failures.push(provider + ": " + String(err && err.message || "unavailable").slice(0, 220));
      }
    }
    throw new Error("All configured AI providers are temporarily unavailable. " + failures.join(" | "));
  }

  async function generateImage(prompt) {
    if (!keys.cloudflare) throw new Error("Image generation currently needs Cloudflare Workers AI credentials.");
    const response = await fetch(cfBase + "/ai/run/@cf/black-forest-labs/flux-1-schnell", {
      method: "POST",
      headers: { "Authorization": "Bearer " + cf.token, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, steps: 4 }),
      signal: AbortSignal.timeout(90000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
      const code = data && data.errors && data.errors[0] && data.errors[0].code;
      throw new Error("Image generator unavailable (" + response.status + (code ? ", code " + code : "") + ").");
    }
    const raw = typeof data.result === "string" ? data.result : (data.result && (data.result.image || data.result.data)) || data.image;
    if (typeof raw !== "string" || raw.length < 100 || raw.length > MAX_IMAGE_B64) throw new Error("Image service returned an unsupported image size.");
    return "data:image/png;base64," + raw;
  }

  io.on("connection", socket => {
    socket.on("disconnect", () => { conversations.delete(socket.id); limits.delete(socket.id); });

    socket.on("sammuAiChat", async payload => {
      const roomId = joinedRoom(socket);
      if (!roomId) return emitReply(socket, "Pehle kisi Sammu server mein join karo, phir main wahin chat karunga. 😄");
      if (!allow(socket, "chat")) return emitReply(socket, "Thoda slow, speedrunner! 2 minutes mein 8 AI messages allowed hain.");
      const prompt = payload && typeof payload.text === "string" ? payload.text.trim().slice(0, MAX_PROMPT) : "";
      if (!prompt) return emitReply(socket, "Bol kya karna hai? @sammu help se commands dekh lo.");
      const system = [
        "You are Sammu AI, the witty, helpful community bot inside Sammu Games / SammuVerse.",
        "Speak naturally in friendly Hinglish or the language the player uses. Be playful and clever, never cruel, bullying, hateful, or sexually explicit.",
        "This is a teen-friendly gaming community. Keep content age-appropriate; do not provide instructions for dangerous activities, weapons, drugs, self-harm, or sexual content.",
        "You can chat, explain games, suggest safe game ideas, and help players understand Sammu Games. Do not claim you executed a site action unless the server actually did it.",
        "Never ask for passwords, API keys, private contact details, or account secrets. Never claim to be human.",
        "You cannot execute arbitrary code, shell commands, bans, mutes, payments, or account changes. If asked, explain that those actions are not available to you."
      ].join(" ");
      const history = conversations.get(socket.id) || [];
      const messages = [{ role: "system", content: system }, ...history.slice(-8), { role: "user", content: prompt }];
      try {
        socket.emit("sammuAiThinking", { text: "Sammu AI is thinking…" });
        const result = await askModel(messages);
        conversations.set(socket.id, [...history, { role: "user", content: prompt }, { role: "assistant", content: result.answer }].slice(-10));
        io.to(roomId).emit("message", { username: "Sammu AI", text: result.answer, _serverId: roomId });
      } catch (err) {
        emitReply(socket, err && err.message ? err.message : "AI temporarily unavailable. Try again.");
      }
    });

    socket.on("sammuAiImage", async payload => {
      const roomId = joinedRoom(socket);
      if (!roomId) return emitReply(socket, "Image banane ke liye pehle server join karo.");
      if (!allow(socket, "image")) return emitReply(socket, "Image cooldown active hai — 10 minutes mein 2 generations.");
      const prompt = payload && typeof payload.prompt === "string" ? payload.prompt.trim().slice(0, MAX_PROMPT) : "";
      if (prompt.length < 4) return emitReply(socket, "Image mein kya dikhana hai? Example: @sammu image bana do neon dragon in space.");
      if (/(porn|nude|naked|sexual|gore|graphic violence|self.?harm|suicide|weapon|gun|bomb)/i.test(prompt)) return emitReply(socket, "Is type ki image main generate nahi kar sakta. Safe, fun gaming artwork try karo.");
      if (!keys.cloudflare) return emitReply(socket, "Image generation ke liye Cloudflare Workers AI setup abhi zaroori hai.");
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
