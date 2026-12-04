const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

module.exports = function initDevAI(app, io, ctx) {
    const { isCreatorDevice, getCoins, addCoins, getFullRoomPlayers, getArena } = ctx;
    const PLUGINS_DIR = path.join(__dirname, 'plugins');
    const UI_DIR = path.join(PLUGINS_DIR, 'ui');
    if (!fs.existsSync(PLUGINS_DIR)) fs.mkdirSync(PLUGINS_DIR, { recursive: true });
    if (!fs.existsSync(UI_DIR)) fs.mkdirSync(UI_DIR, { recursive: true });

    function loadAllPlugins() {
        const files = fs.readdirSync(PLUGINS_DIR).filter(f => f.endsWith('.js')).sort();
        for (const f of files) {
            const full = path.join(PLUGINS_DIR, f);
            try {
                delete require.cache[require.resolve(full)];
                const fn = require(full);
                if (typeof fn === 'function') fn(app, io, ctx);
                console.log('🧩 Loaded DevAI Plugin:', f);
            } catch (e) { console.error('⚠️ Plugin load failed:', f, e.message); }
        }
    }
    loadAllPlugins();

    function getAllUiPatches() {
        return fs.readdirSync(UI_DIR).filter(f => f.endsWith('.json')).sort().map(f => {
            try { return JSON.parse(fs.readFileSync(path.join(UI_DIR, f), 'utf8')); }
            catch (e) { return null; }
        }).filter(Boolean);
    }

    async function callDevModel(prompt, isUiTask) {
        const devKey = (process.env.HACKCLUB_AI_DEV_KEY || process.env.HACKCLUB_AI_CHAT_KEY || '').trim();
        if (!devKey) return { err: 'HACKCLUB_AI_DEV_KEY missing in .env!' };

        const sysPrompt = isUiTask
            ? `You are DevAI, an expert Frontend UI/CSS designer for Sammu Games (a dark neon cyberpunk mobile-first chat & gaming web app). Return ONLY valid JSON inside \`\`\`json ... \`\`\` with: {"css": "/* valid CSS rules using !important */", "js": "// optional safe DOM JS"}. No text outside JSON.`
            : `You are DevAI, an expert Node.js + Socket.IO plugin generator for Sammu Games. Return ONLY valid CommonJS JS inside \`\`\`js ... \`\`\` exporting: module.exports = function(app, io, ctx) { const { getCoins, addCoins, getFullRoomPlayers, getArena } = ctx; io.on('connection', (socket) => { /* listen to chatMessage */ }); }; Emit replies via io.to(srvId).emit('message', { username: "Sammu's Bot", text: "...", _serverId: srvId }); No external npm packages.`;

        const devModels = ['particle-ai/particle-1:free', 'qwen/qwen3-32b', 'openai/gpt-4o-mini'];
        let lastErr = 'All models busy';

        for (const mdl of devModels) {
            try {
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), 30000);
                const res = await fetch('https://hackclub.com', {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + devKey, 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': 'openai-node/4.0.0' },
                    body: JSON.stringify({ model: mdl, messages: [{ role: 'system', content: sysPrompt }, { role: 'user', content: prompt }], temperature: 0.35, max_tokens: 2000 }),
                    signal: ctrl.signal
                });
                clearTimeout(t);
                const raw = await res.text();
                if (!res.ok || raw.trim().startsWith('<')) { lastErr = `${mdl} (${res.status})`; continue; }
                const j = JSON.parse(raw);
                const content = j.choices?.[0]?.message?.content || '';
                const clean = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

                if (isUiTask) {
                    const m = clean.match(/```(?:json)?\s*([\s\(\S\)]*?)```/i);
                    const parsed = JSON.parse(m ? m[1].trim() : clean);
                    if (parsed && (parsed.css || parsed.js)) return { ui: parsed, model: mdl };
                } else {
                    const m = clean.match(/```(?:js|javascript)?\s*([\s\(\S\)]*?)```/i);
                    const code = m ? m[1].trim() : clean;
                    if (code && code.includes('module.exports')) return { code, model: mdl };
                }
                lastErr = 'Invalid output format';
            } catch (e) { lastErr = e.message; }
        }
        return { err: lastErr };
    }

    io.on('connection', (socket) => {
        const existingUi = getAllUiPatches();
        if (existingUi.length) socket.emit('devaiUiSync', existingUi);

        socket.on('chatMessage', async (payload) => {
            const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
            const srvId = socket.activeServerId;
            if (!srvId || typeof raw !== 'string') return;
            const clean = raw.trim();
            if (!clean.toLowerCase().startsWith('!devai')) return;

            const allowed = isCreatorDevice(socket) || Boolean(socket.isHazmoleAdmin) || Boolean(socket.isPinUnlocked);
            if (!allowed) return socket.emit('message', { username: 'SYSTEM', text: '🛡️ **ACCESS DENIED:** Locked to Creator Device ID!', _serverId: srvId });

            const task = clean.slice(6).trim();
            if (!task || task.toLowerCase() === 'list') {
                const pList = fs.readdirSync(PLUGINS_DIR).filter(f => f.endsWith('.js'));
                const uList = fs.readdirSync(UI_DIR).filter(f => f.endsWith('.json'));
                return socket.emit('message', { username: '🤖 DevAI', text: `📦 **Plugins (${pList.length}):** ${pList.join(', ') || 'None'}\n🎨 **UI Patches (${uList.length}):** ${uList.join(', ') || 'None'}\n*(Use \`!devai undo\` or \`!devai resetui\`)*`, _serverId: srvId });
            }
            if (task.toLowerCase() === 'resetui') {
                fs.readdirSync(UI_DIR).forEach(f => fs.unlinkSync(path.join(UI_DIR, f)));
                io.emit('devaiUiReset');
                return io.to(srvId).emit('message', { username: '🤖 DevAI', text: '🧹 **All UI patches cleared!**', _serverId: srvId });
            }
            if (task.toLowerCase() === 'undo') {
                const uList = fs.readdirSync(UI_DIR).filter(f => f.endsWith('.json')).sort();
                if (uList.length) {
                    const last = uList.pop();
                    fs.unlinkSync(path.join(UI_DIR, last));
                    io.emit('devaiUiSync', getAllUiPatches());
                    return io.to(srvId).emit('message', { username: '🤖 DevAI', text: `🗑️ Removed UI patch **${last}**!`, _serverId: srvId });
                }
                const pList = fs.readdirSync(PLUGINS_DIR).filter(f => f.endsWith('.js')).sort();
                if (pList.length) {
                    const last = pList.pop();
                    fs.unlinkSync(path.join(PLUGINS_DIR, last));
                    return io.to(srvId).emit('message', { username: '🤖 DevAI', text: `🗑️ Removed plugin **${last}**!`, _serverId: srvId });
                }
                return socket.emit('message', { username: '🤖 DevAI', text: '⚠️ Nothing to undo!', _serverId: srvId });
            }

            const isUiTask = /\b(ui|css|theme|color|design|style|font|glow|chat\s*box|animation|button)\b/i.test(task);
            io.to(srvId).emit('message', { username: '🤖 DevAI', text: `⚙️ **DevAI Coding Engine Active...** *(Building ${isUiTask ? 'Live UI Upgrade' : 'Backend Plugin'})* ⏳`, _serverId: srvId });

            try { execSync('git add . && git commit -m "auto-backup before devai"', { cwd: __dirname, stdio: 'ignore' }); } catch (e) {}

            const out = await callDevModel(task, isUiTask);
            if (out.err) return io.to(srvId).emit('message', { username: '🤖 DevAI', text: `❌ **DevAI Failed:** ${out.err}`, _serverId: srvId });

            if (out.ui) {
                const uName = `ui_${Date.now()}.json`;
                out.ui.id = uName;
                fs.writeFileSync(path.join(UI_DIR, uName), JSON.stringify(out.ui, null, 2), 'utf8');
                io.emit('devaiUiSync', getAllUiPatches());
                return io.to(srvId).emit('message', { username: '🤖 DevAI', text: `🎨🔥 **LIVE UI UPGRADE APPLIED!** (\`${uName}\` via \`${out.model}\`)`, _serverId: srvId });
            }

            const fname = `plugin_${Date.now()}.js`;
            const fpath = path.join(PLUGINS_DIR, fname);
            fs.writeFileSync(fpath, out.code, 'utf8');
            try {
                execSync(`node -c "${fpath}"`, { stdio: 'pipe' });
                const pluginFn = require(fpath);
                if (typeof pluginFn === 'function') pluginFn(app, io, ctx);
                io.to(srvId).emit('message', { username: '🤖 DevAI', text: `✅🔥 **NEW FEATURE LIVE!** (\`${fname}\` via \`${out.model}\`) 🚀`, _serverId: srvId });
            } catch (e) {
                if (fs.existsSync(fpath)) fs.unlinkSync(fpath);
                io.to(srvId).emit('message', { username: '🤖 DevAI', text: `⚠️ **Syntax Auto-Reverted:** ${e.message.split('\n')[0]}`, _serverId: srvId });
            }
        });
    });
};
