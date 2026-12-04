const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function readEnvKey(name) {
    if (process.env[name]) return process.env[name].trim();
    try {
        const lines = fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/);
        for (const l of lines) {
            if (l.trim().startsWith(name + '=')) return l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
        }
    } catch (e) {}
    return '';
}

module.exports = function initDevAI(app, io, ctx) {
    const { isCreatorDevice } = ctx;

    function listProjectFiles() {
        return fs.readdirSync(__dirname).filter(f => !f.startsWith('.') && f !== 'node_modules' && f !== 'songs' && fs.statSync(path.join(__dirname, f)).isFile());
    }

    async function askParticleAgent(systemPrompt, userPrompt) {
        const key = readEnvKey('HACKCLUB_AI_CHAT_KEY') || readEnvKey('HACKCLUB_AI_DEV_KEY') || readEnvKey('HACKCLUB_AI_KEY');
        if (!key) return { err: 'No API key found in .env!' };

        const models = ['particle-ai/particle-1:free', 'qwen/qwen3-32b', 'openai/gpt-4o-mini'];
        let lastErr = 'All models failed';

        for (const mdl of models) {
            try {
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), 35000);
                const res = await fetch('https://hackclub.com', {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': 'openai-node/4.0.0' },
                    body: JSON.stringify({ model: mdl, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }], temperature: 0.25, max_tokens: 2500 }),
                    signal: ctrl.signal
                });
                clearTimeout(t);
                const raw = await res.text();
                if (!res.ok || raw.trim().startsWith('<')) { lastErr = `${mdl}: ${res.status} ${raw.slice(0,80)}`; continue; }
                const j = JSON.parse(raw);
                const content = (j.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
                if (content) return { content, model: mdl };
            } catch (e) { lastErr = `${mdl}: ${e.message}`; }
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

            const allowed = isCreatorDevice(socket) || Boolean(socket.isHazmoleAdmin) || Boolean(socket.isPinUnlocked);
            if (!allowed) return socket.emit('message', { username: 'SYSTEM', text: '🛡️ **ACCESS DENIED:** Locked to Creator Device ID!', _serverId: srvId });

            const task = clean.slice(6).trim();
            if (!task || task.toLowerCase() === 'help') {
                return socket.emit('message', { username: '🤖 DevAI Terminal', text: `🛠️ **Commands:** \`!devai files\`, \`!devai sh <cmd>\`, \`!devai undo\`, or \`!devai <edit instruction>\``, _serverId: srvId });
            }
            if (task.toLowerCase() === 'files') {
                return socket.emit('message', { username: '🤖 DevAI Terminal', text: `📂 **Files:** ${listProjectFiles().join(', ')}`, _serverId: srvId });
            }
            if (task.toLowerCase().startsWith('sh ')) {
                try {
                    const out = execSync(task.slice(3).trim(), { cwd: __dirname, timeout: 15000, encoding: 'utf8' });
                    return io.to(srvId).emit('message', { username: '💻 Termux', text: `\`\`\`\n${(out || 'Done').slice(0, 1500)}\n\`\`\``, _serverId: srvId });
                } catch (e) {
                    return io.to(srvId).emit('message', { username: '💻 Termux Error', text: `\`\`\`\n${(e.stderr || e.message).slice(0, 1200)}\n\`\`\``, _serverId: srvId });
                }
            }
            if (task.toLowerCase() === 'undo') {
                try {
                    execSync('git reset --hard HEAD~1', { cwd: __dirname, stdio: 'pipe' });
                    return io.to(srvId).emit('message', { username: '🤖 DevAI Terminal', text: '⏪ **Reverted last change via Git!**', _serverId: srvId });
                } catch (e) { return io.to(srvId).emit('message', { username: '🤖 DevAI Terminal', text: `⚠️ ${e.message}`, _serverId: srvId }); }
            }

            io.to(srvId).emit('message', { username: '🤖 DevAI Terminal', text: `⚙️ **Scanning & Coding...** ⏳`, _serverId: srvId });
            try { execSync('git add . && git commit -m "devai checkpoint"', { cwd: __dirname, stdio: 'ignore' }); } catch (e) {}

            const low = task.toLowerCase();
            let targetFile = 'index.html';
            if (low.includes('multi_servers') || low.includes('command') || low.includes('game') || low.includes('bot')) targetFile = 'multi_servers.js';
            else if (low.includes('server.js') || low.includes('port') || low.includes('route')) targetFile = 'server.js';
            else { for (const f of listProjectFiles()) { if (low.includes(f.toLowerCase())) { targetFile = f; break; } } }

            const fullPath = path.join(__dirname, targetFile);
            const fileContent = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
            const keywords = low.split(/\s+/).filter(w => w.length > 3 && !['upgrade', 'change', 'make', 'update', 'code', 'file'].includes(w));
            let snippet = fileContent.slice(0, 14000);
            for (const kw of keywords) {
                const idx = fileContent.toLowerCase().indexOf(kw);
                if (idx !== -1) { snippet = fileContent.slice(Math.max(0, idx - 3500), Math.max(0, idx - 3500) + 14000); break; }
            }

            const sys = `You are DevAI, an autonomous code editor for Sammu Games (${targetFile}). Return ONLY JSON inside \`\`\`json ... \`\`\`: {"summary":"1-line change","find":"EXACT verbatim substring from snippet","replace":"new code"}`;
            const res = await askParticleAgent(sys, `Task: ${task}\nFile: ${targetFile}\nSnippet:\n\`\`\`\n${snippet}\n\`\`\``);
            if (res.err) return io.to(srvId).emit('message', { username: '🤖 DevAI Terminal', text: `❌ ${res.err}`, _serverId: srvId });

            try {
                const m = res.content.match(/```(?:json)?\s*([\s\(\S\)]*?)```/i);
                const patch = JSON.parse(m ? m[1].trim() : res.content);
                if (!patch.find || !fileContent.includes(patch.find)) {
                    return io.to(srvId).emit('message', { username: '🤖 DevAI Terminal', text: `⚠️ Patch mismatch in \`${targetFile}\`. Mention exact class/tag name!`, _serverId: srvId });
                }
                fs.writeFileSync(fullPath, fileContent.replace(patch.find, patch.replace), 'utf8');
                if (targetFile.endsWith('.js')) {
                    try { execSync(`node -c "${fullPath}"`, { stdio: 'pipe' }); }
                    catch (syn) { fs.writeFileSync(fullPath, fileContent, 'utf8'); return io.to(srvId).emit('message', { username: '🤖 DevAI Terminal', text: `🛡️ Syntax error blocked & reverted!`, _serverId: srvId }); }
                }
                io.to(srvId).emit('message', { username: '🤖 DevAI Terminal', text: `✅🔥 **APPLIED TO \`${targetFile}\`!** (${res.model})\n📝 ${patch.summary}`, _serverId: srvId });
            } catch (e) { io.to(srvId).emit('message', { username: '🤖 DevAI Terminal', text: `⚠️ Parse Error: ${e.message}`, _serverId: srvId }); }
        });
    });
};
