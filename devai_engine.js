const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

module.exports = function initDevAI(app, io, ctx) {
    const { isCreatorDevice, getCoins, addCoins, getFullRoomPlayers, getArena } = ctx;
    const PLUGINS_DIR = path.join(__dirname, 'plugins');
    if (!fs.existsSync(PLUGINS_DIR)) fs.mkdirSync(PLUGINS_DIR, { recursive: true });

    function loadAllPlugins() {
        const files = fs.readdirSync(PLUGINS_DIR).filter(f => f.endsWith('.js')).sort();
        for (const f of files) {
            const full = path.join(PLUGINS_DIR, f);
            try {
                delete require.cache[require.resolve(full)];
                const fn = require(full);
                if (typeof fn === 'function') fn(app, io, ctx);
                console.log('🧩 Loaded DevAI Plugin:', f);
            } catch (e) {
                console.error('⚠️ Plugin load failed:', f, e.message);
            }
        }
    }
    loadAllPlugins();

    async function callDevModel(prompt) {
        const devKey = (process.env.HACKCLUB_AI_DEV_KEY || process.env.HACKCLUB_AI_CHAT_KEY || '').trim();
        if (!devKey) return { err: 'HACKCLUB_AI_DEV_KEY missing in .env!' };

        const sysPrompt = `You are DevAI, an expert Node.js + Socket.IO game plugin generator for Sammu Games.
Write a COMPLETE, self-contained CommonJS module that exports:
module.exports = function(app, io, ctx) {
  const { getCoins, addCoins, getFullRoomPlayers, getArena } = ctx;
  // Attach io.on('connection', (socket) => { ... }) listeners here
};
RULES:
1. Return ONLY valid JavaScript code inside \`\`\`js ... \`\`\` block. No explanation outside.
2. Listen to 'chatMessage' on socket: const raw = (typeof payload === 'object' && payload) ? payload.text : payload; const srvId = socket.activeServerId;
3. Always emit replies to room: io.to(srvId).emit('message', { username: "Sammu's Bot", text: "...", _serverId: srvId });
4. Keep memory clean (use a Map keyed by srvId, auto-clear timers, never crash).
5. Do NOT use external npm packages—only built-in Node.js & provided ctx helpers.`;

        const devModels = ['recursive/flint-v1.1:free', 'particle-ai/particle-1:free'];
        let lastErr = 'Unknown error';

        for (const mdl of devModels) {
            try {
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), 35000);
                const res = await fetch('https://hackclub.com', {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Bearer ' + devKey,
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'User-Agent': 'openai-node/4.0.0'
                    },
                    body: JSON.stringify({
                        model: mdl,
                        messages: [
                            { role: 'system', content: sysPrompt },
                            { role: 'user', content: prompt }
                        ],
                        temperature: 0.3,
                        max_tokens: 2200
                    }),
                    signal: ctrl.signal
                });
                clearTimeout(t);
                const raw = await res.text();
                if (!res.ok) { lastErr = `${mdl} (${res.status})`; continue; }
                const j = JSON.parse(raw);
                const content = j.choices?.[0]?.message?.content || '';
                const clean = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
                const match = clean.match(/```(?:js|javascript)?\s*([\s\(\S\)]*?)```/i);
                const code = match ? match[1].trim() : clean;
                if (code && code.includes('module.exports')) return { code, model: mdl };
                lastErr = 'Invalid module output';
            } catch (e) {
                lastErr = e.message;
            }
        }
        return { err: lastErr };
    }

    io.on('connection', (socket) => {
        socket.on('chatMessage', async (payload) => {
            const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
            const srvId = socket.activeServerId;
            if (!srvId || typeof raw !== 'string') return;
            const clean = raw.trim();
            if (!clean.toLowerCase().startsWith('!devai')) return;

            // STRICT DEVICE-ID LOCK
            const uname = (socket.username || '').toLowerCase().trim();
            const allowed = isCreatorDevice(socket) || Boolean(socket.isHazmoleAdmin) || Boolean(socket.isPinUnlocked);
            if (!allowed) {
                return socket.emit('message', {
                    username: 'SYSTEM',
                    text: '🛡️ **ACCESS DENIED:** `!devai` is strictly locked to the Creator\'s Device ID!',
                    _serverId: srvId
                });
            }

            const task = clean.slice(6).trim();
            if (!task || task.toLowerCase() === 'list') {
                const list = fs.readdirSync(PLUGINS_DIR).filter(f => f.endsWith('.js'));
                return socket.emit('message', {
                    username: '🤖 DevAI',
                    text: list.length ? `📦 **Active DevAI Plugins:**\n• ${list.join('\n• ')}\n*(Type \`!devai undo\` to remove latest)*` : '📦 No plugins yet! Try: `!devai add !flipbet <amount> command to bet coins on heads or tails`',
                    _serverId: srvId
                });
            }

            if (task.toLowerCase() === 'undo') {
                const list = fs.readdirSync(PLUGINS_DIR).filter(f => f.endsWith('.js')).sort();
                if (!list.length) return socket.emit('message', { username: '🤖 DevAI', text: '⚠️ Nothing to undo!', _serverId: srvId });
                const last = list.pop();
                fs.unlinkSync(path.join(PLUGINS_DIR, last));
                io.to(srvId).emit('message', { username: '🤖 DevAI', text: `🗑️ Deleted **${last}**! Restart server anytime to clear old memory.`, _serverId: srvId });
                return;
            }

            io.to(srvId).emit('message', {
                username: '🤖 DevAI',
                text: `⚙️ **Flint 1.1 Coding Engine Active...** *(Creating git backup + building feature)* ⏳`,
                _serverId: srvId
            });

            try { execSync('git add . && git commit -m "auto-backup before devai"', { cwd: __dirname, stdio: 'ignore' }); } catch (e) {}

            const out = await callDevModel(task);
            if (out.err || !out.code) {
                return io.to(srvId).emit('message', { username: '🤖 DevAI', text: `❌ **DevAI Failed:** ${out.err}`, _serverId: srvId });
            }

            const fname = `plugin_${Date.now()}.js`;
            const fpath = path.join(PLUGINS_DIR, fname);
            fs.writeFileSync(fpath, out.code, 'utf8');

            try {
                execSync(`node -c "${fpath}"`, { stdio: 'pipe' });
                const pluginFn = require(fpath);
                if (typeof pluginFn === 'function') pluginFn(app, io, ctx);

                io.to(srvId).emit('message', {
                    username: '🤖 DevAI',
                    text: `✅🔥 **NEW FEATURE LIVE!** (\`${fname}\` via \`${out.model}\`)\nTask: *${task}*\nTest your new command in chat right now! 🚀`,
                    _serverId: srvId
                });
            } catch (e) {
                if (fs.existsSync(fpath)) fs.unlinkSync(fpath);
                io.to(srvId).emit('message', {
                    username: '🤖 DevAI',
                    text: `⚠️ **Syntax Check Auto-Reverted Bad Code:** ${e.message.split('\n')[0]}`,
                    _serverId: srvId
                });
            }
        });
    });
};
