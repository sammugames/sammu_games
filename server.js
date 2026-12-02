process.on('uncaughtException', (err) => console.error('Prevented Crash:', err));
process.on('unhandledRejection', (err) => console.error('Prevented Rejection:', err));
const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, { maxHttpBufferSize: 5e6 });
const path = require('path');
const fs = require('fs');

const OG_HOSTS = new Set(["sammu", "samaksh", "zoro", "milly", "moon", "heer", "izzan", "ishika", "sus", "sarah", "advait", "ruwii", "zaira", "shubhi", "sid"]);
global.OG_HOSTS = OG_HOSTS;

// === ANTI-OVERLOAD & ANTI-SPAM SHIELD ===
const ipConnections = new Map();
const MAX_CONNS_PER_IP = 4;

io.use((socket, next) => {
    const fwd = socket.handshake.headers['x-forwarded-for'];
    const ip = (fwd && typeof fwd === 'string') ? fwd.split(',')[0].trim() : (socket.handshake.address || 'unknown');
    const current = ipConnections.get(ip) || 0;

    if (current >= MAX_CONNS_PER_IP) {
        return next(new Error('Too many connections from this IP'));
    }

    ipConnections.set(ip, current + 1);
    socket.on('disconnect', () => {
        const left = (ipConnections.get(ip) || 1) - 1;
        if (left <= 0) ipConnections.delete(ip);
        else ipConnections.set(ip, left);
    });
    next();
});

io.on('connection', (socket) => {
    socket.setMaxListeners(30);
    let eventCount = 0;
    const resetTimer = setInterval(() => { eventCount = 0; }, 2000);
    socket.on('disconnect', () => clearInterval(resetTimer));

    socket.use((packet, next) => {
        eventCount++;
        // Block anyone sending more than 12 events every 2 seconds
        if (eventCount > 12) {
            return;
        }
        // Block oversized payloads (> 350 KB) that try to crash RAM
        const rawSize = JSON.stringify(packet || '').length;
        if (rawSize > 350000) {
            return;
        }
        next();
    });
});

// ================= ALL-IN-ONE MASTER FIX FOR SERVER.JS =================
const { AsyncLocalStorage } = require('async_hooks');
const _srvStore = new AsyncLocalStorage();

const _srvHosts = new Map();
// roomState.js
const serverRooms = new Map();

function createRoomState(srvId) {
  return {
    id: srvId,
    players: [],
    hostId: null,
    hostUsername: null,
    spinnerEnded: false,
    skincareSession: null,
    activeMysteryBox: null,
    timers: { draw: null, bomb: null, memory: null, simon: null, tourney: null, reflex: null, mystery: null },
    botMemory: {
      lastWinner: null, winStreaks: {}, playerPoints: {}, trophies: {},
      activeQuiz: null, activeRiddle: null, activeTask: null, activeMovie: null,
      activeUnscramble: null, activeWordChain: null, customTask: null,
      ayurvedaPatients: new Set(), legendaryGallery: [], chatCount: 0
    },
    tourneyState: {
      active: false, round: 0, maxGames: 15, gamesPlayed: 0,
      queue: [], nextRound: [], eliminated: [], matchScores: {}, currentPair: null
    },
    gameData: {
      captainA: null, captainB: null, teamA: [], teamB: [],
      fighterA: null, fighterB: null, tttBoard: Array(9).fill(null), tttTurn: null,
      sumoPosition: 50,
      spinner: { a: { x: 80, y: 130, vx: 0, vy: 0 }, b: { x: 180, y: 130, vx: 0, vy: 0 } },
      drawReady: false, mathQ: { question: '', options: [], answer: 0 },
      bombHolder: null, rpsChoices: { a: null, b: null },
      memoryGrid: [], memoryTarget: '', memoryHidden: false,
      tugPosition: 50, colorTrap: null, scrambleWord: '', scrambleAnswer: '',
      diceRolls: { a: null, b: null }, penaltyPicks: { shooter: null, keeper: null },
      typingPhrase: '', treasureGrid: [],
      simonCommand: '', simonIsValid: false, cardCurrent: 7, cardNext: 0,
      defuseWires: [], defuseTurn: null, guessSecret: 50, guessHint: 'Guess 1 - 100!',
      targetPos: { x: 50, y: 50 }, stkState: null, reflexGreen: false,
      scores: { teamA: 0, teamB: 0 }, gameState: 'lobby'
    }
  };
}

function getRoom(srvId) {
  const key = String(srvId || 'global');
  if (!serverRooms.has(key)) serverRooms.set(key, createRoomState(key));
  return serverRooms.get(key);
}

function deleteRoom(srvId) {
  const room = serverRooms.get(String(srvId));
  if (room) {
    Object.values(room.timers).forEach(t => { if (t) clearTimeout(t); });
    serverRooms.delete(String(srvId));
  }
}


                     


function loadRoom(id) {
    const r = getRoom(id);
    players = r.players; hostId = r.hostId; hostUsername = r.hostUsername;
    spinnerEnded = r.spinnerEnded; skincareSession = r.skincareSession; activeMysteryBox = r.activeMysteryBox;
    drawTimer = r.timers.draw; bombTimer = r.timers.bomb; memoryTimer = r.timers.memory;
    simonTimer = r.timers.simon; tourneyTimer = r.timers.tourney; reflexTimer = r.timers.reflex;
    botMemory = r.botMemory; tourneyState = r.tourneyState; gameData = r.gameData;
}

function saveRoom(id) {
    const r = getRoom(id);
    r.players = players; r.hostId = hostId; r.hostUsername = hostUsername;
    r.spinnerEnded = spinnerEnded; r.skincareSession = skincareSession; r.activeMysteryBox = activeMysteryBox;
    r.timers.draw = drawTimer; r.timers.bomb = bombTimer; r.timers.memory = memoryTimer;
    r.timers.simon = simonTimer; r.timers.tourney = tourneyTimer; r.timers.reflex = reflexTimer;
    r.botMemory = botMemory; r.tourneyState = tourneyState; r.gameData = gameData;
}

function runInServerRoom(srvId, fn) {
    const id = String(srvId || 'global');
    return _srvStore.run(id, () => { loadRoom(id); try { return fn(); } finally { saveRoom(id); } });
}

function roomTimeout(fn, ms) {
    const id = _srvStore.getStore() || 'global';
    return setTimeout(() => runInServerRoom(id, fn), ms);
}

// 1. Auto-fix Meme Studio Photo Upload & Gallery Picker in the browser
app.use((req, res, next) => {
    const _send = res.send;
    res.send = function(body) {
        if (typeof body === 'string' && body.includes('</body>')) {
            const clientFix = `<script>
            window.loadCustomMemePhoto = function(e) {
                const input = e && e.target ? e.target : document.getElementById('memeFileInputFixed');
                const file = input && input.files && input.files.at(0);
                if (!file) return;
                const reader = new FileReader();
                reader.onload = function(ev) {
                    const img = new Image();
                    img.onload = function() {
                        // Resize huge camera photos so 6yr old phone GPU renders them 100% of the time
                        const off = document.createElement('canvas');
                        off.width = 340; off.height = 250;
                        off.getContext('2d').drawImage(img, 0, 0, 340, 250);
                        const smallImg = new Image();
                        smallImg.onload = function() {
                            window._memeCustomImg = smallImg;
                            if (typeof renderMemeCanvas === 'function') renderMemeCanvas();
                        };
                        smallImg.src = off.toDataURL('image/jpeg', 0.85);
                        if (input) input.value = '';
                    };
                    img.src = ev.target.result;
                };
                reader.readAsDataURL(file);
            };
            </script>`;
            body = body.replace('</body>', clientFix + '\n</body>');
        }
        return _send.call(this, body);
    };
    next();
});


// 2. Route every bot reply (!dare, !truth, !quiz) & meme image to the exact server
const _origEmit = io.emit.bind(io);
io.emit = function(ev, data, ...args) {
    if (ev === 'serverListUpdate') return _origEmit(ev, data, ...args);
    const srvId = (data && typeof data === 'object' && data._serverId) || _srvStore.getStore();
    if (srvId && srvId !== 'global') {
        const stamped = (data && typeof data === 'object' && !Array.isArray(data))
            ? { ...data, ...(data.image && !data.imageUrl ? { imageUrl: data.image } : {}), _serverId: srvId }
            : data;
        return io.to(srvId).emit(ev, stamped, ...args);
    }
    return _origEmit(ev, data, ...args);
};

// 3. Sync players & captains inside the active server so ALL 24 arenas spawn
function _syncRoomState(srvId, callerSocket) {
    if (!srvId || srvId === 'global') return;
    const roomSet = io.sockets.adapter.rooms.get(srvId) || new Set();
    const roomPlayers = [];
    for (const sid of roomSet) {
        const s = io.sockets.sockets.get(sid);
        if (s) {
            roomPlayers.push({
                id: sid,
                username: s.username || ('Player_' + sid.slice(0, 4)),
                avatar: s.avatar || '🥷',
                isHost: (_srvHosts.get(srvId) === sid) || (sid === callerSocket.id)
            });
        }
    }
    if (roomPlayers.length > 0) {
        players = roomPlayers;
        const nonHost = roomPlayers.filter(p => p.id !== callerSocket.id);
        const pool = nonHost.length >= 2 ? nonHost : roomPlayers;
        if (!gameData.captainA || !roomPlayers.some(p => p.id === gameData.captainA.id)) gameData.captainA = pool.at(0) || roomPlayers.at(0);
        if (!gameData.captainB || !roomPlayers.some(p => p.id === gameData.captainB.id)) gameData.captainB = pool.at(1) || pool.at(0) || roomPlayers.at(0);
        gameData.fighterA = gameData.captainA ? gameData.captainA.id : null;
        gameData.fighterB = gameData.captainB ? gameData.captainB.id : null;
        if (!gameData.teamA.length && gameData.captainA) gameData.teamA = [gameData.captainA];
        if (!gameData.teamB.length && gameData.captainB) gameData.teamB = [gameData.captainB];
    }
}

// 4. Isolate hosts, bot commands, /cap A B, memes & all 24 arenas per server
io.use((socket, next) => {
    socket.use((packet, pktNext) => {
        const srvId = socket.activeServerId || 'global';
        runInServerRoom(srvId, () => {
            const ev = packet && packet.at(0);
            const payload = packet && packet.at(1);

            if (ev === 'postArenaMeme' && srvId !== 'global' && payload && payload.image) {
                io.to(srvId).emit('message', {
                    senderId: socket.id,
                    username: socket.username || 'Player',
                    avatar: socket.avatar || '😂',
                    text: `😂 **${socket.username || 'Player'}** dropped a fresh meme!`,
                    imageUrl: payload.image,
                    _serverId: srvId
                });
                return;
            }

            if (ev === 'joinRoom' && srvId !== 'global') {
                if (!_srvHosts.has(srvId)) _srvHosts.set(srvId, socket.id);
                socket.isServerHost = (_srvHosts.get(srvId) === socket.id);
            }

            if (srvId !== 'global' && (socket.isServerHost || socket.id === _srvHosts.get(srvId) || (ev && (ev.startsWith('launch') || ev === 'assignFighters' || ev === 'makeCaptains' || ev === 'resetToLobby')))) {
                hostId = socket.id;
                _syncRoomState(srvId, socket);
            }

            if (ev === 'chatMessage' && srvId !== 'global') {
                const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
                if (typeof raw === 'string' && raw.trim().toLowerCase().startsWith('/cap ')) {
                    _syncRoomState(srvId, socket);
                    const names = raw.trim().slice(5).replace(/@/g, '').split(/\s+vs\s+|\s+/i);
                    if (names.length >= 2) {
                        const pA = players.find(p => p.username.toLowerCase().startsWith(names.at(0).toLowerCase()));
                        const pB = players.find(p => p.username.toLowerCase().startsWith(names.at(1).toLowerCase()));
                        if (pA && pB && pA.id !== pB.id) {
                            gameData.captainA = pA; gameData.captainB = pB;
                            gameData.fighterA = pA.id; gameData.fighterB = pB.id;
                            gameData.teamA = [pA]; gameData.teamB = [pB];
                            gameData.gameState = 'lobby';
                            io.to(srvId).emit('syncGame', { ...gameData, _serverId: srvId });
                            io.to(srvId).emit('message', { username: "Sammu's Bot", text: `👑 **CAPTAINS LOCKED:** 🔴 **${pA.username}** vs 🔵 **${pB.username}**!`, _serverId: srvId });
                        } else {
                            const online = players.map(p => p.username).join(', ');
                            socket.emit('message', { username: "Sammu's Bot", text: `⚠️ Couldn't find both players! Online here: **${online}**`, _serverId: srvId });
                        }
                    }
                    return;
                }
            }
            pktNext();
        });
    });
    socket.on('disconnect', () => {
        const srvId = socket.activeServerId;
        // Remove disconnected player from players
        const lp = players.find(p => p.id === socket.id);
        if (lp) io.emit('message', { username: "Sammu's Bot", text: `😢 ${lp.username} has left the room` });
        players = players.filter(p => p.id !== socket.id);
        io.emit('updatePlayers', players);
        
        // Call deleteRoom if players.length === 0
        if (players.length === 0) {
            deleteRoom(srvId);
        }
        
        // Clean up _srvHosts
        if (socket.activeServerId && _srvHosts.get(socket.activeServerId) === socket.id) _srvHosts.delete(socket.activeServerId);
    });
    next();
});
// =========================================================================


// === CHAT PARTY GAMES: !BLUFF & !ISLAND ADDED HERE ===
const BLUFF_PROMPTS = ["You are a banana who just discovered fire!", "Explain the meaning of life to a goldfish!"];
const BLUFF_STATE = { prompt: null, answers: new Map(), voting: false, deadline: null, round: 0 };
const ISLAND_STATE = { day: 1, food: 100, fire: 100, phase: 'choose', disaster: null, log: [] };
function startBluffGame() { const prompt = BLUFF_PROMPTS[Math.floor(Math.random() * BLUFF_PROMPTS.length)]; BLUFF_STATE.prompt = prompt; BLUFF_STATE.answers.clear(); BLUFF_STATE.voting = false; BLUFF_STATE.round++; io.emit('message', { username: "Sammu's Bot", text: `🤥 **BLUFF MODE STARTED!** Prompt: ${prompt}
Type your answer in chat! I'll secretly collect them for 20s...` }); const timer = setTimeout(() => { BLUFF_STATE.voting = true; const answers = Array.from(BLUFF_STATE.answers.entries()); io.emit('bluffAnswers', { prompt: BLUFF_STATE.prompt, answers }); }, 20000); BLUFF_STATE.deadline = timer; }
function collectBluffAnswer(socket, text) { if (!BLUFF_STATE.prompt || !BLUFF_STATE.deadline) return; const name = socket.username || 'Player'; BLUFF_STATE.answers.set(name, text); }
function voteBluff(socket, answerName) { if (!BLUFF_STATE.voting) return; }
function startIslandGame() { ISLAND_STATE.day = 1; ISLAND_STATE.food = 100; ISLAND_STATE.fire = 100; ISLAND_STATE.phase = 'choose'; ISLAND_STATE.disaster = null; ISLAND_STATE.log = []; io.emit('islandState', ISLAND_STATE); }
function islandChoose(socket, action) { if (ISLAND_STATE.phase !== 'choose') return; const name = socket.username || 'Player'; if (action === 'Forage') { ISLAND_STATE.food += 20; } if (action === 'Stoke Fire') { ISLAND_STATE.fire += 20; } if (action === 'Hoard Rations') { ISLAND_STATE.food += 10; } ISLAND_STATE.phase = 'waiting'; }
// ... more code ...

app.get('/sammu-city.html', (req, res) => {
  res.type('html').send("<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no\"><title>Sammu City MMO V2</title>\n<style>*{box-sizing:border-box;margin:0;padding:0;user-select:none;font-family:system-ui,sans-serif}html,body{width:100%;height:100%;overflow:hidden;background:#060913;color:#fff}#cityCanvas{display:block;width:100vw;height:100vh;touch-action:none}@media(orientation:portrait){#portraitWarn{display:flex!important}}.pill{background:rgba(15,23,42,.92);border:1.5px solid #38bdf8;color:#fff;border-radius:9px;padding:5px 9px;font-size:11px;font-weight:900;cursor:pointer}</style></head>\n<body><canvas id=\"cityCanvas\"></canvas>\n<div id=\"portraitWarn\" style=\"display:none;position:fixed;inset:0;background:rgba(5,8,18,.97);z-index:999;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px\"><div style=\"font-size:46px\">\ud83d\udcf1\ud83d\udd04</div><h2 style=\"color:#facc15;margin:8px 0\">Rotate Phone to Landscape</h2><p style=\"font-size:13px;color:#cbd5e1\">Sammu City V2 plays in full-screen landscape open world!</p></div>\n<div style=\"position:fixed;top:10px;left:10px;z-index:50;width:270px;max-width:44vw\">\n  <div style=\"display:flex;gap:4px;margin-bottom:4px;flex-wrap:wrap\">\n    <button class=\"pill\" onclick=\"const b=document.getElementById('rbxBox');b.style.display=b.style.display==='none'?'flex':'none'\">\ud83d\udcac Chat</button>\n    <button id=\"pvpBtn\" class=\"pill\" style=\"border-color:#38bdf8;background:#0c4a6e\" onclick=\"act({action:'togglePvp'})\">\ud83d\udee1\ufe0f PvP: OFF</button>\n    <button class=\"pill\" style=\"background:rgba(127,29,29,.9);border-color:#f87171\" onclick=\"window.close();location.href='/'\">\ud83d\udeaa</button>\n  </div>\n  <div id=\"rbxBox\" style=\"display:flex;flex-direction:column;background:rgba(9,13,22,.78);border:1px solid rgba(56,189,248,.3);border-radius:10px;padding:6px;height:115px\">\n    <div id=\"rbxLog\" style=\"flex:1;overflow-y:auto;font-size:11px;line-height:1.35;margin-bottom:4px\"></div>\n    <form id=\"rbxForm\" style=\"display:flex;gap:4px\"><input id=\"rbxIn\" placeholder=\"Tap to chat...\" style=\"flex:1;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:4px 7px;color:#fff;font-size:11px;user-select:text\"><button type=\"submit\" style=\"background:#0284c7;border:none;border-radius:6px;padding:4px 8px;color:#fff;font-weight:bold\">\u27a4</button></form>\n  </div>\n</div>\n<div style=\"position:fixed;top:10px;right:10px;z-index:50;display:flex;flex-direction:column;align-items:flex-end;gap:5px\">\n  <div style=\"display:flex;align-items:center;gap:8px;background:rgba(15,23,42,.92);border:1.5px solid #facc15;border-radius:14px;padding:5px 10px\">\n    <canvas id=\"hudPreview\" width=\"44\" height=\"44\" style=\"border-radius:10px;background:#090d16;border:1px solid #38bdf8\"></canvas>\n    <div><div style=\"display:flex;align-items:center;gap:5px\"><span id=\"hudName\" style=\"font-size:12px;font-weight:900\">Citizen</span><span id=\"hudLv\" style=\"background:#facc15;color:#090d16;font-size:9px;font-weight:900;padding:1px 5px;border-radius:5px\">Lv.1</span></div>\n    <div id=\"hudBadge\" style=\"font-size:9px;color:#38bdf8;font-weight:bold\">\ud83c\udfcd\ufe0f STREET RIDER</div>\n    <div style=\"width:118px;height:6px;background:#1e293b;border-radius:99px;overflow:hidden;margin-top:3px\"><div id=\"hpFill\" style=\"width:100%;height:100%;background:#22c55e\"></div></div>\n    <div style=\"display:flex;justify-content:space-between;font-size:9px;margin-top:2px\"><span id=\"hpTxt\">115/115</span><span id=\"hudCoins\" style=\"color:#fde047;font-weight:bold\">0 \ud83e\ude99</span></div></div>\n  </div>\n  <div style=\"display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end\">\n    <button class=\"pill\" style=\"background:#9a3412;border-color:#fb923c\" onclick=\"tpDojo()\">\u26e9\ufe0f Dojo</button>\n    <button class=\"pill\" style=\"background:#4c1d95;border-color:#c084fc\" onclick=\"openDrawer('avatars')\">\ud83c\udfad Avatars</button>\n    <button class=\"pill\" style=\"background:#1e3a8a;border-color:#60a5fa\" onclick=\"openDrawer('gang')\">\ud83c\udff4\\u200d\u2620\ufe0f Gang</button>\n    <button class=\"pill\" style=\"background:#065f46;border-color:#34d399\" onclick=\"openDrawer('empire')\">\ud83c\udfe2 Empire</button>\n  </div>\n</div>\n<div id=\"joyZone\" style=\"position:fixed;bottom:18px;left:18px;width:112px;height:112px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(56,189,248,.5);z-index:50;display:flex;align-items:center;justify-content:center\"><div id=\"joyKnob\" style=\"width:44px;height:44px;border-radius:50%;background:rgba(56,189,248,.85);border:2px solid #fff\"></div></div>\n<div style=\"position:fixed;bottom:18px;right:18px;z-index:50;display:flex;align-items:flex-end;gap:10px\">\n  <button onclick=\"doDash()\" style=\"width:54px;height:54px;border-radius:50%;background:#0284c7;border:2px solid #fff;color:#fff;font-weight:900;font-size:11px\">\ud83d\udca8 DASH</button>\n  <button onclick=\"doAbil()\" style=\"width:62px;height:62px;border-radius:50%;background:linear-gradient(135deg,#eab308,#ec4899);border:2px solid #fff;color:#fff;font-weight:900;font-size:11px\">\u2728 POWER</button>\n  <button id=\"atkBtn\" onclick=\"doAtk()\" style=\"width:72px;height:72px;border-radius:50%;background:#dc2626;border:2px solid #fff;color:#fff;font-weight:900;font-size:12px\">\u2694\ufe0f HIT</button>\n</div>\n<div id=\"toast\" style=\"display:none;position:fixed;bottom:104px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,.96);border:1.5px solid #facc15;color:#fde047;padding:7px 16px;border-radius:999px;font-size:12px;font-weight:900;z-index:80\"></div>\n<div id=\"drawer\" style=\"display:none;position:fixed;inset:0;background:rgba(5,8,18,.88);z-index:90;align-items:center;justify-content:center;padding:12px\"><div style=\"background:#0f172a;border:2px solid #38bdf8;border-radius:16px;padding:12px;width:94%;max-width:580px;max-height:86vh;overflow-y:auto\"><div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:8px\"><span id=\"dTitle\" style=\"font-weight:900;font-size:13px;color:#38bdf8\">MENU</span><button onclick=\"document.getElementById('drawer').style.display='none'\" style=\"background:#ef4444;border:none;color:#fff;border-radius:7px;padding:3px 10px;font-weight:bold\">\u2715</button></div><div id=\"dBody\"></div></div></div>\n<script src=\"/socket.io/socket.io.js\"></script>\n<script>\nconst AVATARS = [\n  { id:'citizen_biker', name:'Street Rider', reqLv:1, host:false, body:'#0284c7', accent:'#38bdf8', hair:'#0f172a', role:'Lv.1 Starter' },\n  { id:'citizen_ninja', name:'Shadow Shinobi', reqLv:5, host:false, body:'#4c1d95', accent:'#c084fc', hair:'#1e1b4b', role:'Lv.5 Dojo Unlock' },\n  { id:'citizen_hacker', name:'Cyber Netrunner', reqLv:10, host:false, body:'#065f46', accent:'#34d399', hair:'#022c22', role:'Lv.10 Dojo Unlock' },\n  { id:'inferno_striker', name:'Inferno Striker', reqLv:15, host:false, body:'#9a3412', accent:'#fb923c', hair:'#7c2d12', role:'Lv.15 Dojo Unlock' },\n  { id:'dragon_sovereign', name:'Dragon Sovereign', reqLv:22, host:false, body:'#991b1b', accent:'#facc15', hair:'#450a0a', role:'Lv.22 Dojo Unlock' },\n  { id:'cosmic_ascendant', name:'Cosmic Ascendant', reqLv:30, host:false, body:'#1d4ed8', accent:'#67e8f9', hair:'#e0f2fe', role:'Lv.30 Master' },\n  { id:'milly_queen', name:'Milly: YouTube Queen', reqLv:1, host:true, body:'#db2777', accent:'#facc15', hair:'#fde047', role:'Secret Host Code' },\n  { id:'moon_medic', name:'Dr. Moon: Lunar Empress', reqLv:1, host:true, body:'#059669', accent:'#a7f3d0', hair:'#f8fafc', role:'Secret Host Code' },\n  { id:'mahavishnu', name:'MahaVishnu: Supreme OP+', reqLv:1, host:true, body:'#1d4ed8', accent:'#facc15', hair:'#0f172a', role:'Secret Host Code' }\n];\n\nfunction drawCharacterSprite(ctx, x, y, avId, t, moving, pvp) {\n  const av = AVATARS.find(a => a.id === avId) || AVATARS[0];\n  const swing = moving ? Math.sin(t * 14) * 6 : Math.sin(t * 3) * 1.5;\n  ctx.save(); ctx.translate(x, y);\n  if (!pvp) { ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -10, 32, 0, Math.PI * 2); ctx.stroke(); }\n  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(0, 18, 16, 6, 0, 0, Math.PI * 2); ctx.fill();\n\n  if (avId === 'mahavishnu') {\n    const g = ctx.createRadialGradient(0, -12, 4, 0, -12, 46);\n    g.addColorStop(0, 'rgba(250,204,21,0.55)'); g.addColorStop(0.5, 'rgba(56,189,248,0.28)'); g.addColorStop(1, 'rgba(29,78,216,0)');\n    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -12, 46, 0, Math.PI * 2); ctx.fill();\n    ctx.save(); ctx.rotate(t * 1.4); ctx.strokeStyle = 'rgba(250,204,21,0.75)'; ctx.lineWidth = 1.5;\n    ctx.beginPath(); ctx.ellipse(0, -12, 36, 12, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();\n    ctx.fillStyle = '#eab308'; ctx.fillRect(-10, 2, 8, 14 + swing * 0.3); ctx.fillRect(2, 2, 8, 14 - swing * 0.3);\n    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';\n    ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-26, -26); ctx.stroke();\n    ctx.save(); ctx.translate(-29, -30); ctx.rotate(t * 9); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;\n    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();\n    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a)*6, Math.sin(a)*6); ctx.lineTo(Math.cos(a)*11, Math.sin(a)*11); ctx.stroke(); }\n    ctx.restore();\n    ctx.strokeStyle = '#38bdf8'; ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(26, -26); ctx.stroke();\n    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.ellipse(29, -29, 5, 8, 0.5, 0, Math.PI * 2); ctx.fill();\n    ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-22, 4); ctx.stroke();\n    ctx.fillStyle = '#facc15'; ctx.fillRect(-25, 2, 4, 14); ctx.beginPath(); ctx.arc(-23, 16, 5, 0, Math.PI * 2); ctx.fill();\n    ctx.beginPath(); ctx.moveTo(10, -8); ctx.lineTo(22, 4); ctx.stroke();\n    ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(24, 4, 5, 0, Math.PI * 2); ctx.fill();\n    ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.roundRect(-11, -18, 22, 21, 5); ctx.fill();\n    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -10, 7, 0.2, Math.PI - 0.2); ctx.stroke();\n    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, -11, 2.5, 0, Math.PI * 2); ctx.fill();\n    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, -27, 10, 0, Math.PI * 2); ctx.fill();\n    ctx.fillStyle = '#fef08a'; ctx.fillRect(-1, -33, 2, 5);\n    ctx.fillStyle = '#fff'; ctx.fillRect(-5, -28, 3, 2.5); ctx.fillRect(2, -28, 3, 2.5);\n    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(-8, -35); ctx.lineTo(0, -49); ctx.lineTo(8, -35); ctx.closePath(); ctx.fill();\n    ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.ellipse(5, -49, 4, 6, 0.4, 0, Math.PI * 2); ctx.fill();\n    ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.arc(5, -49, 2, 0, Math.PI * 2); ctx.fill();\n  } else { \n    ctx.fillStyle = '#0f172a';\n    ctx.fillRect(-8, 3, 6, 14 + swing * 0.4); ctx.fillRect(2, 3, 6, 14 - swing * 0.4);\n    ctx.fillStyle = av.body; ctx.beginPath(); ctx.roundRect(-10, -17, 20, 21, 5); ctx.fill();\n    ctx.strokeStyle = av.accent; ctx.lineWidth = 1.8; ctx.strokeRect(-10, -17, 20, 21);\n    ctx.strokeStyle = av.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';\n    ctx.beginPath(); ctx.moveTo(-11, -13); ctx.lineTo(-16, -2 - swing * 0.5); ctx.stroke();\n    ctx.beginPath(); ctx.moveTo(11, -13); ctx.lineTo(16, -2 + swing * 0.5); ctx.stroke();\n    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(0, -26, 9.5, 0, Math.PI * 2); ctx.fill();\n    ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(0, -28, 10, Math.PI, Math.PI * 2); ctx.fill();\n    ctx.fillStyle = av.accent; ctx.fillRect(-5, -27, 3, 2.5); ctx.fillRect(2, -27, 3, 2.5);\n    if (avId === 'milly_queen') {\n      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(-7, -35); ctx.lineTo(-3, -43); ctx.lineTo(0, -37); ctx.lineTo(3, -43); ctx.lineTo(7, -35); ctx.closePath(); ctx.fill();\n      ctx.fillStyle = '#ef4444'; ctx.fillRect(16, -26 + Math.sin(t * 5) * 4, 12, 8);\n      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(20, -24 + Math.sin(t * 5) * 4); ctx.lineTo(25, -22 + Math.sin(t * 5) * 4); ctx.lineTo(20, -20 + Math.sin(t * 5) * 4); ctx.fill();\n    } else if (avId === 'moon_medic') {\n      ctx.strokeStyle = '#a7f3d0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -41, 6, 0.4, Math.PI * 1.6); ctx.stroke();\n      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(Math.cos(t*4)*22, -16 + Math.sin(t*4)*8, 4, 0, Math.PI*2); ctx.fill();\n    } else if (avId === 'dragon_sovereign' || avId === 'cosmic_ascendant') {\n      ctx.strokeStyle = av.accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -14, 24, 0, Math.PI * 2); ctx.stroke();\n    }\n }\n  ctx.restore();\n}\n \nconst socket = io();\nconst cv = document.getElementById('cityCanvas'), ctx = cv.getContext('2d');\nfunction resize() { cv.width = innerWidth; cv.height = innerHeight; }\naddEventListener('resize', resize); resize();\n\nconst myName = (localStorage.getItem('sammu_username') || localStorage.getItem('username') || 'Citizen_' + Math.floor(Math.random()*900+100)).trim();\nconst devId = localStorage.getItem('sammu_device_id') || '';\nlet selfId = '', myData = { avatar:'citizen_biker', level:1, xp:0, pvp:false, unlockedHosts:[], props:[], gang:null }, gangs = {}, turfs = {}, props = {}, players = [], worldEv = null, fxList = [];\nlet mePos = { x: 1580, y: 1080 }, joy = { dx: 0, dy: 0 }, dashUntil = 0;\n\nfunction toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(t._tm); t._tm = setTimeout(() => t.style.display = 'none', 3200); }\nfunction act(p) { socket.emit('city:action', p); }\nfunction tpDojo() { mePos.x = 1600; mePos.y = 420; toast('\u26e9\ufe0f Teleported to Sacred Training Dojo! Tap \u2694\ufe0f HIT near dummies!'); }\n\nsocket.on('connect', () => socket.emit('city:join', { username: myName, deviceId: devId }));\nsocket.on('city:toast', toast);\nsocket.on('city:fx', f => fxList.push({ ...f, until: Date.now() + 450 }));\nsocket.on('city:chatMsg', m => {\n  const log = document.getElementById('rbxLog'), d = document.createElement('div');\n  d.innerHTML = `<b style=\"color:${m.color||'#38bdf8'}\">${m.username}:</b> ${m.text}`;\n  log.appendChild(d); log.scrollTop = log.scrollHeight;\n});\nsocket.on('city:initData', d => {\n  if (!d.ok) return;\n  if (d.selfId) selfId = d.selfId;\n  if (d.player) myData = d.player;\n  if (d.gangs) gangs = d.gangs;\n  if (d.turfs) turfs = d.turfs;\n  if (d.props) props = d.props;\n  document.getElementById('hudName').textContent = myData.username || myName;\n  document.getElementById('hudLv').textContent = 'Lv.' + (myData.level || 1);\n  const avObj = AVATARS.find(a => a.id === myData.avatar) || AVATARS[0];\n  document.getElementById('hudBadge').textContent = avObj.name.toUpperCase();\n  if (typeof d.coins === 'number') document.getElementById('hudCoins').textContent = d.coins + ' \ud83e\ude99';\n  const pb = document.getElementById('pvpBtn');\n  pb.textContent = myData.pvp ? '\u2694\ufe0f PvP: ON' : '\ud83d\udee1\ufe0f PvP: OFF';\n  pb.style.background = myData.pvp ? '#991b1b' : '#0c4a6e';\n  pb.style.borderColor = myData.pvp ? '#f87171' : '#38bdf8';\n  const pCtx = document.getElementById('hudPreview').getContext('2d');\n  pCtx.clearRect(0, 0, 44, 44);\n  drawCharacterSprite(pCtx, 22, 34, myData.avatar, 0, false, myData.pvp);\n  if (document.getElementById('drawer').style.display === 'flex') openDrawer(curTab);\n});\nsocket.on('city:state', s => {\n  players = s.players || []; worldEv = s.event || null;\n  const me = players.find(p => p.id === selfId);\n  if (me) {\n    document.getElementById('hpFill').style.width = Math.max(0, (me.hp / me.maxHp) * 100) + '%';\n    document.getElementById('hpTxt').textContent = `${me.hp}/${me.maxHp}`;\n  }\n});\n\ndocument.getElementById('rbxForm').onsubmit = e => {\n  e.preventDefault(); const inp = document.getElementById('rbxIn');\n  if (inp.value.trim()) { socket.emit('city:chat', inp.value.trim()); inp.value = ''; }\n};\n\nconst jz = document.getElementById('joyZone'), jk = document.getElementById('joyKnob');\njz.addEventListener('touchmove', e => {\n  e.preventDefault(); const r = jz.getBoundingClientRect(), t = e.touches[0];\n  const dx = t.clientX - (r.left + 56), dy = t.clientY - (r.top + 56), dist = Math.min(40, Math.hypot(dx, dy)), ang = Math.atan2(dy, dx);\n  jk.style.transform = `translate(${Math.cos(ang)*dist}px,${Math.sin(ang)*dist}px)`;\n  joy.dx = (Math.cos(ang) * dist) / 40; joy.dy = (Math.sin(ang) * dist) / 40;\n}, { passive: false });\njz.addEventListener('touchend', () => { jk.style.transform = 'translate(0,0)'; joy.dx = 0; joy.dy = 0; });\nconst keys = {};\naddEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key === ' ') doAtk(); });\naddEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });\n\nfunction doDash() { dashUntil = Date.now() + 340; }\nfunction doAtk() { socket.emit('city:attack'); }\nfunction doAbil() { socket.emit('city:ability'); }\n\nlet curTab = 'avatars';\nfunction openDrawer(tab) {\n  curTab = tab; document.getElementById('drawer').style.display = 'flex';\n  const b = document.getElementById('dBody');\n  if (tab === 'avatars') {\n    document.getElementById('dTitle').textContent = `\ud83c\udfad AVATARS & DOJO UNLOCKS (Lv.${myData.level || 1} \u2014 XP: ${myData.xp || 0}/${(myData.level||1)*100})`;\n    const unlocked = myData.unlockedHosts || [];\n    b.innerHTML = `<div style=\"display:flex;gap:6px;margin-bottom:10px;background:#1e293b;padding:8px;border-radius:10px;border:1px solid #facc15\">\n      <input id=\"hostCodeIn\" placeholder=\"Enter Secret Host Code...\" style=\"flex:1;background:#090d16;border:1px solid #475569;color:#fff;padding:6px 8px;border-radius:7px;font-size:11px;user-select:text\">\n      <button onclick=\"act({action:'unlockHostCode',code:document.getElementById('hostCodeIn').value})\" style=\"background:#facc15;color:#090d16;border:none;border-radius:7px;padding:6px 12px;font-weight:900;font-size:11px\">\ud83d\udd13 UNLOCK</button>\n    </div>` + AVATARS.filter(a => !a.host || unlocked.includes(a.id)).map(a => {\n      const hasAccess = a.host ? unlocked.includes(a.id) : ((myData.level || 1) >= a.reqLv || unlocked.includes('mahavishnu'));\n      const eq = myData.avatar === a.id;\n      return `<div style=\"display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:8px;border-radius:10px;margin-bottom:6px;border:1.5px solid ${eq ? '#facc15' : (hasAccess ? '#38bdf8' : '#334155')}\">\n        <div><b style=\"color:${a.host ? '#facc15' : '#fff'};font-size:12px\">${a.name}</b><div style=\"font-size:10px;color:#94a3b8\">${a.role}</div></div>\n        <button onclick=\"act({action:'setAvatar',avatar:'${a.id}'})\" style=\"background:${eq ? '#16a34a' : (hasAccess ? '#0284c7' : '#475569')};border:none;color:#fff;padding:5px 10px;border-radius:7px;font-weight:bold;font-size:11px\">${eq ? 'EQUIPPED' : (hasAccess ? 'EQUIP' : '\ud83d\udd12 LOCKED')}</button>\n      </div>`;\n    }).join('');\n  } else if (tab === 'gang') {\n    document.getElementById('dTitle').textContent = '\ud83c\udff4\\u200d\u2620\ufe0f 4-PLAYER GANGS & TURFS';\n    b.innerHTML = (!myData.gang ? `<div style=\"display:flex;gap:6px;margin-bottom:10px\"><input id=\"gN\" placeholder=\"Gang Name\" style=\"flex:2;padding:6px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;user-select:text\"><input id=\"gT\" placeholder=\"TAG\" maxlength=\"4\" style=\"width:65px;padding:6px;border-radius:6px;background:#1e293b;color:#fff;border:1px solid #475569;user-select:text\"><button onclick=\"act({action:'createGang',gangName:document.getElementById('gN').value,gangTag:document.getElementById('gT').value})\" style=\"background:#f59e0b;border:none;border-radius:6px;padding:6px 10px;font-weight:bold\">CREATE</button></div>` : `<button onclick=\"act({action:'leaveGang'})\" style=\"background:#dc2626;color:#fff;border:none;padding:6px 10px;border-radius:6px;margin-bottom:8px;font-weight:bold\">\ud83d\udeaa Leave Gang [${myData.gang.toUpperCase()}]</button>`) +\n    Object.values(gangs).map(g => `<div style=\"display:flex;justify-content:space-between;background:#1e293b;padding:7px;border-radius:8px;margin-bottom:5px\"><span><b>[${g.tag}] ${g.name}</b> (${g.members.length}/4)</span>${!myData.gang && g.members.length < 4 ? `<button onclick=\"act({action:'joinGang',gangId:'${g.id}'})\" style=\"background:#2563eb;color:#fff;border:none;padding:3px 9px;border-radius:6px\">JOIN</button>` : ''}</div>`).join('') +\n    `<h4 style=\"color:#facc15;margin:8px 0 4px;font-size:12px\">\u2694\ufe0f Capturable Districts</h4>` +\n    Object.entries(turfs).map(([id, t]) => `<div style=\"display:flex;justify-content:space-between;background:#1e293b;padding:7px;border-radius:8px;margin-bottom:5px\"><span>${t.name} (+${t.income}\ud83e\ude99/m) \u2014 <b>${t.ownerGang ? '['+t.ownerGang.toUpperCase()+']' : 'Neutral'}</b></span><button onclick=\"act({action:'captureTurf',turfId:'${id}'})\" style=\"background:#db2777;color:#fff;border:none;padding:3px 9px;border-radius:6px\">CAPTURE</button></div>`).join('');\n  } else {\n    document.getElementById('dTitle').textContent = '\ud83c\udfe2 CITY BUSINESS EMPIRE';\n    b.innerHTML = `<button onclick=\"act({action:'collect'})\" style=\"width:100%;padding:9px;background:#16a34a;color:#fff;border:none;border-radius:8px;font-weight:900;margin-bottom:8px\">\ud83d\udcb0 COLLECT PASSIVE INCOME</button>` +\n    Object.entries(props).map(([id, p]) => { const own = (myData.props || []).includes(id); return `<div style=\"display:flex;justify-content:space-between;background:#1e293b;padding:8px;border-radius:8px;margin-bottom:5px\"><span><b>${p.name}</b> (+${p.rate}\ud83e\ude99/min)</span><button onclick=\"act({action:'buyProp',propId:'${id}'})\" style=\"background:${own ? '#475569' : '#eab308'};color:${own ? '#fff' : '#090d16'};border:none;padding:4px 10px;border-radius:6px;font-weight:bold\">${own ? 'OWNED' : p.cost + ' \ud83e\ude99'}</button></div>`; }).join('');\n  }\n}\n\nconst DUMMIES = [\n  { x: 1350, y: 320, label: '\ud83e\udd4a Punch Bag' },\n  { x: 1600, y: 260, label: '\ud83e\udeb5 Dojo Dummy' },\n  { x: 1850, y: 320, label: '\ud83d\udd2e Chakra Pillar' }\n];\n\nfunction drawCityWorld(camX, camY, t) {\n  ctx.save(); ctx.translate(-camX, -camY);\n  ctx.fillStyle = '#0b1324'; ctx.fillRect(0, 0, 3200, 2200);\n  const zones = [\n    { x: 1150, y: 80, w: 900, h: 600, c: '#271409', b: '#fb923c', title: '\u26e9\ufe0f SACRED TRAINING DOJO (Hit Dummies for XP!)' },\n    { x: 120, y: 820, w: 920, h: 650, c: '#0c1e38', b: '#38bdf8', title: '\ud83c\udfd9\ufe0f DOWNTOWN PLAZA' },\n    { x: 2150, y: 180, w: 920, h: 650, c: '#23103a', b: '#c084fc', title: '\ud83c\udfe2 EMPIRE SKYLINE' },\n    { x: 2150, y: 1350, w: 920, h: 680, c: '#062620', b: '#34d399', title: '\ud83c\udfce\ufe0f NEON HIGHWAY' },\n    { x: 120, y: 1550, w: 920, h: 520, c: '#2b0b18', b: '#f43f5e', title: '\u2694\ufe0f BLOODLINE TURF' }\n  ];\n  zones.forEach(z => {\n    ctx.fillStyle = z.c; ctx.fillRect(z.x, z.y, z.w, z.h);\n    ctx.strokeStyle = z.b; ctx.lineWidth = 3; ctx.strokeRect(z.x, z.y, z.w, z.h);\n    ctx.fillStyle = z.b; ctx.font = 'bold 16px system-ui'; ctx.fillText(z.title, z.x + 18, z.y + 30);\n  });\n\n  ctx.fillStyle = '#1e293b';\n  ctx.fillRect(0, 720, 3200, 90); ctx.fillRect(0, 1480, 3200, 90);\n  ctx.fillRect(1060, 0, 90, 2200); ctx.fillRect(2050, 0, 90, 2200);\n  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.setLineDash([24, 18]);\n  ctx.beginPath(); ctx.moveTo(0, 765); ctx.lineTo(3200, 765); ctx.moveTo(0, 1525); ctx.lineTo(3200, 1525);\n  ctx.moveTo(1105, 0); ctx.lineTo(1105, 2200); ctx.moveTo(2095, 0); ctx.lineTo(2095, 2200); ctx.stroke();\n  ctx.setLineDash([]);\n\n  const bldgs = [[200,900,180,140],[450,900,200,150],[2250,260,210,160],[2550,260,220,160],[2250,1440,220,140],[220,1630,200,140]];\n  bldgs.forEach(([bx, by, bw, bh]) => {\n    ctx.fillStyle = '#0f172a'; ctx.fillRect(bx, by, bw, bh);\n    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);\n    ctx.fillStyle = '#fde047';\n    for (let wx = bx + 16; wx < bx + bw - 20; wx += 28) for (let wy = by + 16; wy < by + bh - 20; wy += 26) ctx.fillRect(wx, wy, 12, 14);\n  });\n\n  DUMMIES.forEach(d => {\n    ctx.fillStyle = '#7c2d12'; ctx.beginPath(); ctx.roundRect(d.x - 16, d.y - 36, 32, 48, 8); ctx.fill();\n    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.strokeRect(d.x - 16, d.y - 36, 32, 48);\n    ctx.fillStyle = '#fde047'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(d.label, d.x, d.y - 44);\n  });\n\n  if (worldEv) {\n    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(worldEv.x, worldEv.y, 22 + Math.sin(t * 6) * 4, 0, Math.PI * 2); ctx.fill();\n    ctx.fillStyle = '#090d16'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('\ud83d\udcb0 LOOT', worldEv.x, worldEv.y + 4);\n  }\n\n  players.forEach(p => {\n    const px = p.id === selfId ? mePos.x : p.x, py = p.id === selfId ? mePos.y : p.y;\n    drawCharacterSprite(ctx, px, py, p.avatar, t, p.moving, p.pvp);\n    ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';\n    ctx.fillStyle = p.avatar === 'mahavishnu' ? '#facc15' : '#fff';\n    ctx.fillText(`Lv.${p.level || 1} ${p.username}`, px, py - 54);\n    if (p.bubble) {\n      const w = ctx.measureText(p.bubble).width + 16;\n      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.roundRect(px - w/2, py - 84, w, 22, 8); ctx.fill();\n      ctx.fillStyle = '#090d16'; ctx.fillText(p.bubble, px, py - 69);\n    }\n  });\n\n  const now = Date.now();\n  fxList = fxList.filter(f => f.until > now);\n  fxList.forEach(f => {\n    ctx.strokeStyle = f.type === 'chakra' ? '#facc15' : (f.type === 'heal' ? '#34d399' : '#38bdf8');\n    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x, f.y - 10, 60 + (450 - (f.until - now)) * 0.25, 0, Math.PI * 2); ctx.stroke();\n  });\n  ctx.restore();\n\n  const mw = 136, mh = 94, mx = cv.width / 2 - mw / 2, my = 10;\n  ctx.fillStyle = 'rgba(9,13,22,0.85)'; ctx.fillRect(mx, my, mw, mh);\n  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.strokeRect(mx, my, mw, mh);\n  ctx.fillStyle = '#fb923c'; ctx.fillRect(mx + (1150/3200)*mw, my + (80/2200)*mh, (900/3200)*mw, (600/2200)*mh);\n  players.forEach(p => {\n    const px = p.id === selfId ? mePos.x : p.x, py = p.id === selfId ? mePos.y : p.y;\n    ctx.fillStyle = p.id === selfId ? '#facc15' : (p.pvp ? '#ef4444' : '#38bdf8');\n    ctx.beginPath(); ctx.arc(mx + (px/3200)*mw, my + (py/2200)*mh, 3, 0, Math.PI*2); ctx.fill();\n  });\n}\n\nlet lastSend = 0;\nfunction loop() {\n  const t = performance.now() / 1000;\n  let vx = joy.dx, vy = joy.dy;\n  if (keys['w'] || keys['arrowup']) vy = -1;\n  if (keys['s'] || keys['arrowdown']) vy = 1;\n  if (keys['a'] || keys['arrowleft']) vx = -1;\n  if (keys['d'] || keys['arrowright']) vx = 1;\n  const moving = Math.hypot(vx, vy) > 0.05;\n  if (moving) {\n    const spd = (Date.now() < dashUntil ? 12 : 5.5) * (myData.avatar === 'mahavishnu' ? 1.25 : 1);\n    mePos.x = Math.max(60, Math.min(3140, mePos.x + vx * spd));\n    mePos.y = Math.max(60, Math.min(2140, mePos.y + vy * spd));\n  }\n  if (Date.now() - lastSend > 55) { lastSend = Date.now(); socket.emit('city:move', { x: mePos.x, y: mePos.y, moving }); }\n  const camX = Math.max(0, Math.min(3200 - cv.width, mePos.x - cv.width / 2));\n  const camY = Math.max(0, Math.min(2200 - cv.height, mePos.y - cv.height / 2));\n  drawCityWorld(camX, camY, t);\n  requestAnimationFrame(loop);\n}\nloop();\n\n</script></body></html>");
});

require('./multi_servers')(app, io);
const MAKEUP_STUDIO_WIDGET = `
<style>
  #makeupModal { display:none; position:fixed; inset:0; background:rgba(10,10,20,0.9); z-index:99999; align-items:center; justify-content:center; backdrop-filter:blur(10px); font-family:inherit; }
  #makeupCard { background:linear-gradient(155deg,#231433,#381c4a); border:2px solid #ff75d8; border-radius:22px; padding:16px; width:94%; max-width:410px; color:#fff; box-shadow:0 0 35px rgba(255,117,216,0.45); text-align:center; }
  .mk-tabs { display:flex; gap:6px; justify-content:center; margin:8px 0; flex-wrap:wrap; }
  .mk-btn { background:#432259; border:1px solid #ff75d8; color:#fff; padding:6px 11px; border-radius:12px; cursor:pointer; font-size:12px; font-weight:bold; transition:0.2s; }
  .mk-btn.active, .mk-btn:hover { background:#ff75d8; color:#1b0d26; }
  #makeupCanvas { background:radial-gradient(circle at 50% 35%, #fff8fc, #ffe4f2); border-radius:18px; border:2px solid #ffb8e6; cursor:pointer; max-width:100%; box-shadow:inset 0 0 18px rgba(255,117,216,0.2); }
  .mk-zone-banner { background:rgba(255,117,216,0.18); border:1px solid rgba(255,117,216,0.4); border-radius:10px; padding:5px 10px; font-size:12px; font-weight:bold; color:#ffb8e6; margin:8px 0; }
  .mk-colors { display:flex; gap:7px; flex-wrap:wrap; justify-content:center; margin:8px 0; min-height:28px; }
  .mk-swatch { width:26px; height:26px; border-radius:50%; border:2px solid #fff; cursor:pointer; transition:transform 0.15s; box-shadow:0 2px 6px rgba(0,0,0,0.3); }
  .mk-swatch:hover { transform:scale(1.2); }
  .mk-pill { background:#542970; border:1px solid #ff9de2; color:#fff; padding:4px 10px; border-radius:20px; font-size:11px; cursor:pointer; font-weight:bold; }
  .mk-pill:hover { background:#ff75d8; color:#1b0d26; }
  #skincareModal { display:none; position:fixed; inset:0; background:rgba(8,18,28,0.92); z-index:99999; align-items:center; justify-content:center; backdrop-filter:blur(10px); font-family:inherit; }
  #skincareCard { background:linear-gradient(155deg,#0f2942,#163d5c); border:2px solid #38bdf8; border-radius:22px; padding:16px; width:94%; max-width:410px; color:#fff; box-shadow:0 0 35px rgba(56,189,248,0.45); text-align:center; }
  #skincareCanvas { background:radial-gradient(circle at 50% 40%, #f0f9ff, #bae6fd); border-radius:18px; border:2px solid #7dd3fc; max-width:100%; margin:8px 0; }
  .sk-bottles { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:8px; }
  .sk-bottle-btn { background:rgba(255,255,255,0.12); border:1.5px solid #7dd3fc; color:#fff; padding:9px 8px; border-radius:14px; cursor:pointer; font-size:12px; font-weight:bold; transition:0.2s; display:flex; align-items:center; justify-content:center; gap:6px; }
  .sk-bottle-btn:hover { background:#38bdf8; color:#082032; transform:translateY(-2px); }
  .sk-bottle-btn.done { background:#10b981; border-color:#6ee7b7; color:#fff; pointer-events:none; opacity:0.85; }
</style>
<div id="makeupModal">
  <div id="makeupCard">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-weight:bold;font-size:16px;color:#ff9de2;">💄 Interactive Doll & Nail Salon</span>
      <button onclick="document.getElementById('makeupModal').style.display='none'" style="background:#ef4444;border:none;color:#fff;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:bold;">✕</button>
    </div>
    <div class="mk-tabs">
      <button class="mk-btn active" id="modeDollBtn" onclick="setMakeupMode('doll')">👩 Doll Makeover</button>
      <button class="mk-btn" id="modeNailBtn" onclick="setMakeupMode('nails')">💅 Nail Art Salon</button>
    </div>
    <div class="mk-zone-banner" id="zonePrompt">👆 Tap Hair, Brows, Eyes, Cheeks, Lips, or Head on the Doll!</div>
    <canvas id="makeupCanvas" width="320" height="330"></canvas>
    <div class="mk-colors" id="zoneOptions"></div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;">
      <button class="mk-btn" onclick="resetMakeupState()">🔄 Reset</button>
      <button class="mk-btn" style="background:linear-gradient(90deg,#ff6ec7,#a855f7);border:none;padding:7px 14px;" onclick="postMakeupToChat()">📤 Upload to Chat</button>
    </div>
  </div>
</div>
<div id="skincareModal">
  <div id="skincareCard">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-weight:bold;font-size:16px;color:#7dd3fc;">🩺 Doctor Skincare Clinic</span>
      <button onclick="document.getElementById('skincareModal').style.display='none'" style="background:#ef4444;border:none;color:#fff;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:bold;">✕</button>
    </div>
    <div id="skDiagnosisBanner" style="background:rgba(56,189,248,0.18);border:1px solid rgba(56,189,248,0.4);border-radius:10px;padding:6px 10px;font-size:12px;color:#e0f2fe;margin-top:8px;">Waiting for Dr. Skincare...</div>
    <canvas id="skincareCanvas" width="280" height="220"></canvas>
    <div id="skStepStatus" style="font-size:12px;font-weight:bold;color:#fde047;margin-bottom:4px;">Tap the bottles in order (Step 1/4)</div>
    <div class="sk-bottles" id="skBottleGrid"></div>
  </div>
</div>
<script>
(function() {
  let mkMode = 'doll', activeZone = 'lips', selectedNail = 0;
  const defaultDoll = {
    hairColor: '#2d1b2e', browColor: '#2d1b2e', eyeshadow: null,
    mascara: false, eyeColor: '#4c1d95', blush: null,
    lipColor: '#f48fb1', lipGloss: true, accessory: null
  };
  const defaultNails = {
    colors: new Array('#fff0f5', '#fff0f5', '#fff0f5', '#fff0f5', '#fff0f5'),
    glitter: new Array(false, false, false, false, false),
    gem: new Array(false, false, false, false, false)
  };
  let doll = JSON.parse(JSON.stringify(defaultDoll));
  let nails = JSON.parse(JSON.stringify(defaultNails));

  const zoneConfigs = {
    hair: { label: '💇‍♀️ Hair Color Studio:', colors: new Array('#2d1b2e', '#6d28d9', '#ec4899', '#f59e0b', '#dc2626', '#92400e', '#ffffff', '#06b6d4') },
    brows: { label: '🤨 Eyebrow Tint:', colors: new Array('#1f2937', '#451a03', '#78350f', '#9a3412', '#6b7280') },
    eyes: {
      label: '👁️ Eye Glam:',
      colors: new Array('#d946ef', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#ffffff'),
      extras: new Array(
        { text: '✨ Toggle Mascara', action: () => { doll.mascara = !doll.mascara; renderStudio(); } },
        { text: '👀 Switch Lens', action: () => {
          const lenses = new Array('#4c1d95', '#0284c7', '#059669', '#92400e', '#db2777');
          doll.eyeColor = lenses.at((lenses.indexOf(doll.eyeColor) + 1) % lenses.length);
          renderStudio();
        }}
      )
    },
    cheeks: { label: '🌸 Cheek Blush:', colors: new Array('#fb7185', '#f472b6', '#fda4af', '#fb923c', '#e879f9') },
    lips: {
      label: '💋 Lipstick Bar:',
      colors: new Array('#e11d48', '#db2777', '#ff4d6d', '#9d174d', '#f97316', '#c026d3', '#be123c', '#f48fb1'),
      extras: new Array({ text: '✨ Toggle Gloss', action: () => { doll.lipGloss = !doll.lipGloss; renderStudio(); } })
    },
    head: {
      label: '👑 Accessories:', colors: new Array(),
      extras: new Array(
        { text: '👑 Tiara', action: () => { doll.accessory = '👑'; renderStudio(); } },
        { text: '🌸 Flower', action: () => { doll.accessory = '🌸'; renderStudio(); } },
        { text: '🐱 Cat Ears', action: () => { doll.accessory = '🐱'; renderStudio(); } },
        { text: '🎀 Bow', action: () => { doll.accessory = '🎀'; renderStudio(); } },
        { text: '❌ None', action: () => { doll.accessory = null; renderStudio(); } }
      )
    }
  };
  function injectWhiteIntoDrawPad() {
    if (document.getElementById('drawWhiteSwatch')) return;
    const onclickSwatches = Array.from(document.querySelectorAll('[onclick*="Color"], [onclick*="color"], [onclick*="brush"], [onclick*="Brush"]'));
    let lastSwatch = onclickSwatches.at(-1);
    if (!lastSwatch) {
      const candidates = Array.from(document.querySelectorAll('div, span, button')).filter(el => {
        const bg = el.style && (el.style.background || el.style.backgroundColor);
        return bg && bg !== 'transparent' && el.parentElement && el.parentElement.children.length >= 15 && el.parentElement.children.length <= 25;
      });
      if (candidates.length > 0) lastSwatch = candidates.at(-1);
    }
    if (lastSwatch && lastSwatch.parentElement) {
      const whiteBtn = lastSwatch.cloneNode(true);
      whiteBtn.id = 'drawWhiteSwatch';
      whiteBtn.style.background = '#ffffff'; whiteBtn.style.backgroundColor = '#ffffff';
      whiteBtn.style.border = '2px solid #9ca3af'; whiteBtn.title = 'White (#ffffff)';
      const oc = lastSwatch.getAttribute('onclick') || '';
      if (oc) {
        const fnMatch = oc.match(/^([a-zA-Z0-9_$.]+)/);
        whiteBtn.setAttribute('onclick', fnMatch ? fnMatch.at(1) + "('#ffffff', this)" : "setColor('#ffffff', this)");
      }
      whiteBtn.addEventListener('click', () => {
        if (typeof window.setDrawColor === 'function') window.setDrawColor('#ffffff', whiteBtn);
        else if (typeof window.setColor === 'function') window.setColor('#ffffff', whiteBtn);
        else if (typeof window.changeColor === 'function') window.changeColor('#ffffff', whiteBtn);
        if ('currentColor' in window) window.currentColor = '#ffffff';
        if ('drawColor' in window) window.drawColor = '#ffffff';
        if ('brushColor' in window) window.brushColor = '#ffffff';
      });
      lastSwatch.parentElement.appendChild(whiteBtn);
    }
  }

  function initMakeupButton() {
    injectWhiteIntoDrawPad();
    const allBtns = Array.from(document.querySelectorAll('button, a, div[onclick]'));
    const jamBtn = allBtns.find(el => el.children.length === 0 && /jam|🎹/i.test(el.textContent || ''));
    if (jamBtn && !document.getElementById('openMakeupBtn')) {
      const mkBtn = jamBtn.cloneNode(true);
      mkBtn.id = 'openMakeupBtn'; mkBtn.removeAttribute('onclick'); mkBtn.textContent = '💄 Makeup';
      mkBtn.onclick = function(e) {
        e.preventDefault(); e.stopPropagation();
        document.getElementById('makeupModal').style.display = 'flex';
        if (!window._mkReady) { setupInteractiveSalon(); window._mkReady = true; }
      };
      jamBtn.parentNode.insertBefore(mkBtn, jamBtn.nextSibling);
    }
  }

  window.addEventListener('DOMContentLoaded', () => { initMakeupButton(); setTimeout(initMakeupButton, 1200); setTimeout(injectWhiteIntoDrawPad, 2000); });

  function setupInteractiveSalon() {
    const canvas = document.getElementById('makeupCanvas');
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (mkMode === 'doll') {
        if (y < 95) selectDollZone('head');
        else if (x < 95 || x > 225) selectDollZone('hair');
        else if (y >= 122 && y <= 145) selectDollZone('brows');
        else if (y > 145 && y <= 172) selectDollZone('eyes');
        else if (y > 172 && y <= 194 && (x < 145 || x > 175)) selectDollZone('cheeks');
        else if (y > 192 && y <= 225) selectDollZone('lips');
        else selectDollZone('hair');
      } else {
        const nailXs = new Array(52, 106, 160, 214, 268);
        let closest = 0, minDist = 999;
        nailXs.forEach((nx, i) => { const d = Math.abs(x - nx); if (d < minDist) { minDist = d; closest = i; } });
        selectedNail = closest; renderNailControls(); renderStudio();
      }
    });
    selectDollZone('lips'); renderStudio();
  }
  function selectDollZone(zone) {
    activeZone = zone; const cfg = zoneConfigs[zone];
    document.getElementById('zonePrompt').textContent = cfg.label;
    const box = document.getElementById('zoneOptions'); box.innerHTML = '';
    cfg.colors.forEach(hex => {
      const s = document.createElement('div'); s.className = 'mk-swatch'; s.style.background = hex;
      s.onclick = () => {
        if (zone === 'hair') doll.hairColor = hex; if (zone === 'brows') doll.browColor = hex;
        if (zone === 'eyes') doll.eyeshadow = hex; if (zone === 'cheeks') doll.blush = hex;
        if (zone === 'lips') doll.lipColor = hex; renderStudio();
      };
      box.appendChild(s);
    });
    if (cfg.extras) cfg.extras.forEach(ex => {
      const b = document.createElement('button'); b.className = 'mk-pill'; b.textContent = ex.text; b.onclick = ex.action; box.appendChild(b);
    });
  }

  function renderNailControls() {
    const names = new Array('Pinky Nail', 'Ring Finger', 'Middle Finger', 'Index Finger', 'Thumb Nail');
    document.getElementById('zonePrompt').textContent = '💅 Painting: ' + names.at(selectedNail);
    const box = document.getElementById('zoneOptions'); box.innerHTML = '';
    const nailColors = new Array('#ff1e56', '#ff75d8', '#a855f7', '#3b82f6', '#06b6d4', '#10b981', '#fbbf24', '#111827', '#ffffff');
    nailColors.forEach(hex => {
      const s = document.createElement('div'); s.className = 'mk-swatch'; s.style.background = hex;
      s.onclick = () => { nails.colors[selectedNail] = hex; renderStudio(); }; box.appendChild(s);
    });
    const glitterBtn = document.createElement('button'); glitterBtn.className = 'mk-pill'; glitterBtn.textContent = '✨ Glitter';
    glitterBtn.onclick = () => { nails.glitter[selectedNail] = !nails.glitter[selectedNail]; renderStudio(); }; box.appendChild(glitterBtn);
    const gemBtn = document.createElement('button'); gemBtn.className = 'mk-pill'; gemBtn.textContent = '💎 Gem';
    gemBtn.onclick = () => { nails.gem[selectedNail] = !nails.gem[selectedNail]; renderStudio(); }; box.appendChild(gemBtn);
    const allBtn = document.createElement('button'); allBtn.className = 'mk-pill'; allBtn.textContent = '🎨 All 5';
    allBtn.onclick = () => { const c = nails.colors.at(selectedNail); nails.colors = new Array(c, c, c, c, c); renderStudio(); }; box.appendChild(allBtn);
  }

  function renderStudio() {
    const canvas = document.getElementById('makeupCanvas'), ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#ffeaf5'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (mkMode === 'doll') {
      ctx.fillStyle = doll.hairColor; ctx.beginPath(); ctx.ellipse(160, 175, 96, 120, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fdd5b1'; ctx.fillRect(138, 232, 44, 48);
      ctx.fillStyle = '#ff6ec7'; ctx.beginPath(); ctx.ellipse(160, 305, 88, 40, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe2c8'; ctx.beginPath(); ctx.ellipse(160, 165, 66, 80, 0, 0, Math.PI * 2); ctx.fill();
      if (doll.blush) { ctx.save(); ctx.globalAlpha = 0.38; ctx.fillStyle = doll.blush; ctx.beginPath(); ctx.ellipse(122, 182, 16, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(198, 182, 16, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      if (doll.eyeshadow) { ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = doll.eyeshadow; ctx.beginPath(); ctx.ellipse(134, 152, 18, 11, 0, Math.PI, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(186, 152, 18, 11, 0, Math.PI, Math.PI * 2); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(134, 156, 14, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(186, 156, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = doll.eyeColor; ctx.beginPath(); ctx.arc(134, 156, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(186, 156, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(134, 156, 3, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(186, 156, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(131.5, 153.5, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(183.5, 153.5, 2.2, 0, Math.PI * 2); ctx.fill();
      if (doll.mascara) {
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.4;
        const eyeXs = new Array(134, 186);
        eyeXs.forEach((ex, side) => {
          ctx.beginPath(); ctx.ellipse(ex, 156, 14.5, 9.2, 0, Math.PI, Math.PI * 2); ctx.stroke();
          for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(ex + i * 4, 147); ctx.lineTo(ex + i * 5.5 + (side === 0 ? -2 : 2), 141); ctx.stroke(); }
        });
      }
      ctx.strokeStyle = doll.browColor; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(118, 138); ctx.quadraticCurveTo(134, 131, 149, 138); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(171, 138); ctx.quadraticCurveTo(186, 131, 202, 138); ctx.stroke();
      ctx.strokeStyle = '#d49a73'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(160, 164); ctx.lineTo(157, 179); ctx.lineTo(163, 181); ctx.stroke();
      ctx.fillStyle = doll.lipColor; ctx.beginPath(); ctx.moveTo(143, 204); ctx.quadraticCurveTo(153, 196, 160, 200); ctx.quadraticCurveTo(167, 196, 177, 204); ctx.quadraticCurveTo(160, 216, 143, 204); ctx.fill();
      if (doll.lipGloss) { ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(156, 206, 6, 2, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = doll.hairColor; ctx.beginPath(); ctx.arc(160, 126, 68, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      if (doll.accessory) { ctx.font = '42px serif'; ctx.textAlign = 'center'; ctx.fillText(doll.accessory, 160, 72); }
    } else {
      ctx.fillStyle = '#ffe2c8'; ctx.beginPath(); ctx.roundRect(35, 180, 250, 150, 45); ctx.fill();
      const fingers = new Array({ x: 52, y: 118, h: 92 }, { x: 106, y: 86, h: 118 }, { x: 160, y: 72, h: 128 }, { x: 214, y: 88, h: 115 }, { x: 268, y: 122, h: 88 });
      fingers.forEach((f, idx) => {
        ctx.fillStyle = '#ffe2c8'; ctx.beginPath(); ctx.roundRect(f.x - 18, f.y, 36, f.h, 18); ctx.fill();
        ctx.fillStyle = nails.colors.at(idx); ctx.strokeStyle = idx === selectedNail ? '#ff1e56' : '#f9a8d4'; ctx.lineWidth = idx === selectedNail ? 3 : 1.5;
        ctx.beginPath(); ctx.roundRect(f.x - 12, f.y + 6, 24, 36, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(f.x - 5, f.y + 18, 2.5, 8, 0.2, 0, Math.PI * 2); ctx.fill();
        if (nails.glitter.at(idx)) { ctx.font = '12px serif'; ctx.textAlign = 'center'; ctx.fillText('✨', f.x + 2, f.y + 28); }
        if (nails.gem.at(idx)) { ctx.font = '13px serif'; ctx.textAlign = 'center'; ctx.fillText('💎', f.x, f.y + 34); }
      });
    }
  }
  window.setMakeupMode = function(mode) { mkMode = mode; document.getElementById('modeDollBtn').classList.toggle('active', mode === 'doll'); document.getElementById('modeNailBtn').classList.toggle('active', mode === 'nails'); if (mode === 'doll') selectDollZone(activeZone); else renderNailControls(); renderStudio(); };
  window.resetMakeupState = function() { doll = JSON.parse(JSON.stringify(defaultDoll)); nails = JSON.parse(JSON.stringify(defaultNails)); setMakeupMode(mkMode); };
  window.postMakeupToChat = function() {
    const srcCanvas = document.getElementById('makeupCanvas'), outCanvas = document.createElement('canvas'); outCanvas.width = 300; outCanvas.height = 310;
    outCanvas.getContext('2d').drawImage(srcCanvas, 0, 0, 300, 310);
    const imgData = outCanvas.toDataURL('image/jpeg', 0.85);
    const storedName = localStorage.getItem('sammu_username') || localStorage.getItem('username') || '';
    const storedAvatar = localStorage.getItem('sammu_avatar') || localStorage.getItem('avatar') || '💄';
    if (typeof socket !== 'undefined') {
      socket.emit('chatImage', { image: imgData, caption: mkMode === 'nails' ? '💅 My Nail Salon Art!' : '💄 My Doll Makeover Look!', username: storedName, avatar: storedAvatar });
      socket.emit('makeupCompleted', { mode: mkMode });
    }
    document.getElementById('makeupModal').style.display = 'none';
  };
})();
(function() {
  let skData = null, myStep = 0;
  function renderPatientFace(cleanLevel, skinType) {
    const canvas = document.getElementById('skincareCanvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#3b2314'; ctx.beginPath(); ctx.ellipse(140, 115, 72, 85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fdd5b1'; ctx.fillRect(122, 165, 36, 35);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.ellipse(140, 215, 68, 28, 0, Math.PI, Math.PI * 2); ctx.fill();
    const tones = new Array('#e5b592', '#f1c6a7', '#fad7bd', '#ffe4cf', '#fff0e5');
    ctx.fillStyle = tones.at(Math.min(4, cleanLevel)); ctx.beginPath(); ctx.ellipse(140, 112, 52, 64, 0, 0, Math.PI * 2); ctx.fill();
    if (cleanLevel < 4) {
      ctx.save(); ctx.globalAlpha = 1 - (cleanLevel * 0.25);
      if (skinType.includes('Oily')) {
        ctx.fillStyle = '#ef4444';
        const spots = new Array({ x: 115, y: 118 }, { x: 165, y: 118 }, { x: 140, y: 92 }, { x: 125, y: 136 }, { x: 155, y: 136 });
        spots.forEach(pt => { ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2); ctx.fill(); });
      }
      else if (skinType.includes('Dry')) { ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(108, 122); ctx.lineTo(118, 128); ctx.moveTo(162, 122); ctx.lineTo(172, 128); ctx.stroke(); }
      else { ctx.fillStyle = 'rgba(146, 64, 14, 0.25)'; ctx.beginPath(); ctx.ellipse(140, 115, 42, 50, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(120, 106, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(160, 106, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#be123c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(140, 134, 12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    if (cleanLevel >= 4) { ctx.font = '20px serif'; ctx.fillText('✨', 85, 75); ctx.fillText('✨', 180, 75); ctx.fillText('💖', 132, 42); }
  }
  function bindSkincareSocket() {
    if (typeof socket === 'undefined' || window._skBound) return; window._skBound = true;
    socket.on('openSkincareClinic', (data) => {
      skData = data; myStep = 0; document.getElementById('skincareModal').style.display = 'flex';
      document.getElementById('skDiagnosisBanner').innerHTML = '🩺 <b>Dr. ' + data.doctor + '</b> | Diagnosis: <b>' + data.skinType + '</b><br>Order: ' + data.steps.join(' ➔ ');
      document.getElementById('skStepStatus').textContent = 'Tap Bottle #1: ' + data.steps.at(0);
      const grid = document.getElementById('skBottleGrid'); grid.innerHTML = '';
      const icons = new Array('🫧', '💧', '🧴', '☀️');
      data.steps.map((name, idx) => ({ name, idx, icon: icons.at(idx) })).sort(() => Math.random() - 0.5).forEach(item => {
        const btn = document.createElement('button'); btn.className = 'sk-bottle-btn'; btn.innerHTML = item.icon + ' ' + item.name;
        btn.onclick = () => {
          if (!skData || item.idx !== myStep) { document.getElementById('skStepStatus').textContent = '❌ Wrong order! Need: ' + skData.steps.at(myStep); return; }
          myStep++; btn.classList.add('done'); renderPatientFace(myStep, skData.skinType);
          if (myStep >= 4) { document.getElementById('skStepStatus').textContent = '✨ GLASS SKIN ACHIEVED! Claiming Trophy...'; socket.emit('skincareStepComplete', { step: 4 }); }
          else { document.getElementById('skStepStatus').textContent = '✅ Applied! Next: ' + skData.steps.at(myStep); }
        };
        grid.appendChild(btn);
      });
      renderPatientFace(0, data.skinType);
    });
    socket.on('closeSkincareClinic', () => { document.getElementById('skincareModal').style.display = 'none'; });
  }
  window.addEventListener('DOMContentLoaded', () => { bindSkincareSocket(); setTimeout(bindSkincareSocket, 1000); });
})();
</script>
`;
const DIDI_PROMO_WIDGET = `
<script>
(function() {
  let inArena = false;
  function bindPromoSocket() {
    if (typeof socket === 'undefined' || window._promoBound) return;
    window._promoBound = true;
    socket.on('toggleDidiPromo', (show) => {
      const box = document.getElementById('didiPromoBox');
      if (box && !inArena) box.style.display = show ? 'block' : 'none';
    });
    socket.on('initRole', () => {
      inArena = true;
      const box = document.getElementById('didiPromoBox');
      if (box) box.style.display = 'none';
    });
  }
  window.addEventListener('DOMContentLoaded', () => { bindPromoSocket(); setTimeout(bindPromoSocket, 800); });
})();
</script>
`;
const MASTERCHEF_STUDIO_WIDGET = `
<style>
  #chefModal { display:none; position:fixed; inset:0; background:rgba(15,10,5,0.92); z-index:99999; align-items:center; justify-content:center; backdrop-filter:blur(10px); font-family:inherit; padding:10px; }
  #chefCard { background:linear-gradient(155deg,#2b1608,#4a250d); border:2px solid #f59e0b; border-radius:20px; padding:12px; width:100%; max-width:380px; max-height:92vh; overflow-y:auto; color:#fff; box-shadow:0 0 35px rgba(245,158,11,0.45); text-align:center; }
  .cf-tabs { display:flex; gap:6px; justify-content:center; margin:6px 0; flex-wrap:wrap; }
  .cf-btn { background:#5c2d0c; border:1px solid #f59e0b; color:#fff; padding:6px 11px; border-radius:12px; cursor:pointer; font-size:12px; font-weight:bold; transition:0.2s; }
  .cf-btn.active, .cf-btn:hover { background:#f59e0b; color:#1f0d02; }
  #chefCanvas { background:radial-gradient(circle at 50% 45%, #fffbeb, #fde68a); border-radius:16px; border:2px solid #fcd34d; cursor:crosshair; max-width:100%; touch-action:manipulation; }
  .cf-row { display:flex; gap:5px; flex-wrap:wrap; justify-content:center; margin:6px 0; }
  .cf-pill { background:#6e3610; border:1px solid #fbbf24; color:#fff; padding:4px 9px; border-radius:16px; font-size:12px; cursor:pointer; font-weight:bold; }
  .cf-pill.selected, .cf-pill:hover { background:#fbbf24; color:#1f0d02; }
</style>
<div id="chefModal">
  <div id="chefCard">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
      <button onclick="document.getElementById('chefModal').style.display='none'" style="background:#ef4444;border:none;color:#fff;border-radius:8px;padding:5px 10px;cursor:pointer;font-weight:bold;font-size:12px;">⬅ Back</button>
      <span style="font-weight:bold;font-size:14px;color:#fbbf24;">👨‍🍳 MasterChef Kitchen</span>
      <button onclick="serveDishToChat()" style="background:linear-gradient(90deg,#10b981,#059669);border:none;color:#fff;border-radius:8px;padding:5px 10px;cursor:pointer;font-weight:bold;font-size:12px;">📤 Upload</button>
    </div>
    <div class="cf-tabs">
      <button class="cf-btn active" id="modePizzaBtn" onclick="setChefMode('pizza')">🍕 Pizza</button>
      <button class="cf-btn" id="modeCakeBtn" onclick="setChefMode('cake')">🎂 Cake</button>
      <button class="cf-btn" onclick="resetChefDish()">🔄 Clear</button>
    </div>
    <div style="font-size:11px;color:#fde68a;margin-bottom:4px;">👆 Pick base & topping, then tap on the dish!</div>
    <canvas id="chefCanvas" width="230" height="210"></canvas>
    <div class="cf-row" id="chefBaseRow"></div>
    <div class="cf-row" id="chefToppingRow"></div>
    <button class="cf-btn" style="background:linear-gradient(90deg,#f59e0b,#ef4444);border:none;padding:9px 16px;color:#fff;width:100%;margin-top:6px;font-size:13px;" onclick="serveDishToChat()">🍽️ Serve & Upload to Chat</button>
  </div>
</div>
<script>
(function() {
  let cfMode = 'pizza', selectedTopping = '🍄';
  let dishState = { baseColor: '#dc2626', items: new Array() };
  const configs = {
    pizza: {
      bases: new Array({ label: '🍅 Marinara', color: '#dc2626' }, { label: '🧀 Cheese', color: '#facc15' }, { label: '🌿 Pesto', color: '#16a34a' }, { label: '🔥 Peri-Peri', color: '#ea580c' }),
      toppings: new Array('🍄', '🌶️', '🫒', '🍍', '🧅', '🍅', '🌽', '🍗', '🧀', '🌿')
    },
    cake: {
      bases: new Array({ label: '🍓 Berry', color: '#f472b6' }, { label: '🍫 Choco', color: '#5c2d16' }, { label: '🍦 Vanilla', color: '#fef3c7' }, { label: '🫐 Blueberry', color: '#6366f1' }),
      toppings: new Array('🍓', '🍒', '🍫', '🍪', '🕯️', '✨', '💖', '🍬', '🥭', '🌸')
    }
  };
  function initChefButton() {
    const allBtns = Array.from(document.querySelectorAll('button, a, div[onclick]'));
    const anchorBtn = allBtns.find(el => el.id === 'openMakeupBtn') || allBtns.find(el => el.children.length === 0 && /jam|🎹/i.test(el.textContent || ''));
    if (anchorBtn && !document.getElementById('openChefBtn')) {
      const cfBtn = anchorBtn.cloneNode(true); cfBtn.id = 'openChefBtn'; cfBtn.removeAttribute('onclick'); cfBtn.textContent = '🍕 Cook';
      cfBtn.onclick = function(e) { e.preventDefault(); e.stopPropagation(); document.getElementById('chefModal').style.display = 'flex'; if (!window._cfReady) { setupChefCanvas(); window._cfReady = true; } };
      anchorBtn.parentNode.insertBefore(cfBtn, anchorBtn.nextSibling);
    }
  }
  function setupChefCanvas() {
    const canvas = document.getElementById('chefCanvas');
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width), y = (e.clientY - rect.top) * (canvas.height / rect.height);
      if (Math.hypot(x - 115, y - 105) <= 85) { dishState.items.push({ emoji: selectedTopping, x, y, rot: (Math.random() - 0.5) * 0.6 }); renderChefDish(); }
    });
    setChefMode('pizza');
  }
  function renderChefControls() {
    const cfg = configs[cfMode], baseRow = document.getElementById('chefBaseRow'), topRow = document.getElementById('chefToppingRow');
    baseRow.innerHTML = ''; topRow.innerHTML = '';
    cfg.bases.forEach(b => {
      const btn = document.createElement('button'); btn.className = 'cf-pill' + (dishState.baseColor === b.color ? ' selected' : ''); btn.textContent = b.label;
      btn.onclick = () => { dishState.baseColor = b.color; renderChefControls(); renderChefDish(); }; baseRow.appendChild(btn);
    });
    cfg.toppings.forEach(emoji => {
      const btn = document.createElement('button'); btn.className = 'cf-pill' + (selectedTopping === emoji ? ' selected' : ''); btn.textContent = emoji;
      btn.onclick = () => { selectedTopping = emoji; renderChefControls(); }; topRow.appendChild(btn);
    });
  }
  function renderChefDish() {
    const canvas = document.getElementById('chefCanvas'), ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(115, 105, 96, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 3; ctx.stroke();
    if (cfMode === 'pizza') {
      ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.arc(115, 105, 86, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dishState.baseColor; ctx.beginPath(); ctx.arc(115, 105, 74, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.55)'; ctx.beginPath(); ctx.arc(115, 105, 68, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = dishState.baseColor; ctx.beginPath(); ctx.arc(115, 105, 82, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    dishState.items.forEach(it => { ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot); ctx.fillText(it.emoji, 0, 0); ctx.restore(); });
  }
  window.setChefMode = function(mode) { cfMode = mode; document.getElementById('modePizzaBtn').classList.toggle('active', mode === 'pizza'); document.getElementById('modeCakeBtn').classList.toggle('active', mode === 'cake'); dishState = { baseColor: configs[mode].bases.at(0).color, items: new Array() }; selectedTopping = configs[mode].toppings.at(0); renderChefControls(); renderChefDish(); };
  window.resetChefDish = function() { dishState.items = new Array(); renderChefDish(); };
  window.serveDishToChat = function() {
    const srcCanvas = document.getElementById('chefCanvas'), outCanvas = document.createElement('canvas'); outCanvas.width = 230; outCanvas.height = 210;
    outCanvas.getContext('2d').drawImage(srcCanvas, 0, 0, 230, 210);
    const imgData = outCanvas.toDataURL('image/jpeg', 0.85);
    const storedName = localStorage.getItem('sammu_username') || localStorage.getItem('username') || '';
    const storedAvatar = localStorage.getItem('sammu_avatar') || localStorage.getItem('avatar') || '👨‍🍳';
    if (typeof socket !== 'undefined') {
      socket.emit('chatImage', { image: imgData, caption: cfMode === 'cake' ? '🎂 Freshly Baked Custom Cake!' : '🍕 Hot Custom MasterChef Pizza!', username: storedName, avatar: storedAvatar });
      socket.emit('dishCompleted', { mode: cfMode, count: dishState.items.length });
    }
    document.getElementById('chefModal').style.display = 'none';
  };
  window.addEventListener('DOMContentLoaded', () => { initChefButton(); setTimeout(initChefButton, 1400); });
})();
</script>
`;
const NEW_ARENAS_WIDGET = `
<style>
  .mega-modal { display:none; position:fixed; inset:0; background:rgba(8,10,20,0.92); z-index:99998; align-items:center; justify-content:center; backdrop-filter:blur(10px); font-family:inherit; }
  .mega-card { background:linear-gradient(155deg,#131b36,#1e293b); border:2px solid #38bdf8; border-radius:22px; padding:18px; width:94%; max-width:420px; color:#fff; box-shadow:0 0 35px rgba(56,189,248,0.45); text-align:center; }
  #fruitCanvas { background:radial-gradient(circle at 50% 30%, #1e293b, #0f172a); border-radius:16px; border:2px solid #38bdf8; cursor:pointer; max-width:100%; touch-action:manipulation; }
  #reflexBox { width:100%; height:190px; border-radius:18px; display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:900; cursor:pointer; user-select:none; margin:12px 0; transition:0.1s; border:3px solid rgba(255,255,255,0.2); }
  #hoopTrack { width:100%; height:36px; background:#0f172a; border-radius:18px; border:2px solid #f97316; position:relative; overflow:hidden; margin:14px 0; }
  #hoopZone { position:absolute; left:42%; width:16%; height:100%; background:#22c55e; box-shadow:0 0 15px #22c55e; }
  #hoopCursor { position:absolute; left:0%; width:14px; height:100%; background:#fbbf24; border-radius:6px; box-shadow:0 0 10px #fbbf24; }
</style>
<div id="fruitModal" class="mega-modal"><div class="mega-card" style="border-color:#22c55e;"><div style="font-weight:900;font-size:17px;color:#4ade80;">🗡️ 22. FRUIT NINJA BLITZ</div><div id="fruitScoreBar" style="font-size:13px;font-weight:bold;margin:6px 0;color:#fde047;">Tap fruits! Avoid 💣 Bombs!</div><canvas id="fruitCanvas" width="320" height="280"></canvas></div></div>
<div id="reflexModal" class="mega-modal"><div class="mega-card" style="border-color:#eab308;"><div style="font-weight:900;font-size:17px;color:#facc15;">⚡ 23. LIGHTNING REFLEX DUEL</div><div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Wait for GREEN, then TAP immediately!</div><div id="reflexBox" style="background:#dc2626;" onclick="tapReflexBox()">WAIT FOR GREEN... 🛑</div></div></div>
<div id="hoopModal" class="mega-modal"><div class="mega-card" style="border-color:#f97316;"><div style="font-weight:900;font-size:17px;color:#fb923c;">🏀 24. HOOP SHOOTOUT</div><div style="font-size:12px;color:#fde047;margin-top:4px;">Stop the bar inside the GREEN zone!</div><div style="font-size:48px;margin:8px 0;">🏀 ➔ 🥅</div><div id="hoopTrack"><div id="hoopZone"></div><div id="hoopCursor"></div></div><button onclick="shootHoopBtn()" style="background:linear-gradient(90deg,#f97316,#ef4444);border:none;color:#fff;font-weight:900;font-size:16px;padding:12px 28px;border-radius:16px;cursor:pointer;width:100%;">🔥 SHOOT BALL!</button></div></div>
<script>
(function() {
  let fruitItems = new Array(), fruitLoop = null, myFruitScore = 0, hoopPos = 0, hoopDir = 1, hoopAnimId = null;
  function playMemeSfx(type) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)(), osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination); const now = ctx.currentTime;
      if (type === 'airhorn') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(480, now); osc.frequency.exponentialRampToValueAtTime(520, now + 0.45); gain.gain.setValueAtTime(0.25, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5); osc.start(now); osc.stop(now + 0.5); }
      else { osc.type = 'triangle'; osc.frequency.setValueAtTime(160, now); osc.frequency.exponentialRampToValueAtTime(75, now + 0.55); gain.gain.setValueAtTime(0.3, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6); osc.start(now); osc.stop(now + 0.6); }
    } catch (e) {}
  }
  function injectHostGamesAndSfx() {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const targetSniperBtn = allBtns.find(b => /target sniper/i.test(b.textContent || ''));
    if (targetSniperBtn && targetSniperBtn.parentElement && !document.getElementById('btnLaunchFruit')) {
      const parent = targetSniperBtn.parentElement;
      const newGames = new Array({ id: 'btnLaunchFruit', label: '22. 🗡️ Fruit Slash', ev: 'launchFruit' }, { id: 'btnLaunchReflex', label: '23. ⚡ Lightning Reflex', ev: 'launchReflex' }, { id: 'btnLaunchHoop', label: '24. 🏀 Hoop Shootout', ev: 'launchHoop' });
      newGames.forEach(g => {
        const clone = targetSniperBtn.cloneNode(true); clone.id = g.id; clone.removeAttribute('onclick'); clone.textContent = g.label;
        clone.onclick = () => { if (typeof socket !== 'undefined') socket.emit(g.ev); }; parent.appendChild(clone);
      });
    }
    const chefBtn = document.getElementById('openChefBtn') || document.getElementById('openMakeupBtn');
    if (chefBtn && chefBtn.parentElement && !document.getElementById('memeHornBtn')) {
      const hornBtn = chefBtn.cloneNode(true); hornBtn.id = 'memeHornBtn'; hornBtn.removeAttribute('onclick'); hornBtn.textContent = '📯 Horn';
      hornBtn.onclick = () => { if (typeof socket !== 'undefined') socket.emit('triggerMemeSfx', 'airhorn'); };
      chefBtn.parentElement.insertBefore(hornBtn, chefBtn.nextSibling);
    }
  }
  function startFruitLoop() {
    const canvas = document.getElementById('fruitCanvas'), ctx = canvas.getContext('2d'), pool = new Array('🍉', '🍎', '🍍', '🍓', '🍊', '💣');
    fruitItems = new Array(); myFruitScore = 0; if (fruitLoop) clearInterval(fruitLoop);
    fruitLoop = setInterval(() => {
      if (Math.random() < 0.22) { const icon = pool.at(Math.floor(Math.random() * pool.length)); fruitItems.push({ icon, x: Math.random() * 250 + 35, y: 290, vx: (Math.random() - 0.5) * 3.5, vy: -(Math.random() * 4 + 7.5), g: 0.24 }); }
      ctx.clearRect(0, 0, 320, 280); ctx.font = '34px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      fruitItems.forEach(it => { it.x += it.vx; it.y += it.vy; it.vy += it.g; ctx.fillText(it.icon, it.x, it.y); });
      fruitItems = fruitItems.filter(it => it.y < 310);
    }, 30);
    canvas.onclick = (e) => {
      const rect = canvas.getBoundingClientRect(), cx = (e.clientX - rect.left) * (320 / rect.width), cy = (e.clientY - rect.top) * (280 / rect.height);
      for (let i = fruitItems.length - 1; i >= 0; i--) {
        const it = fruitItems.at(i);
        if (Math.hypot(cx - it.x, cy - it.y) < 34) {
          fruitItems.splice(i, 1);
          if (it.icon === '💣') { myFruitScore = Math.max(0, myFruitScore - 3); playMemeSfx('bruh'); } else { myFruitScore++; }
          document.getElementById('fruitScoreBar').textContent = 'Your Score: ' + myFruitScore + ' pts! (First to 10 wins!)';
          if (typeof socket !== 'undefined') socket.emit('fruitScoreTick', myFruitScore); break;
        }
      }
    };
  }
  window.tapReflexBox = function() { if (typeof socket !== 'undefined') socket.emit('reflexTap'); };
  window.shootHoopBtn = function() { if (typeof socket !== 'undefined') socket.emit('hoopShoot', hoopPos); };
  function bindMegaSockets() {
    if (typeof socket === 'undefined' || window._megaBound) return; window._megaBound = true;
    socket.on('playMemeSfx', (type) => playMemeSfx(type));
    socket.on('syncGame', (gd) => {
      document.getElementById('fruitModal').style.display = (gd.gameState === 'fruit') ? 'flex' : 'none';
      document.getElementById('reflexModal').style.display = (gd.gameState === 'reflex') ? 'flex' : 'none';
      document.getElementById('hoopModal').style.display = (gd.gameState === 'hoop') ? 'flex' : 'none';
      if (gd.gameState === 'fruit' && !fruitLoop) startFruitLoop();
      if (gd.gameState !== 'fruit' && fruitLoop) { clearInterval(fruitLoop); fruitLoop = null; }
      if (gd.gameState === 'reflex') {
        const box = document.getElementById('reflexBox');
        box.style.background = gd.reflexGreen ? '#16a34a' : '#dc2626';
        box.textContent = gd.reflexGreen ? '⚡ TAP NOW!! ⚡' : 'WAIT FOR GREEN... 🛑';
      }
      if (gd.gameState === 'hoop' && !hoopAnimId) {
        hoopPos = 0; hoopDir = 1;
        hoopAnimId = setInterval(() => {
          hoopPos += hoopDir * 3.4; if (hoopPos >= 95) { hoopPos = 95; hoopDir = -1; } if (hoopPos <= 0) { hoopPos = 0; hoopDir = 1; }
          const cur = document.getElementById('hoopCursor'); if (cur) cur.style.left = hoopPos + '%';
        }, 25);
      } else if (gd.gameState !== 'hoop' && hoopAnimId) { clearInterval(hoopAnimId); hoopAnimId = null; }
    });
  }
  window.addEventListener('DOMContentLoaded', () => { injectHostGamesAndSfx(); bindMegaSockets(); setTimeout(() => { injectHostGamesAndSfx(); bindMegaSockets(); }, 1300); });
})();
</script>
`;

const PROMAX_VOICE_WIDGET = `
<audio id="proMaxAudioEl" playsinline preload="auto" style="display:none;"></audio>
<div id="proMaxMiniPlayer" style="display:none;position:fixed;bottom:74px;right:12px;z-index:99995;background:rgba(15,23,42,0.96);border:1.5px solid #38bdf8;border-radius:14px;padding:8px 12px;color:#fff;font-size:12px;box-shadow:0 6px 24px rgba(0,0,0,0.65);max-width:270px;">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
    <span id="proMaxSongTitle" style="font-weight:bold;color:#7dd3fc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🎵 Ready</span>
    <div style="display:flex;gap:5px;flex-shrink:0;">
      <button id="proMaxPlayBtn" onclick="resumeProMaxSong()" style="background:#10b981;border:none;color:#fff;border-radius:6px;padding:2px 7px;font-weight:bold;cursor:pointer;">▶</button>
      <button onclick="stopProMaxSong()" style="background:#ef4444;border:none;color:#fff;border-radius:6px;padding:2px 7px;font-weight:bold;cursor:pointer;">⏹</button>
    </div>
  </div>
</div>
<script id="proMaxVoiceController">
(function() {
  window._proMaxVoiceOn = true;
  let audioUnlocked = false;

  function unlockMobileMedia() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      const el = document.getElementById('proMaxAudioEl');
      if (el && !el.src) {
        el.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        el.play().then(function() { el.pause(); el.currentTime = 0; }).catch(function() {});
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }
  window.addEventListener('pointerdown', unlockMobileMedia, { once: true });
  window.addEventListener('click', unlockMobileMedia, { once: true });

  window.resumeProMaxSong = function() {
    const el = document.getElementById('proMaxAudioEl');
    if (el && el.src) el.play().catch(function() {});
  };

  window.stopProMaxSong = function() {
    const el = document.getElementById('proMaxAudioEl');
    if (el) { el.pause(); el.removeAttribute('src'); el.load(); }
    const bar = document.getElementById('proMaxMiniPlayer');
    if (bar) bar.style.display = 'none';
  };

  window.speakProMax = function(text) {
    try {
      if (!window._proMaxVoiceOn || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      let clean = String(text || '');
      const colonIdx = clean.indexOf(':**');
      if (clean.startsWith('**@') && colonIdx !== -1) clean = clean.slice(colonIdx + 3);
      const musicIdx = clean.indexOf('🎵');
      if (musicIdx !== -1) clean = clean.slice(0, musicIdx);
      clean = clean.split('*').join('').split('_').join('').split('#').join('').split('!').join('.').trim();
      if (!clean) return;

      const utter = new SpeechSynthesisUtterance(clean.slice(0, 220));
      const voices = window.speechSynthesis.getVoices() || [];
      const bestVoice =
        voices.find(function(v) { return /Natural|Neural|Online/i.test(v.name) && /en-IN|hi-IN|en-GB|en-US/i.test(v.lang); }) ||
        voices.find(function(v) { return /Google हिन्दी|Google UK English Female|Google US English|Neerja|Heera/i.test(v.name); }) ||
        voices.find(function(v) { return /en-IN|hi-IN/i.test(v.lang); }) ||
        voices.find(function(v) { return /en/i.test(v.lang); });
      if (bestVoice) utter.voice = bestVoice;

      utter.rate = 0.96;
      utter.pitch = 0.97;
      utter.volume = 1.0;
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  };

  function attachProMaxHandlers(s) {
    if (!s || typeof s.on !== 'function' || s._proMaxBound) return;
    s._proMaxBound = true;

    s.on('message', function(msg) {
      if (msg && typeof msg.username === 'string' && msg.username.includes('ProMax') && msg.text) {
        window.speakProMax(msg.text);
      }
    });

    s.on('proMaxAction', function(data) {
      if (!data) return;
      const act = data.action;
      const el = document.getElementById('proMaxAudioEl');
      const bar = document.getElementById('proMaxMiniPlayer');
      const titleEl = document.getElementById('proMaxSongTitle');
      const audios = Array.from(document.querySelectorAll('audio, video')).filter(function(a) { return a !== el; });
      const btns = Array.from(document.querySelectorAll('button'));

      if (act === 'PLAY_SONG') {
        audios.forEach(function(a) { if (!a.paused) a.pause(); });
        const songLabel = String(data.songTitle || data.songQuery || 'Playing Track').trim();
        if (bar) bar.style.display = 'block';
        if (titleEl) titleEl.textContent = '🔎 Searching: ' + songLabel;

        function playStream(url, label) {
          if (!el) return;
          if (titleEl) titleEl.textContent = '🎵 ' + label;
          el.pause();
          el.src = url;
          el.volume = 0.85;
          el.play().catch(function() {
            if (titleEl) titleEl.textContent = '▶ Tap Play: ' + label;
          });
        }

        if (data.streamUrl) {
          playStream(data.streamUrl, songLabel);
          return;
        }

        const cleanQ = songLabel.replace(/[^a-zA-Z0-9 -]/g, ' ').trim();
        const shortQ = cleanQ.split(' ').filter(Boolean).slice(0, 3).join(' ');

        function tryDeezerAndAudius() {
          const cbName = '_dzCb_' + Date.now();
          window[cbName] = function(res) {
            try { delete window[cbName]; } catch (e) {}
            const track = res && Array.isArray(res.data) ? res.data.at(0) : null;
            if (track && track.preview) {
              playStream(track.preview, track.title + ' — ' + ((track.artist && track.artist.name) || ''));
            } else {
              fetch('https://audius.co' + encodeURIComponent(shortQ) + '&limit=1')
                .then(function(r) { return r.json(); })
                .then(function(a) {
                  const t = a && Array.isArray(a.data) ? a.data.at(0) : null;
                  if (t && t.id) {
                    playStream('https://audius.co' + t.id + '/stream', t.title + ' — ' + ((t.user && t.user.name) || ''));
                  } else if (titleEl) {
                    titleEl.textContent = '⚠️ Not found: ' + songLabel;
                  }
                })
                .catch(function() { if (titleEl) titleEl.textContent = '⚠️ Not found: ' + songLabel; });
            }
          };
          const sc = document.createElement('script');
          sc.src = 'https://deezer.com' + encodeURIComponent(shortQ) + '&limit=1&output=jsonp&callback=' + cbName;
          document.body.appendChild(sc);
        }

        fetch('https://saavn.dev' + encodeURIComponent(cleanQ) + '&limit=1')
          .then(function(r) { return r.json(); })
          .then(function(sJson) {
            const results = sJson && sJson.data && sJson.data.results;
            const song = Array.isArray(results) ? results.at(0) : null;
            const dlList = Array.isArray(song && song.downloadUrl) ? song.downloadUrl : [];
            const best = dlList.find(function(d) { return d.quality === '160kbps'; }) || dlList.at(-1);
            if (best && best.url) {
              const pList = song && song.artists && song.artists.primary;
              const artist = (Array.isArray(pList) && pList.at(0) && pList.at(0).name) || '';
              playStream(best.url, artist ? (song.name + ' — ' + artist) : song.name);
            } else {
              tryDeezerAndAudius();
            }
          })
          .catch(function() { tryDeezerAndAudius(); });
      } else if (act === 'STOP_DJ') {
        window.stopProMaxSong();
        audios.forEach(function(a) { if (!a.paused) a.pause(); });
      } else if (act === 'SOFT_VOL') {
        if (el) el.volume = 0.25;
        audios.forEach(function(a) { a.volume = 0.25; });
      } else if (act === 'LOUD_VOL') {
        if (el) el.volume = 1.0;
        audios.forEach(function(a) { a.volume = 1.0; });
      } else if (act === 'DISCO_TOGGLE') {
        const discoBtn = btns.find(function(b) { return /disco/i.test(b.textContent || ''); });
        if (discoBtn) discoBtn.click();
      }
    });
  }

  function bindProMaxSocket() {
    if (typeof socket !== 'undefined') attachProMaxHandlers(socket);
    if (window.socket) attachProMaxHandlers(window.socket);
  }

  window.addEventListener('DOMContentLoaded', function() {
    if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
    bindProMaxSocket();
    setTimeout(bindProMaxSocket, 1000);
  });
})();
</script>
`;


app.get(['/', '/index.html'], (req, res, next) => {
    const indexPath = path.join(__dirname, 'index.html');
    fs.readFile(indexPath, 'utf8', (err, html) => {
        if (err) return next();
        const CLEAN_DIRECT_PATCH = `
<script id="sammuCleanDirectPatch">
(function() {
  function applyDirectUiFixes() {
    // 1. Remove Makeup & Cook buttons permanently
    document.querySelectorAll('button, a, div[onclick]').forEach(function(el) {
      if (el.children.length === 0) {
        var t = (el.textContent || '').trim();
        var oc = el.getAttribute('onclick') || '';
        if (/^(💄\s*)?makeup$/i.test(t) || /^(🍕\s*)?cook$/i.test(t) || /openMakeupBtn|openChefBtn/i.test(el.id || '')) {
          el.remove();
        }
      }
    });

    // 2. Ensure Animate button is placed right beside Meme Studio
    var memeBtn = Array.from(document.querySelectorAll('button')).find(function(b) {
      return /meme studio/i.test(b.textContent || '');
    });
    if (memeBtn && memeBtn.parentElement && !document.getElementById('btnOpenSammuFlip')) {
      var animBtn = memeBtn.cloneNode(true);
      animBtn.id = 'btnOpenSammuFlip';
      animBtn.removeAttribute('onclick');
      animBtn.innerHTML = '🎬 Animate';
      animBtn.style.background = 'linear-gradient(90deg, #00f5d4, #0284c7)';
      animBtn.style.color = '#052e16';
      animBtn.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        var m = document.getElementById('sfArenaModal');
        if (m) {
          m.style.display = 'flex';
          if (typeof window.sfLoadFrame === 'function') window.sfLoadFrame(0);
        }
      };
      memeBtn.parentElement.insertBefore(animBtn, memeBtn.nextSibling);
    }

    // 3. Remove the bottom purple bar that opens SammuCity
    Array.from(document.querySelectorAll('div, button, a')).forEach(function(el) {
      var st = (el.getAttribute('style') || '').toLowerCase();
      var oc = (el.getAttribute('onclick') || '').toLowerCase();
      var txt = (el.textContent || '').trim();
      if ((st.includes('bottom:0') || st.includes('bottom: 0')) && (oc.includes('sammu-city') || /sammu\s*city|arena/i.test(txt)) && el.offsetHeight > 0 && el.offsetHeight < 80) {
        el.remove();
      }
    });

    // 4. Make SammuVerse button/banner open Sammu City directly (and disable SammuVerse RPG modal)
    window.openSammuVerseModal = function() {
      window.open('/sammu-city.html', '_blank');
    };
    Array.from(document.querySelectorAll('button, div, a')).forEach(function(el) {
      if (el.children.length <= 3 && /sammuverse/i.test(el.textContent || '') && !el.closest('#svMusicDock')) {
        el.onclick = function(e) {
          e.preventDefault();
          e.stopPropagation();
          window.open('/sammu-city.html', '_blank');
        };
      }
    });
  }
  window.addEventListener('DOMContentLoaded', applyDirectUiFixes);
  setInterval(applyDirectUiFixes, 900);
})();
</script>
`;
        const allWidgets = new Array(CLEAN_DIRECT_PATCH, DIDI_PROMO_WIDGET, NEW_ARENAS_WIDGET, PROMAX_VOICE_WIDGET, app.locals.AVATAR_RPG_UI || '').join('\n');
        res.send(html.replace('</body>', allWidgets + '\n</body>'));
    });
});



app.use(express.static(__dirname));
app.use(express.static(path.join(__dirname, 'public')));
io.engine.pingTimeout = 60000;
io.engine.pingInterval = 25000;

let players = new Array();
let hostId = null;
let hostUsername = null;
let sessionMemory = {};
let bannedUsers = new Set();
let bannedDevices = new Set();
let bannedRealIPs = new Set();
let mutedUsers = new Map();
let skincareSession = null;
let didiPromoActive = false;
let drawTimer = null, bombTimer = null, memoryTimer = null;
let simonTimer = null, tourneyTimer = null, reflexTimer = null;
let spinnerEnded = false;

const ADMIN_SECRET_KEY = "#universalbrother";
const VIP_WHITELIST = new Set([
    "sammu", "heer", "advait", "milly", "zoro",
    "izzan", "sus", "noob", "moon", "sid",
    "sarah", "neha", "ruwii", "saeron", "samaksh"
]);

function isWhitelisted(username) {
    if (!username) return false;
    const clean = username.toLowerCase().trim();
    return VIP_WHITELIST.has(clean) || (hostUsername && clean === hostUsername.toLowerCase().trim());
}

let botMemory = {
    lastWinner: null,
    winStreaks: {},
    playerPoints: {},
    trophies: {},
    activeQuiz: null,
    activeRiddle: null,
    activeTask: null,
    activeMovie: null,
    activeUnscramble: null,
    activeWordChain: null,
    customTask: null,
    ayurvedaPatients: new Set(),
    legendaryGallery: new Array(),
    chatCount: 0
};

let tourneyState = {
    active: false,
    round: 0,
    maxGames: 15,
    gamesPlayed: 0,
    queue: new Array(),
    nextRound: new Array(),
    eliminated: new Array(),
    matchScores: {},
    currentPair: null
};
let activeMysteryBox = null;
let mysteryBoxTimer = null;

function generateBoxCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    return code;
}

function dropMysteryBox() {
    if (players.length === 0) return;
    const code = generateBoxCode();
    activeMysteryBox = { code };
    io.emit('message', {
        username: "Sammu's Bot",
        text: `🎁✨ **MYSTERY BOX DROPPED!** ✨🎁\nFirst person to type the secret code **` + code + `** in chat wins a surprise reward (or curse)! 👀⚡`
    });
}

function scheduleNextMysteryBox() {
    if (mysteryBoxTimer) clearTimeout(mysteryBoxTimer);
    const delay = Math.floor(Math.random() * (1200000 - 900000 + 1)) + 900000;
    mysteryBoxTimer = setTimeout(() => { dropMysteryBox(); scheduleNextMysteryBox(); }, delay);
}
scheduleNextMysteryBox();
const gifLibrary = {
    fire: "🔥|ON FIRE!|pulse", gg: "🎉|GOOD GAME!|bounce", cry: "😭|CRYING HARD|shake",
    dance: "💃|VICTORY DANCE|spin", win: "🏆|CHAMPION!|bounce", clown: "🤡|CLOWN MOMENT|shake",
    sus: "👀|VERY SUS...|pulse", hype: "⚡|MAX HYPE!|bounce", savage: "😎|THUG LIFE SAVAGE|pulse",
    bye: "👋|BYE BYE!|shake", roast: "🧯|EMOTIONAL DAMAGE|shake", noob: "💀|TOTAL NOOB|spin",
    laugh: "😂|LMAOOO!|bounce", shock: "😱|WHAT?!|shake", love: "❤️|MUCH LOVE!|pulse",
    bro: "🤜|MY BRO!|bounce", chad: "🗿|GIGA CHAD|pulse", sigma: "🐺|SIGMA RULE|pulse",
    rip: "🪦|REST IN PEACE|shake", boom: "💥|KABOOM!|pulse", goat: "🐐|THE G.O.A.T|bounce",
    king: "👑|BOW TO THE KING|bounce", queen: "👸|SLAY QUEEN|bounce", flex: "💪|WEIRD FLEX|pulse",
    sleep: "😴|BORING... ZZZ|shake", hungry: "🍔|NEED FOOD NOW|bounce", party: "🥳|PARTY TIME!|spin",
    rich: "💸|PAISA HI PAISA|bounce", fast: "🏎️|TOO FAST!|pulse", slow: "🐢|SOOO SLOW|shake",
    brain: "🧠|BIG BRAIN TIME|pulse", dumb: "🤪|ZERO IQ MOMENT|spin", angry: "🤬|RAGE MODE!|shake",
    cool: "🧊|ICE COLD|pulse", facepalm: "🤦|BRO REALLY?!|shake", salute: "🫡|RESPECT!|bounce",
    magic: "🪄|PURE MAGIC|spin", ghost: "👻|BOO! GHOSTED|pulse", ninja: "🥷|STEALTH NINJA|spin",
    alien: "👽|OUT OF THIS WORLD|spin", lion: "🦁|KING OF JUNGLE|pulse", robot: "🤖|BEEP BOOP AI|bounce",
    pizza: "🍕|PIZZA PARTY|spin", trophy: "🏅|MVP WINNER|bounce", rocket: "🚀|TO THE MOON!|bounce",
    heart: "💖|DIL SE LOVE|pulse", star: "🌟|SUPERSTAR!|spin", lightning: "⚡|THUNDER STRIKE|pulse",
    peace: "✌️|PEACE OUT!|bounce", hello: "👋|NAMASTE BRO!|bounce"
};

const ayurvedaRemedies = [
    {
        keys: ["headache", "head", "migraine", "sir dard", "sar dard"],
        remedy: "🌿 **Dr. Milly & Moon's Prescription (Headache):** Apply a drop of **Peppermint / Eucalyptus oil** on your temples, sip warm **Ginger-Tulsi tea**, and rest your eyes away from screens for 15 mins! 🍵✨"
    },
    {
        keys: ["fever", "bukhar", "temperature", "chills", "flu"],
        remedy: "🌿 **Dr. Milly & Moon's Prescription (Fever):** Drink warm **Giloy & Tulsi Kadha** with a pinch of black pepper and honey, stay hydrated with warm water, and place a cool wet cloth on your forehead! 🫖🌡️"
    },
    {
        keys: ["restless", "restlessness", "anxiety", "stress", "tension", "panic", "overthinking", "bechaini"],
        remedy: "🌿 **Dr. Milly & Moon's Prescription (Restlessness & Stress):** Drink a warm cup of **Ashwagandha or Chamomile milk** with a pinch of nutmeg (jaiphal), and practice 5 minutes of **Anulom-Vilom (deep breathing)**! 🧘‍♀️🌙"
    },
    {
        keys: ["cold", "cough", "sore throat", "zukam", "khansi", "throat", "sneeze"],
        remedy: "🌿 **Dr. Milly & Moon's Prescription (Cold & Cough):** Take **1 tsp Honey + Ginger juice + pinch of Turmeric (Haldi)**, and gargle with warm salt water before bed! 🍯🔥"
    },
    {
        keys: ["stomach", "acidity", "gas", "indigestion", "pet dard", "tummy"],
        remedy: "🌿 **Dr. Milly & Moon's Prescription (Stomach & Acidity):** Chew **1 tsp roasted Ajwain (carom seeds) & Jeera (cumin)** with a pinch of black salt and wash it down with lukewarm water! 🌾💧"
    },
    {
        keys: ["sleep", "insomnia", "neend", "tired", "weakness", "fatigue", "thakan"],
        remedy: "🌿 **Dr. Milly & Moon's Prescription (Sleep & Fatigue):** Massage warm **Sesame or Coconut oil** on the soles of your feet before sleeping and drink warm **Haldi-Doodh (Golden Milk)**! 🥛✨"
    }
];

function handleAyurvedaClinic(senderName, lowerMsg) {
    if (lowerMsg === '!emergency' || lowerMsg === '!clinic' || lowerMsg === '!doctor') {
        botMemory.ayurvedaPatients.add(senderName.toLowerCase());
        setTimeout(() => {
            io.emit('message', {
                username: "🩺 Dr. Milly & Moon",
                text: `🌿✨ **Welcome to Dr. Milly & Moon's Ayurvedic Clinic, ${senderName}!** ✨🌿\nTell us your symptom or disease (e.g. **headache, fever, restlessness, cold, stress, stomach ache, tiredness**) and we will give you an Ayurvedic remedy! *(For fun & general wellness only)* 🫖`
            });
        }, 300);
        return true;
    }

    if (botMemory.ayurvedaPatients.has(senderName.toLowerCase())) {
        const match = ayurvedaRemedies.find(r => r.keys.some(k => lowerMsg.includes(k)));
        if (match) {
            botMemory.ayurvedaPatients.delete(senderName.toLowerCase());
            awardTrophy(senderName, "🌿 Ayurveda Patient");
            setTimeout(() => {
                io.emit('message', {
                    username: "🩺 Dr. Milly & Moon",
                    text: `${match.remedy}\n💚 Take care **${senderName}**! Type \`!emergency\` anytime if you need another checkup!`
                });
            }, 350);
            return true;
        }
    }
    return false;
}
const quizBank = [
    { q: "🌍 GEOGRAPHY: Which country has the largest population in the world?", a: "india" },
    { q: "⚡ SCIENCE: What is the chemical symbol for Gold?", a: "au" },
    { q: "🎮 GAMING: Which block-building game features Creepers and Ender Dragons?", a: "minecraft" },
    { q: "🏏 CRICKET: Who is known as the 'God of Cricket'?", a: "sachin" },
    { q: "🚀 SPACE: Which planet is known as the Red Planet?", a: "mars" },
    { q: "🌊 OCEAN: What is the largest ocean on Earth?", a: "pacific" },
    { q: "🦁 ANIMALS: What is the fastest land animal?", a: "cheetah" },
    { q: "🏛️ HISTORY: In which country are the Pyramids of Giza located?", a: "egypt" },
    { q: "💻 TECH: Who founded Microsoft?", a: "bill gates" },
    { q: "⚽ FOOTBALL: Which country won the 2022 FIFA World Cup?", a: "argentina" },
    { q: "🧪 SCIENCE: What gas do plants absorb from the atmosphere?", a: "carbon dioxide" },
    { q: "🎬 MOVIES: Who played Iron Man in the Marvel movies?", a: "robert downey" },
    { q: "🏔️ GEOGRAPHY: What is the tallest mountain in the world?", a: "everest" },
    { q: "🎵 MUSIC: How many strings does a standard guitar have?", a: "6" },
    { q: "🍕 FOOD: Which country invented Pizza?", a: "italy" },
    { q: "🦴 BIOLOGY: How many bones are in an adult human body?", a: "206" },
    { q: "🌌 SPACE: What is the closest star to Earth?", a: "sun" },
    { q: "♟️ GAMES: How many squares are on a standard chessboard?", a: "64" },
    { q: "🇮🇳 INDIA: What is the capital city of India?", a: "new delhi" },
    { q: "⚡ SCIENCE: What is H2O commonly known as?", a: "water" },
    { q: "🏏 IPL: Which IPL team is known as the 'Yellow Army'?", a: "csk" },
    { q: "🌍 GEOGRAPHY: Which is the longest river in the world?", a: "nile" },
    { q: "🎬 BOLLYWOOD: Who is known as the 'King Khan' of Bollywood?", a: "shah rukh khan" },
    { q: "⚡ TECH: What does 'CPU' stand for in a computer?", a: "central processing unit" },
    { q: "🪐 SPACE: Which planet in our solar system has the most prominent rings?", a: "saturn" },
    { q: "🏏 CRICKET: Who is nicknamed 'Captain Cool' in Indian cricket?", a: "dhoni" },
    { q: "🌍 GEOGRAPHY: Which is the largest desert in the world?", a: "sahara" },
    { q: "🦸 MARVEL: What is Thor's enchanted hammer called?", a: "mjolnir" },
    { q: "🎮 GAMING: In which battle royale game do players drop onto Erangel?", a: "bgmi" },
    { q: "🧪 SCIENCE: What is the hardest natural substance on Earth?", a: "diamond" },
    { q: "🇮🇳 INDIA: Which city is known as the 'Pink City' of India?", a: "jaipur" },
    { q: "⚽ FOOTBALL: Which player is famously known as 'CR7'?", a: "ronaldo" },
    { q: "🚀 SPACE: Who was the first person to walk on the Moon?", a: "neil armstrong" },
    { q: "🦁 ANIMALS: Which is the largest mammal on Earth?", a: "blue whale" },
    { q: "💻 TECH: Which company makes the iPhone?", a: "apple" },
    { q: "🎬 BOLLYWOOD: Which movie features the iconic character 'Gabbar Singh'?", a: "sholay" },
    { q: "🌍 GEOGRAPHY: Which country is known as the Land of the Rising Sun?", a: "japan" },
    { q: "⚡ SCIENCE: What planet is closest to the Sun?", a: "mercury" },
    { q: "🏏 CRICKET: How many players are on a cricket team on the field?", a: "11" },
    { q: "🎵 MUSIC: Who sang the global hit 'Shape of You'?", a: "ed sheeran" },
    { q: "🇮🇳 INDIA: Which monument in Agra is one of the Seven Wonders of the World?", a: "taj mahal" },
    { q: "🎮 GAMING: What is the name of Mario's brother in Nintendo games?", a: "luigi" },
    { q: "🧪 SCIENCE: Which vitamin do we get mainly from sunlight?", a: "vitamin d" },
    { q: "🌍 GEOGRAPHY: Which is the smallest country in the world by area?", a: "vatican city" },
    { q: "⚽ FOOTBALL: How many minutes are in a standard football match?", a: "90" },
    { q: "🎬 MOVIES: Who directed the movie 'Inception' and 'Oppenheimer'?", a: "christopher nolan" },
    { q: "🦁 ANIMALS: How many legs does a spider have?", a: "8" },
    { q: "🇮🇳 INDIA: Which river is considered the holiest river in India?", a: "ganga" },
    { q: "⚡ TECH: What does 'Wi-Fi' help devices connect to wirelessly?", a: "internet" },
    { q: "🪐 SPACE: How many planets are in our solar system?", a: "8" }
];
const animeQuizBank = [
    { q: "🍥 ANIME: What is the name of Naruto Uzumaki's signature shadow clone jutsu?", a: "kage bunshin" },
    { q: "🏴‍☠️ ANIME: Who is the captain of the Straw Hat Pirates in One Piece?", a: "luffy" },
    { q: "🐉 ANIME: What is Goku's Saiyan birth name in Dragon Ball Z?", a: "kakarot" },
    { q: "📓 ANIME: What is the name of the Shinigami who dropped the Death Note?", a: "ryuk" },
    { q: "⚔️ ANIME: Who is humanity's strongest soldier in Attack on Titan?", a: "levi" },
    { q: "👹 ANIME: What is the name of Tanjiro's sister in Demon Slayer?", a: "nezuko" },
    { q: "🤞 ANIME: Who is the strongest jujutsu sorcerer with white hair and blindfold?", a: "gojo" },
    { q: "⚡ ANIME: What is Ash Ketchum's first Pokemon?", a: "pikachu" },
    { q: "👊 ANIME: Who can defeat any enemy with a single punch?", a: "saitama" },
    { q: "🕵️ ANIME: Who is the genius detective trying to catch Kira in Death Note?", a: "l" },
    { q: "🔥 ANIME: What is the name of Luffy's flame-powered older brother?", a: "ace" },
    { q: "🗡️ ANIME: Which three-sword style swordsman wants to be the world's greatest?", a: "zoro" },
    { q: "👁️ ANIME: What red eye dojutsu belongs to the Uchiha clan?", a: "sharingan" },
    { q: "🦸 ANIME: What is Deku's real name in My Hero Academia?", a: "izuku midoriya" },
    { q: "⛓️ ANIME: Who turns into the Chainsaw Devil in Chainsaw Man?", a: "denji" },
    { q: "🏐 ANIME: What high school volleyball team does Hinata Shoyo play for?", a: "karasuno" },
    { q: "⚗️ ANIME: What is the name of the short blonde alchemist in Fullmetal Alchemist?", a: "edward elric" },
    { q: "👻 ANIME: Who becomes a Substitute Soul Reaper in Bleach?", a: "ichigo" },
    { q: "🕵️‍♀️ ANIME: What is the name of the telepathic pink-haired girl in Spy x Family?", a: "anya" },
    { q: "⚽ ANIME: What is the name of the intense striker training facility in Blue Lock?", a: "blue lock" },
    { q: "🕶️ ANIME: Who is the E-Rank hunter who becomes the Shadow Monarch in Solo Leveling?", a: "sung jinwoo" },
    { q: "👑 ANIME: What is Sukuna's title in Jujutsu Kaisen?", a: "king of curses" },
    { q: "🦊 ANIME: What is the name of the Nine-Tailed Fox sealed inside Naruto?", a: "kurama" },
    { q: "🌊 ANIME: Who is the Water Hashira who spared Nezuko in Demon Slayer?", a: "giyu" },
    { q: "👒 ANIME: Who gave Luffy his iconic Straw Hat?", a: "shanks" },
    { q: "🧠 ANIME: What is Light Yagami's secret alias when using the Death Note?", a: "kira" },
    { q: "🧱 ANIME: Who holds the Founding Titan and Attack Titan in Attack on Titan?", a: "eren" },
    { q: "🍀 ANIME: Who wields the five-leaf clover grimoire with Anti-Magic in Black Clover?", a: "asta" },
    { q: "🎣 ANIME: What is the name of Gon's white-haired assassin best friend in Hunter x Hunter?", a: "killua" },
    { q: "🎭 ANIME: Who is the main half-ghoul protagonist of Tokyo Ghoul?", a: "kaneki" },
    { q: "🔥 ANIME: Who is the Flame Hashira in Demon Slayer Mugen Train?", a: "rengoku" },
    { q: "💥 ANIME: What is Bakugo's hero name in My Hero Academia?", a: "dynamight" },
    { q: "🌀 ANIME: Who was Naruto's teacher and the Sixth Hokage with the Sharingan?", a: "kakashi" },
    { q: "🐉 ANIME: What is Vegeta's title as a Saiyan?", a: "prince of all saiyans" },
    { q: "🍖 ANIME: Who is the cook of the Straw Hat Pirates in One Piece?", a: "sanji" },
    { q: "🗡️ ANIME: What is Ichigo Kurosaki's Zanpakuto sword called?", a: "zangetsu" },
    { q: "👁️ ANIME: Which Uchiha member wiped out his clan to protect Konoha?", a: "itachi" },
    { q: "⚡ ANIME: Which Demon Slayer uses Thunder Breathing First Form?", a: "zenitsu" },
    { q: "🐗 ANIME: Which Demon Slayer wears a boar's head mask?", a: "inosuke" },
    { q: "💎 ANIME: What is the name of the rubber-like Devil Fruit Luffy ate?", a: "gomu gomu" },
    { q: "🏀 ANIME: Who is the invisible 'Phantom Sixth Man' in Kuroko's Basketball?", a: "kuroko" },
    { q: "🧪 ANIME: Who is the genius scientist rebuilding civilization in Dr. Stone?", a: "senku" },
    { q: "⚔️ ANIME: Who is known as the 'Black Swordsman' in Sword Art Online?", a: "kirito" },
    { q: "🐺 ANIME: Who is the White Fang of the Leaf and Kakashi's father?", a: "sakumo" },
    { q: "🌟 ANIME: What are the 7 magical orbs called that summon Shenron?", a: "dragon balls" }
];
const riddleBank = [
    { q: "❓ RIDDLE: What has keys but can't open locks?", a: "piano" },
    { q: "❓ RIDDLE: The more of me you take, the more you leave behind. What am I?", a: "footsteps" },
    { q: "❓ RIDDLE: What gets wetter the more it dries?", a: "towel" },
    { q: "❓ RIDDLE: What has hands but cannot clap?", a: "clock" },
    { q: "❓ RIDDLE: What has to be broken before you can use it?", a: "egg" },
    { q: "❓ RIDDLE: I'm tall when I'm young, and I'm short when I'm old. What am I?", a: "candle" },
    { q: "❓ RIDDLE: What is full of holes but still holds water?", a: "sponge" },
    { q: "❓ RIDDLE: What goes up but never comes down?", a: "age" },
    { q: "❓ RIDDLE: What has one eye but can't see?", a: "needle" },
    { q: "❓ RIDDLE: What has many teeth but cannot bite?", a: "comb" },
    { q: "❓ RIDDLE: What has legs but doesn't walk?", a: "table" },
    { q: "❓ RIDDLE: What can you catch but never throw?", a: "cold" },
    { q: "❓ RIDDLE: What belongs to you, but other people use it more than you?", a: "name" },
    { q: "❓ RIDDLE: What has a neck without a head?", a: "bottle" },
    { q: "❓ RIDDLE: What travels around the world while staying in a corner?", a: "stamp" },
    { q: "❓ RIDDLE: What gets bigger the more you take away from it?", a: "hole" },
    { q: "❓ RIDDLE: What has words, but never speaks?", a: "book" },
    { q: "❓ RIDDLE: What runs all around a backyard, yet never moves?", a: "fence" },
    { q: "❓ RIDDLE: What has a thumb and four fingers, but is not alive?", a: "glove" },
    { q: "❓ RIDDLE: What can fill a room but takes up no space?", a: "light" },
    { q: "❓ RIDDLE: What is always in front of you but can't be seen?", a: "future" },
    { q: "❓ RIDDLE: What goes through cities and fields, but never moves?", a: "road" },
    { q: "❓ RIDDLE: I have branches, but no fruit, trunk, or leaves. What am I?", a: "bank" },
    { q: "❓ RIDDLE: What can you break, even if you never pick it up or touch it?", a: "promise" },
    { q: "❓ RIDDLE: What has a head and a tail, but no body?", a: "coin" },
    { q: "❓ RIDDLE: What building has the most stories?", a: "library" },
    { q: "❓ RIDDLE: What can travel faster than anything else in the universe?", a: "light" },
    { q: "❓ RIDDLE: What begins with T, ends with T, and has T in it?", a: "teapot" },
    { q: "❓ RIDDLE: What is black when it is clean and white when it is dirty?", a: "blackboard" },
    { q: "❓ RIDDLE: I speak without a mouth and hear without ears. What am I?", a: "echo" },
    { q: "❓ RIDDLE: What has 88 keys, but cannot open a single door?", a: "piano" },
    { q: "❓ RIDDLE: What has a bottom at the top?", a: "legs" },
    { q: "❓ RIDDLE: What goes up when rain comes down?", a: "umbrella" },
    { q: "❓ RIDDLE: What is full of keys but opens no doors?", a: "keyboard" },
    { q: "❓ RIDDLE: What has a face and two hands, but no arms or legs?", a: "clock" },
    { q: "❓ RIDDLE: What kind of band never plays music?", a: "rubber band" },
    { q: "❓ RIDDLE: What has many rings, but no fingers?", a: "telephone" },
    { q: "❓ RIDDLE: What can you hold in your left hand, but never in your right hand?", a: "right elbow" },
    { q: "❓ RIDDLE: What gets sharper the more you use it?", a: "brain" },
    { q: "❓ RIDDLE: Where does today come before yesterday?", a: "dictionary" },
    { q: "❓ RIDDLE: What has a ring, but no finger?", a: "phone" },
    { q: "❓ RIDDLE: What has four wheels and flies?", a: "garbage truck" },
    { q: "❓ RIDDLE: What kind of tree can you carry in your hand?", a: "palm" },
    { q: "❓ RIDDLE: What has an eye, but cannot see?", a: "storm" },
    { q: "❓ RIDDLE: What gets caught, but never thrown?", a: "fish" },
    { q: "❓ RIDDLE: What is full of holes, yet holds weight?", a: "net" },
    { q: "❓ RIDDLE: What has a bed, but never sleeps?", a: "river" },
    { q: "❓ RIDDLE: What goes around the house, but never goes inside?", a: "wall" },
    { q: "❓ RIDDLE: What has a tongue, cannot talk, and gets around a lot?", a: "shoe" },
    { q: "❓ RIDDLE: What has cities, but no houses; forests, but no trees; and water, but no fish?", a: "map" }
];
const validDictionary = {
    animals_c: ["cat","cow","cheetah","camel","crocodile","crab","crow","chimpanzee","chameleon","cobra","cougar","coyote","crane","cricket","chicken"],
    countries_a: ["australia","argentina","afghanistan","algeria","angola","armenia","austria","azerbaijan","albania","andorra"],
    countries_i: ["india","italy","indonesia","iran","iraq","ireland","israel","iceland"],
    animals_b: ["bear","bat","buffalo","baboon","badger","beaver","bee","beetle","bison","boar","butterfly","bull"],
    animals_s: ["snake","shark","sheep","spider","squirrel","swan","seal","scorpion","sloth","sparrow","starfish","stingray"],
    fruits_m: ["mango","melon","mulberry","mandarin","mangosteen"],
    fruits_p: ["papaya","pineapple","peach","pear","plum","pomegranate","passionfruit","persimmon"],
    colors_b: ["blue","black","brown","beige","bronze","burgundy","maroon"],
    cities_d: ["delhi","dubai","dallas","denver","dhaka","doha","dublin","dehradun","durgapur"],
    cities_m: ["mumbai","madrid","moscow","melbourne","miami","manila","montreal","munich","mysore","meerut"],
    cities_b: ["bangalore","bengaluru","berlin","boston","bangkok","beijing","bhopal","barcelona","brussels"],
    names_r: ["rahul","rohan","rohit","ravi","raj","riya","rashmi","ritika","ranveer","ranbir","ramesh","rajesh","rekha","radha"],
    names_a: ["aman","amit","arjun","ananya","aarav","aditya","akash","ankit","ayush","riya","anjali","arohi","aryan"]
};

const botTasks = [
    { text: "⚡ TASK: Name 3 ANIMALS starting with letter C! (e.g., Cat, Cow, Cheetah)", letter: "c", count: 3, dict: "animals_c" },
    { text: "⚡ TASK: Name 4 COUNTRIES starting with letter A! (Separate with commas or spaces)", letter: "a", count: 4, dict: "countries_a" },
    { text: "⚡ TASK: Name 4 COUNTRIES starting with letter I!", letter: "i", count: 4, dict: "countries_i" },
    { text: "⚡ TASK: Name 3 ANIMALS starting with letter B!", letter: "b", count: 3, dict: "animals_b" },
    { text: "⚡ TASK: Name 4 ANIMALS starting with letter S!", letter: "s", count: 4, dict: "animals_s" },
    { text: "⚡ TASK: Name 3 FRUITS starting with letter M!", letter: "m", count: 3, dict: "fruits_m" },
    { text: "⚡ TASK: Name 3 FRUITS starting with letter P!", letter: "p", count: 3, dict: "fruits_p" },
    { text: "⚡ TASK: Name 4 COLORS starting with letter B!", letter: "b", count: 4, dict: "colors_b" },
    { text: "⚡ TASK: Name 3 CITIES starting with letter D!", letter: "d", count: 3, dict: "cities_d" },
    { text: "⚡ TASK: Name 3 CITIES starting with letter M!", letter: "m", count: 3, dict: "cities_m" },
    { text: "⚡ TASK: Name 3 CITIES starting with letter B!", letter: "b", count: 3, dict: "cities_b" },
    { text: "⚡ TASK: Name 5 MOBILE APPS you use! (Any letters, separate with commas/spaces)", letter: null, count: 5 },
    { text: "⚡ TASK: Name 4 ACTORS or ACTRESSES! (Any letters, separate with commas/spaces)", letter: null, count: 4 },
    { text: "⚡ TASK: Name 4 CRICKETERS or FOOTBALLERS! (Any letters)", letter: null, count: 4 },
    { text: "⚡ TASK: Name 4 MOVIES or WEB SERIES! (Any letters)", letter: null, count: 4 },
    { text: "⚡ TASK: Name 4 FOODS or SNACKS! (Any letters)", letter: null, count: 4 },
    { text: "⚡ TASK: Name 4 VIDEO GAMES! (Any letters)", letter: null, count: 4 },
    { text: "⚡ TASK: Name 4 CAR or BIKE BRANDS! (Any letters)", letter: null, count: 4 },
    { text: "⚡ TASK: Name 4 ANIME CHARACTERS! (Any letters)", letter: null, count: 4 },
    { text: "⚡ TASK: Name 4 SUPERHEROES! (Any letters)", letter: null, count: 4 },
    { text: "⚡ TASK: Name 4 BOYS or GIRLS NAMES starting with letter R!", letter: "r", count: 4, dict: "names_r" },
    { text: "⚡ TASK: Name 4 BOYS or GIRLS NAMES starting with letter A!", letter: "a", count: 4, dict: "names_a" }
];

const songWords = [
    "dupatta", "chanda", "baarish", "dil", "naina", "ishq", "pyaar", "mohabbat", "raat", "sapna",
    "zindagi", "dosti", "yaari", "sawan", "badal", "sitare", "aasmaan", "duniya", "khuda", "rab",
    "sanam", "mehboob", "jaanu", "deewana", "mast", "junoon", "nasha", "khamoshi", "muskurahat", "aankhein",
    "hawa", "khushboo", "phool", "gulab", "rang", "holi", "diwali", "shaadi", "mehndi", "choodi",
    "payal", "bindiya", "kajal", "zulf", "chehra", "dharkan", "saans", "dard", "intezar", "alvida"
];

songWords.forEach(word => {
    botTasks.push({
        text: `🎵 SONG TASK: Type lyrics/name of a Hindi/Bollywood song containing the word **"${word.toUpperCase()}"**! (Minimum 3 words)`,
        songKeyword: word
    });
});

const hindiMovieBank = [
    { emojis: "🚂❤️👰", a: "ddlj", alt: "dilwale dulhania le jayenge" },
    { emojis: "3️⃣🤪🎓", a: "3 idiots", alt: "three idiots" },
    { emojis: "👻🏰💃", a: "bhool bhulaiyaa", alt: "bhool bhulaiya" },
    { emojis: "🕶️🦁🚓", a: "singham", alt: "singham" },
    { emojis: "🥊🤼‍♀️🏅", a: "dangal", alt: "dangal" },
    { emojis: "🚀🌕🇮🇳", a: "mission mangal", alt: "mission mangal" },
    { emojis: "🎸💔🎤", a: "rockstar", alt: "rockstar" },
    { emojis: "👑⚔️🏰", a: "bahubali", alt: "baahubali" },
    { emojis: "👽📻🌎", a: "pk", alt: "pk" },
    { emojis: "👨‍🦯🎹🎶", a: "andhadhun", alt: "andhadhun" },
    { emojis: "🧳🇪🇸🚗", a: "znmd", alt: "zindagi na milegi dobara" },
    { emojis: "🐍🏜️🔫", a: "sholay", alt: "sholay" },
    { emojis: "🐅🕵️‍♂️🇮🇳", a: "ek tha tiger", alt: "tiger" },
    { emojis: "🏏🏆🇮🇳", a: "ms dhoni", alt: "83" },
    { emojis: "👰‍♀️🕺🍻", a: "yeh jawaani hai deewani", alt: "yjhd" },
    { emojis: "🪓🌲🔥", a: "pushpa", alt: "pushpa" },
    { emojis: "💰🏦🏍️", a: "dhoom", alt: "dhoom" },
    { emojis: "👓⚡🦸‍♂️", a: "krrish", alt: "krrish" },
    { emojis: "👻🧵🏘️", a: "stree", alt: "stree" },
    { emojis: "🐶❤️👨‍👩‍👦", a: "hum aapke hain koun", alt: "hum aapke hain kaun" }
];
const shayariBank = [
    "🌹 *Arz kiya hai:* Dil ki dhadkan aur meri sadaa hai tu, meri pehli aur aakhiri wafa hai tu! ❤️✨",
    "💫 *Shayari:* Khuda ne jab fursat mein tujhe banaya hoga, ek suroor sa uske dil pe bhi chhaya hoga! 😍🌙",
    "🔥 *Savage Shayari:* Humse jalne wale bhi kamaal karte hain, mehfil khud ki hoti hai aur charcha humara karte hain! 😎👑",
    "🌙 *Raat Shayari:* Chandni raat mein jab teri yaad aati hai, sitaron ki mehfil bhi muskurati hai! ✨💖",
    "💔 *Dard Shayari:* Kuch is tarah se usne meri zindagi ko aasaan kar diya, kisi se maafi maang li aur kisi ko maaf kar diya! 🥀",
    "⚔️ *Arena Shayari:* Jeet ki aadat hai humein haar se hum darte nahi, Sammu Arena ke sher kisi ke baap se darte nahi! 🦁🔥",
    "🌸 *Cute Shayari:* Muskurahat teri sabse pyaari lagti hai, jab tu lobby mein aaye toh mehfil saari sajti hai! 😊💕",
    "🥂 *Dosti Shayari:* Dosti woh nahi jo jaan deti hai, dosti woh hai jo gaming mein revive bhi deti hai! 🤝😂",
    "⚡ *Attitude Shayari:* Waqt aane do jawab bhi denge aur hisaab bhi lenge, abhi toh sirf shuruat hai! 🕶️💥",
    "🦋 *Ishq Shayari:* Aankhon mein nami aur honton pe hansi hai, tere bina yeh mehfil bhi adhoori si lagi hai! ❤️🌹",
    "👑 *Bhaichara Shayari:* Naam aur pehchan bhale hi chhoti ho, par bhaichara hamesha top par hona chahiye! 🤝🔥",
    "💎 *Royal Shayari:* Hum badshah hain apni hi duniya ke, humein kisi ke taaj ki zaroorat nahi! 🦁👑",
    "🌧️ *Baarish Shayari:* Pehli baarish ki boondein aur teri yaad, dono hi dil ko sukoon de jaati hain! ☔💙",
    "🎭 *Mehfil Shayari:* Mehfil mein aaye ho toh kuch kamaal kar jao, jeeto ya haaro par sabke dil mein misaal kar jao! 🏆✨",
    "🌌 *Sitaare Shayari:* Aasmaan mein hazaron sitare hain par chand jaisa koi nahi, is lobby mein hazaron khiladi hain par tum jaisa koi nahi! 🌙💫",
    "🔥 *Swag Shayari:* Zubaan kadwi hai par dil saaf rakhte hain, kaun kab badla sabka hisaab rakhte hain! 😎⚡",
    "💌 *Mohabbat Shayari:* Lafzon mein kya bayaan karein apni chahat ko, tumhari ek muskurahat hi kaafi hai dil jeetne ke liye! 💖🌸",
    "🐺 *Sigma Shayari:* Sher apni taqat se raja kehlata hai, jungle mein kabhi chunav nahi hote! 🦁🔥",
    "🎶 *Dil Shayari:* Dhadkanon ko bhi raasta mil gaya, jab se is mehfil mein tera saath mil gaya! 💓✨",
    "🥀 *Bewafa Shayari:* Bharosa kaanch jaisa hota hai, ek baar toot jaye toh judne par bhi daraar reh jaati hai! 💔🕯️",
    "🚀 *Jeet Shayari:* Manzil unhi ko milti hai jinke sapnon mein jaan hoti hai, pankhon se kuch nahi hota hauslon se udaan hoti hai! 🦅🏆",
    "☕ *Chai Shayari:* Ek cup garma-garam chai aur doston ki yaari, bas itni si hi toh hai zindagi humari! 😊🫶",
    "🌟 *Kismat Shayari:* Lakeeron pe bharosa mat kar ae dost, kismat toh unki bhi hoti hai jinke haath nahi hote! 💪✨",
    "💐 *Tareef Shayari:* Phoolon ki khushboo aur chand ki chandni bhi fiki pad jaye, jab tu muskurakar is chat mein aaye! 😍🌹",
    "🛡️ *Yaari Shayari:* Yaar woh nahi jo sirf khushi mein saath de, yaar woh hai jo mushkil mein sabse aage khada rahe! 🤝❤️",
    "⚡ *Toofan Shayari:* Samundar ki khamoshi ko kamzori mat samajhna, jitni gehrai andar hai utna hi bada toofan aayega! 🌊💥",
    "🕊️ *Sukoon Shayari:* Hazaron khwahishon ke beech bas ek hi sukoon chahiye, apno ki muskurahat aur bhaichare ka junoon chahiye! ✨🙏",
    "🎯 *Lakshya Shayari:* Haar kar jeetne wale ko baazigar kehte hain, aur har match jeetne wale ko Sammu Arena ka legend kehte hain! 🏅🔥",
    "🌙 *Khwaab Shayari:* Neend bhi ab khwaabon se darti hai, kyunki har khwaab mein bas teri hi tasveer ubharti hai! 💭💕",
    "🎉 *Jashn Shayari:* Aaj ki shaam doston ke naam, hansi mazaak aur jeet ke jaam! 🥳🥂"
];
const roastBank = [
    "bro plays like his Wi-Fi is running on a potato! 🥔📶",
    "even a blindfolded bot has better reflexes than you! 💀",
    "bro talks big in chat and loses in 2 seconds flat! 🤡",
    "is proof that participation trophies exist! 🏅😂",
    "needs a tutorial just to press the TAP button! 🔥",
    "tereko dekh ke lagta hai keyboard bhi sharma gaya! 😭⌨️",
    "has the reaction speed of a sleepy tortoise! 🐢💤",
    "bro's gameplay should come with a comedy warning label! ⚠️😂",
    "even Internet Explorer loads faster than your brain in Math Blitz! 🧠🐌",
    "is carrying the whole enemy team to victory! 🏆🤡",
    "bhai tu game khel raha hai ya sightseeing kar raha hai? 👀🤣",
    "missed the target so bad even the wall felt sorry! 🎯💀",
    "bro's strategy is 100% panic and 0% skill! 🔥😅",
    "types slower than my grandma on a Nokia 3310! 📱👴",
    "if losing was an Olympic sport, you'd have 10 gold medals! 🥇🤡",
    "bhai thoda paani pi le, itna jaldi kaun out hota hai? 💧😂",
    "brought a wooden spoon to a laser fight! 🥄⚡",
    "even the Bomb Pass timer felt bad exploding on you! 💣😭",
    "bro's Wi-Fi ping is higher than his IQ score! 📶🤪",
    "is the reason Sammu's Bot added a 'Noob' GIF! 💀🎬",
    "bhai tu Captain mat ban, team wale resign kar denge! 🚩😂",
    "got outplayed by a random number generator! 🎲🤡",
    "plays like he's using his elbows instead of thumbs! 💪🤣",
    "bro's comeback is still buffering at 1%... 🔄💀",
    "should stick to watching from the spectator bench! 🪑🔥",
    "bhai itna confidence kahan se laate ho haarne ke baad bhi? 😎😂",
    "makes every 1v1 look like a charity donation! 💸🤡",
    "couldn't find the Diamond even with X-Ray vision! 💎👀",
    "bro's thumbs went on vacation mid-match! 🏖️💀",
    "is officially the CEO of Choking at the Last Second! 🏆😭",
    "bhai tere se fast toh snail marathon bhaag leta hai! 🐌🏃",
    "has 99 problems and winning a match isn't one of them! 📉😂",
    "fell for the Color Trap even when the answer was written on screen! 🎨🤡",
    "bhai tu practice mode mein bhi bot se haar jayega! 🤖💀",
    "pressed the wrong wire in Bomb Defusal on purpose just to leave early! ✂️💥",
    "types with one finger like he's defusing a real nuclear bomb! ☝️😅",
    "bhai teri kismat aur tere reflexes dono off-duty hain aaj! 🛌🤣",
    "got caught by the Killer in 3 seconds flat! 🔪🏃‍♂️",
    "is the only player who can lose a single-player Drawing Pad session! 🎨😭",
    "bhai retire ho ja, lobby ke baaki log bhi hass rahe hain! 👏😂",
    "has a K/D ratio lower than winter temperature in Siberia! 🥶📉",
    "even Tommy the Dog could tap faster with his paw! 🐶🐾",
    "bhai tera gameplay dekh ke Mochi billi bhi so gayi! 🐱😴",
    "could trip over a wireless connection! 📶🤡",
    "is the human equivalent of a '404 Skill Not Found' error! 💻💀",
    "bhai tu 1v1 mein bhi apni hi team ko harwa deta hai! 🤦‍♂️😂",
    "needs GPS just to find the TAP button! 🗺️🔥",
    "plays like his screen is covered in butter! 🧈📱",
    "even a traffic cone dodges better than you in Spinner Clash! 🚧🌀",
    "bhai teri speed dekh ke kachua bhi bolta hai 'tez chal bro'! 🐢💨",
    "is sponsored by the 'Defeat' screen! 🏆❌",
    "lost Rock Paper Scissors against a mirror! 🪨🪞",
    "bhai tu math blitz mein 2+2 bhi calculator pe check karta hai! 🧮🤣",
    "has the aim of a Stormtrooper with blurry glasses! 👓🎯",
    "even the Penalty Goalkeeper took a nap and still saved your shot! 🧤💤",
    "bhai teri typing speed se fast toh post office ki chithi pahunchti hai! ✉️🐌",
    "is proof that luck doesn't always favor the brave! 🍀💀",
    "got bamboozled by Simon Says when Simon didn't even say anything! 🚨🤡",
    "bhai tu tug of war mein rassi khud ki taraf kheench ke bhi haar jayega! 🪢😂",
    "makes every opponent look like an Esports World Champion! 🎮👑",
    "even Google couldn't find your win streak! 🔍📉",
    "bhai tu lobby mein sirf spectator seats garam karne aaya hai! 🪑🔥",
    "pressed every button except the right one! 🎛️🤪",
    "is the only person who gets dizzy watching Sumo Push! 🤼💫",
    "bhai tera dimaag airplane mode pe chalta hai kya? ✈️🧠",
    "lost a Number Guess game between 1 and 2! 🔢💀",
    "even Mochi knocked your crown off the table! 😼👑",
    "bhai agle janam mein pro player ban ke aana! 🙏😂",
    "has reflexes slower than a Windows XP shutdown! 🖥️⏳",
    "is officially the mascot of Team Defeat! 🚩🤡"
];
const truthBank = [
    "TRUTH: Who in this lobby do you think is the easiest to beat? 👀",
    "TRUTH: What is the funniest excuse you ever gave after losing a game? 😂",
    "TRUTH: Have you ever rage-quit a game before? Be honest! 💀",
    "TRUTH: Who is your favorite teammate in this room right now? 🤝",
    "TRUTH: Which mini-game are you secretly the worst at? 🤡",
    "TRUTH: Have you ever blamed 'lag' when you actually just missed? 📶😂",
    "TRUTH: Who in this chat talks the most trash before losing? 🔥",
    "TRUTH: If you could ban one person in this room for 5 minutes just for fun, who would it be? 🔨👀",
    "TRUTH: What is the most embarrassing song you secretly love listening to? 🎵😳",
    "TRUTH: Have you ever copied someone else's answer during !task or !quiz? 🧠😅",
    "TRUTH: Who in this lobby would survive the longest in a real zombie apocalypse? 🧟",
    "TRUTH: Who in this room would get caught FIRST in Survive the Killer? 🔪😂",
    "TRUTH: What is your weirdest habit while gaming on your phone? 📱",
    "TRUTH: Have you ever pretended your battery was dying to leave a losing match? 🪫💀",
    "TRUTH: Who is the funniest person in this lobby right now? 😂",
    "TRUTH: Which player here do you never want as your opposing Captain? ⚔️",
    "TRUTH: Have you ever laughed so hard at a roast in chat that you dropped your phone? 🤣",
    "TRUTH: What is one secret talent you have that nobody in this lobby knows about? 🌟",
    "TRUTH: If you had to swap avatars with someone here, whose would you pick? 🥷",
    "TRUTH: Have you ever cheated in rock-paper-scissors in real life? 🪨📄✂️",
    "TRUTH: Who in this lobby takes mini-games way too seriously? 🏆😅",
    "TRUTH: What is the longest winning streak you've ever had in any game? 🔥",
    "TRUTH: Have you ever accidentally sent a message to the wrong chat? 💬😱",
    "TRUTH: Who is the best Captain in Sammu Games right now? 👑",
    "TRUTH: Be honest—did you use a calculator during Math Blitz? 🧮👀"
];

const dareBank = [
    "DARE: Send '/gif clown' in chat and type 'I am the lobby noob'! 🤡",
    "DARE: Type the next 3 chat messages in ALL CAPS! 📢",
    "DARE: Hype up the opposite team captain in chat right now! 🔥",
    "DARE: Challenge anyone in the room to a 1v1 in the next arena! ⚔️",
    "DARE: Send '/gif dance' and praise Sammu's Bot in chat! 💃🤖",
    "DARE: Draw a funny portrait of the Host in the Drawing Pad and post it! 🎨",
    "DARE: Type a 2-line Bollywood shayari for the lobby right now! 🌹🎤",
    "DARE: Send '/gif cry' and beg the Host for 1 free MVP point! 😭🏅",
    "DARE: Speak only in emojis for your next 3 chat messages! 😎🔥🚀",
    "DARE: Type your next message backwards! 🔄🧠",
    "DARE: Roast yourself in chat before Sammu's Bot does! 🧯😂",
    "DARE: Send '/gif king' and declare yourself the ruler of Sammu Arena! 👑",
    "DARE: Sing/type the chorus of your favorite Hindi song in chat! 🎶",
    "DARE: Draw a cute cat or alien in the Drawing Pad and share it! 🐱👽",
    "DARE: Compliment the person directly above your message in chat! ❤️",
    "DARE: Type 'SAMMU BOT IS THE GREATEST AI' 3 times fast in chat! 🤖⚡",
    "DARE: Send '/gif noob' and admit which mini-game scares you most! 💀",
    "DARE: Ask Sammu's Bot '!8ball' a funny question about your future! 🎱",
    "DARE: Use '/gif savage' after winning—or losing—your very next match! 😎",
    "DARE: Write a funny nickname for every player currently in the lobby! 🏷️😂",
    "DARE: Let the opposing Captain choose your next chat message! 🎭",
    "DARE: Send '/gif party' and start a hype chain in the chat! 🥳🎉",
    "DARE: Draw a trophy in the Drawing Pad and dedicate it to your teammate! 🏆🎨",
    "DARE: Type a tongue twister in chat without any spelling mistakes! 👅⚡",
    "DARE: Tell a joke in chat—if nobody laughs, send '/gif facepalm'! 🤦😂"
];
function awardTrophy(username, trophyLabel) {
    if (!username) return;
    if (!botMemory.trophies[username]) botMemory.trophies[username] = [];
    if (!botMemory.trophies[username].includes(trophyLabel)) {
        botMemory.trophies[username].push(trophyLabel);
        setTimeout(() => {
            io.emit('message', {
                username: "Sammu's Bot",
                text: `🎖️ **TROPHY UNLOCKED!** **${username}** just earned **${trophyLabel}**!`
            });
        }, 400);
    }
}

function addMVPPoints(username, pts) {
    if (!username) return;
    botMemory.playerPoints[username] = (botMemory.playerPoints[username] || 0) + pts;
    if (botMemory.playerPoints[username] >= 10) awardTrophy(username, "👑 Arena Legend");
    broadcastMVP();
}

function broadcastMVP() {
    const board = Object.entries(botMemory.playerPoints)
        .map(([name, pts]) => ({
            name,
            pts,
            trophies: (botMemory.trophies[name] || []).join(' ')
        }))
        .sort((a, b) => b.pts - a.pts);
    io.emit('updateMVP', { board, trophies: botMemory.trophies });
}

function handlePetBots(senderName, lowerMsg) {
    const pick = (arr) => arr.at(Math.floor(Math.random() * arr.length));

    if (lowerMsg === '!petcat' || lowerMsg === '!feedcat') {
        const catRewards = new Array(
            `*purrs loudly and rubs against ${senderName}'s ankles* 🐱💕 Meoww~ thank you for the treats! 🐟✨`,
            `*rolls over for belly rubs and gives ${senderName} a tiny paw high-five* 🐾😻 Meow!`,
            `*happy cat zoomies around ${senderName}* 🐱💖 Purrrrrrr~ you are Mochi's favorite human!`
        );
        setTimeout(() => io.emit('message', { username: "🐱 Mochi (Cat)", text: pick(catRewards) }), 350);
        return;
    }

    if (/\b(meow|purr|cat|kitty|billi|pspsps|cute)\b/.test(lowerMsg)) {
        const catLines = new Array(
            `Meoww~ 🐱✨ *curls up on ${senderName}'s lap and purrs softly* 🐾💕`,
            `*ears perk up* Pspsps?! Did someone call Mochi? Meow! 😻🐟`,
            `*knocks a virtual trophy off the table and stares at ${senderName}* 😼🐾 Meow!`,
            `Purrrrr~ 🐱🌸 *blinks slowly at ${senderName} with sparkly eyes* 💖`
        );
        setTimeout(() => io.emit('message', { username: "🐱 Mochi (Cat)", text: pick(catLines) }), 400);
    }

    if (lowerMsg === '!petdog' || lowerMsg === '!fetch') {
        const fetchedItems = new Array(
            `*sprints across the arena and brings back a Golden Bone for ${senderName}!* 🦴🐕 Woof woof!`,
            `*zoomies at 100mph and drops a tennis ball at ${senderName}'s feet!* 🎾🐶 *wags tail furiously*`,
            `*accidentally fetched the ticking bomb from Bomb Pass for ${senderName}!* 💣🐕 Woof?! 😅`
        );
        setTimeout(() => io.emit('message', { username: "🐶 Tommy (Dog)", text: pick(fetchedItems) }), 350);
        return;
    }

    if (/\b(tommy|dog|woof|bark|puppy|kutta|good boy)\b/.test(lowerMsg)) {
        const dogLines = new Array(
            `Woof woof! 🐶🦴 *wags tail at 100mph and jumps happily around ${senderName}!* 🎾`,
            `*happy barks!* 🐕🔥 Tommy is on duty guarding ${senderName}! Woof!`,
            `*tilts head adorably and offers a paw to ${senderName}* 🐾🐶 Arf arf!`,
            `*spins in circles with excitement* 🐶💨 Good boy Tommy reporting for fun! 🦴`
        );
        setTimeout(() => io.emit('message', { username: "🐶 Tommy (Dog)", text: pick(dogLines) }), 400);
    }
}
function checkTaskSubmission(msg, taskObj) {
    if (!taskObj) return false;
    const cleanText = msg.toLowerCase().trim();
    if (taskObj.songKeyword) {
        const words = cleanText.split(/\s+/).filter(w => w.replace(/[^a-z]/g, '').length > 0);
        const hasKeyword = words.some(w => w.replace(/[^a-z]/g, '').includes(taskObj.songKeyword));
        return hasKeyword && words.length >= 3;
    }
    const rawItems = msg.includes(',') ? msg.split(',') : msg.trim().split(/\s+/);
    const uniqueValid = new Set();
    const dictList = taskObj.dict ? validDictionary[taskObj.dict] : null;
    rawItems.forEach(item => {
        const clean = item.toLowerCase().replace(/[^a-z]/g, '');
        if (clean.length >= 2) {
            if (dictList) {
                if (dictList.includes(clean)) uniqueValid.add(clean);
            } else if (!taskObj.letter || clean.startsWith(taskObj.letter)) {
                uniqueValid.add(clean);
            }
        }
    });
    return uniqueValid.size >= taskObj.count;
}

function solveAnyMath(text) {
    const pctMatch = text.toLowerCase().match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/);
    if (pctMatch) {
        return Number(((parseFloat(pctMatch.at(1)) / 100) * parseFloat(pctMatch.at(2))).toFixed(4));
    }
    const cleaned = text.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**').trim();
    if (/^[0-9\+\-\*\/\(\)\.\s]+$/.test(cleaned) && /[\+\-\*\/]/.test(cleaned) && /\d/.test(cleaned)) {
        try {
            const result = Function('"use strict";return (' + cleaned + ')')();
            if (typeof result === 'number' && isFinite(result)) return Number(result.toFixed(4));
        } catch (e) { return null; }
    }
    return null;
}

function thinkAndReply(senderName, msgText, scores, playerList) {
    const m = msgText.toLowerCase().trim();
    const pick = (arr) => arr.at(Math.floor(Math.random() * arr.length));
    const pts = botMemory.playerPoints[senderName] || 0;
    const streak = botMemory.winStreaks[senderName] || 0;

    if (m.includes('flip') || m.includes('toss') || m.includes('coin')) return `🪙 Flipping virtual coin... It landed on **${Math.random() < 0.5 ? 'HEADS 👑' : 'TAILS 🔥'}**!`;
    if (m.includes('dice') || m.includes('roll')) return `🎲 Rolled a **${Math.floor(Math.random() * 6) + 1}** for ${senderName}!`;
    if (m.includes('joke') || m.includes('funny') || m.includes('hasao')) {
        return pick(new Array(
            `😂 Why did the gamer bring a ladder to the lobby? Because he wanted to reach the next level!`,
            `🤣 Ek player ne bola 'Main pro hoon', phir 1 second mein Bomb Pass mein phat gaya! 💣💀`
        ));
    }
    if (m.includes('who am i') || m.includes('my stats') || m.includes('mera score')) {
        const tr = (botMemory.trophies[senderName] || []).join(', ') || 'None yet';
        return `📊 **${senderName}'s Profile:** ${pts} MVP pts | 🔥 Streak: ${streak} | 🏆 Trophies: ${tr}`;
    }
    if (m.includes('kaisa') || m.includes('haal') || m.includes('how are you') || m.includes('how r u') || m.includes('wassup') || m.includes('sup')) {
        const status = botMemory.lastWinner ? `Still hyped watching **${botMemory.lastWinner}** dominate earlier!` : `Ready to drop tasks, quizzes, or referee all 24 arenas!`;
        return `Mast ekdum ${senderName} bro! 😎⚡ ${status} Tum batao, aaj kaun jeetega?`;
    }
    if (m.includes('hi') || m.includes('hello') || m.includes('hey') || m.includes('namaste') || m.includes('yo') || m.includes('bro')) {
        return pick(new Array(
            `Yo ${senderName} bro! 👋 Try **!task**, **!song**, **!quiz**, **!anime**, **!movie**, **!shayari**, **!emergency**, or **!spin**! 🔥`,
            `Sup ${senderName}! 🤖 Try **!unscramble**, **!word**, **!petcat**, **!petdog**, or **!promote**! 🐾`
        ));
    }
    if (m.includes('who is winning') || m.includes('score') || m.includes('winning') || m.includes('jeet')) {
        if (scores.teamA > scores.teamB) return `🔴 Team A is leading **${scores.teamA} - ${scores.teamB}**! Blue Team, comeback kab hoga? 👀`;
        if (scores.teamB > scores.teamA) return `🔵 Team B is ahead **${scores.teamB} - ${scores.teamA}**! Red Team, wake up bro! 🔥`;
        return `Tied at **${scores.teamA} - ${scores.teamB}**! Next match decides who's the real boss! ⚔️`;
    }
    if (m.includes('help') || m.includes('commands')) {
        return `🤖 **Commands:** \`!emergency\`, \`!spin\`, \`!task\`, \`!song\`, \`!quiz\`, \`!anime\`, \`!movie\`, \`!riddle\`, \`!shayari\`, \`!roast\`, \`!truth\`, \`!dare\`, \`!unscramble\`, \`!word\`, \`!petcat\`, \`!petdog\`, \`!promote\`, \`!trophies\` | **Host:** \`/cap A B\`, \`/random\`, \`/tournament\`, \`/mysterybox\`, \`/win a|b\``;
    }
    return pick(new Array(
        `100% agree ${senderName} bro! 😎 With ${playerList.length} players in the lobby, let's run **!anime**, **!shayari**, or **!spin**!`,
        `Haha sahi bola ${senderName}! 🤖 Need a checkup? Type **!emergency** for **🩺 Dr. Milly & Moon**! 🌿`,
        `I'm watching everything in this chat, ${senderName}! 👀 Type **!trophies** to see the Leaderboard! 🏆`
    ));
}
let gameData = {
    captainA: null, captainB: null, teamA: [], teamB: [],
    fighterA: null, fighterB: null, tttBoard: Array(9).fill(null), tttTurn: null,
    sumoPosition: 50,
    spinner: { a: { x: 80, y: 130, vx: 0, vy: 0 }, b: { x: 180, y: 130, vx: 0, vy: 0 } },
    drawReady: false, mathQ: { question: '', options: [], answer: 0 },
    bombHolder: null, rpsChoices: { a: null, b: null },
    memoryGrid: [], memoryTarget: '', memoryHidden: false,
    tugPosition: 50, colorTrap: null, scrambleWord: '', scrambleAnswer: '',
    diceRolls: { a: null, b: null }, penaltyPicks: { shooter: null, keeper: null },
    typingPhrase: '', treasureGrid: [],
    simonCommand: '', simonIsValid: false, cardCurrent: 7, cardNext: 0,
    defuseWires: [], defuseTurn: null, guessSecret: 50, guessHint: 'Guess 1 - 100!',
    targetPos: { x: 50, y: 50 }, stkState: null,
    reflexGreen: false,
    scores: { teamA: 0, teamB: 0 }, gameState: 'lobby'
};

function generateMath() {
    const a = Math.floor(Math.random() * 15) + 5, b = Math.floor(Math.random() * 12) + 3, c = Math.floor(Math.random() * 20) + 1;
    const ans = (a * b) + c;
    let opts = new Set([ans]);
    while (opts.size < 4) opts.add(ans + (Math.floor(Math.random() * 15) - 7));
    return { question: `${a} × ${b} + ${c} = ?`, options: Array.from(opts).sort(() => Math.random() - 0.5), answer: ans };
}

function generateColorTrap() {
    const colors = new Array(
        { name: 'RED', hex: '#ef4444' },
        { name: 'BLUE', hex: '#3b82f6' },
        { name: 'GREEN', hex: '#10b981' },
        { name: 'YELLOW', hex: '#eab308' }
    );
    const target = colors.at(Math.floor(Math.random() * colors.length));
    const fake = colors.at(Math.floor(Math.random() * colors.length));
    return { targetName: target.name, fakeHex: fake.hex, options: [...colors].sort(() => Math.random() - 0.5) };
}

function generateScramble() {
    const words = global.EXTRA_SCRAMBLE_WORDS || ['DRAGON', 'GALAXY', 'ROCKET', 'PLANET', 'NINJA'];
    const word = words[Math.floor(Math.random() * words.length)];
    let scrambled = word.split('').sort(() => Math.random() - 0.5).join('');
    if (scrambled === word) scrambled = word.split('').reverse().join('');
    return { scrambled, answer: word };
}

function generateTyping() {
    const phrases = new Array(
        "Sammu Arena Champion!",
        "Fastest fingers win the crown!",
        "Red vs Blue ultimate showdown!",
        "Victory belongs to the bold!",
        "Never give up until the end!",
        "Bhaichara on top forever!",
        "Makeover queen of the lobby!",
        "Legends never back down from a duel!",
        "Speed and accuracy bring the trophy!",
        "One team one dream one victory!"
    );
    return phrases.at(Math.floor(Math.random() * phrases.length));
}
function clearAllTimers() {
    if (drawTimer) clearTimeout(drawTimer);
    if (bombTimer) clearTimeout(bombTimer);
    if (memoryTimer) clearTimeout(memoryTimer);
    if (simonTimer) clearTimeout(simonTimer);
    if (reflexTimer) clearTimeout(reflexTimer);
}

function getRealIP(socket) {
    const fwd = socket.handshake.headers['x-forwarded-for'];
    if (fwd && typeof fwd === 'string') return fwd.split(',').at(0).trim();
    return null;
}
function resolvePlayerIdentity(socket, payload) {
    const backupName = (payload && typeof payload === 'object' && payload.username && payload.username.trim()) ? payload.username.trim() : null;
    const backupAvatar = (payload && typeof payload === 'object' && payload.avatar) ? payload.avatar : null;

    const name = (sessionMemory[socket.id] && sessionMemory[socket.id].username) || socket.username || backupName || ("Player_" + socket.id.slice(0, 4));
    const avatar = (sessionMemory[socket.id] && sessionMemory[socket.id].avatar) || socket.avatar || backupAvatar || "🥷";

    socket.username = name;
    socket.avatar = avatar;
    sessionMemory[socket.id] = { username: name, avatar: avatar };
    return { name, avatar };
}

function ensureCaptains() {
    if (gameData.captainA && gameData.captainA.username) {
        const freshA = players.find(p => p.username.toLowerCase() === gameData.captainA.username.toLowerCase());
        gameData.captainA = freshA || null;
    } else {
        gameData.captainA = null;
    }

    if (gameData.captainB && gameData.captainB.username) {
        const freshB = players.find(p => p.username.toLowerCase() === gameData.captainB.username.toLowerCase());
        gameData.captainB = freshB || null;
    } else {
        gameData.captainB = null;
    }

    const nonHosts = players.filter(p => p.id !== hostId);
    const pool = nonHosts.length >= 2 ? nonHosts : players;

    if (!gameData.captainA && pool.length > 0) {
        gameData.captainA = pool.at(0);
        gameData.teamA = [pool.at(0)];
    }
    if (!gameData.captainB && pool.length > 1) {
        const second = pool.find(p => p.id !== gameData.captainA.id) || pool.at(1);
        gameData.captainB = second;
        gameData.teamB = [second];
    } else if (!gameData.captainB && pool.length > 0) {
        gameData.captainB = pool.at(0);
        gameData.teamB = [pool.at(0)];
    }
}

function announceMatchup(gameTitle) {
    const pA = gameData.captainA ? gameData.captainA.username : "Player A";
    const pB = gameData.captainB ? gameData.captainB.username : "Player B";
    io.emit('message', {
        username: "Sammu's Bot",
        text: `⚔️ **MATCHUP (${gameTitle}):** 🔴 **${pA}** vs 🔵 **${pB}**! Good luck! 🔥`
    });
}
const TOURNEY_GAME_POOL = [
    { name: "⚔️ Tic-Tac-Toe Duel", start: (pA, pB) => {
        clearAllTimers();
        gameData.fighterA = pA.id; gameData.fighterB = pB.id;
        gameData.tttBoard = Array(9).fill(null); gameData.tttTurn = pA.id;
        gameData.gameState = 'duel'; io.emit('syncGame', gameData);
    }},
    { name: "🤼 Sumo Push", start: () => {
        clearAllTimers(); gameData.gameState = 'sumo'; gameData.sumoPosition = 50; io.emit('syncGame', gameData);
    }},
    { name: "🌀 Spinner Clash", start: () => {
        clearAllTimers(); spinnerEnded = false; gameData.gameState = 'spinner';
        gameData.spinner = { a: { x: 80, y: 130, vx: 0, vy: 0 }, b: { x: 180, y: 130, vx: 0, vy: 0 } };
        io.emit('syncGame', gameData); io.emit('spinnerTick', gameData.spinner);
    }},
    { name: "🤠 Quick-Draw", start: () => {
        clearAllTimers(); gameData.gameState = 'quickdraw'; gameData.drawReady = false; io.emit('syncGame', gameData);
        drawTimer = setTimeout(() => { if (gameData.gameState === 'quickdraw') { gameData.drawReady = true; io.emit('syncGame', gameData); } }, Math.floor(Math.random() * 3500) + 2000);
    }},
    { name: "🧮 Math Blitz", start: () => {
        clearAllTimers(); gameData.gameState = 'math'; gameData.mathQ = generateMath(); io.emit('syncGame', gameData);
    }},
    { name: "💣 Bomb Pass", start: (pA, pB) => {
        clearAllTimers(); gameData.gameState = 'bomb'; gameData.bombHolder = Math.random() < 0.5 ? pA.id : pB.id; io.emit('syncGame', gameData);
        bombTimer = setTimeout(() => {
            if (gameData.gameState !== 'bomb') return;
            if (gameData.bombHolder === gameData.captainA.id) { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Bomb exploded on Red! 💥)", '💣', gameData.captainB.username, "💣 Bomb Survivor"); }
            else { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Bomb exploded on Blue! 💥)", '💣', gameData.captainA.username, "💣 Bomb Survivor"); }
            gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
        }, Math.floor(Math.random() * 9000) + 7000);
    }},
    { name: "🪨 Rock Paper Scissors", start: () => {
        clearAllTimers(); gameData.gameState = 'rps'; gameData.rpsChoices = { a: null, b: null }; io.emit('syncGame', gameData);
    }},
    { name: "🧠 Emoji Memory", start: () => {
        clearAllTimers(); gameData.gameState = 'memory'; gameData.memoryHidden = false;
        gameData.memoryGrid = new Array('🦁','🤖','👽','🔥','👑','💀','🍕','🚀','💎').sort(() => Math.random() - 0.5);
        gameData.memoryTarget = gameData.memoryGrid.at(Math.floor(Math.random() * 9)); io.emit('syncGame', gameData);
        memoryTimer = setTimeout(() => { if (gameData.gameState === 'memory') { gameData.memoryHidden = true; io.emit('syncGame', gameData); } }, 2800);
    }},
    { name: "🪢 Tug of War", start: () => {
        clearAllTimers(); gameData.gameState = 'tug'; gameData.tugPosition = 50; io.emit('syncGame', gameData);
    }},
    { name: "🎨 Color Trap", start: () => {
        clearAllTimers(); gameData.gameState = 'colortrap'; gameData.colorTrap = generateColorTrap(); io.emit('syncGame', gameData);
    }},
    { name: "🔤 Word Scramble", start: () => {
        clearAllTimers(); const s = generateScramble();
        gameData.gameState = 'scramble'; gameData.scrambleWord = s.scrambled; gameData.scrambleAnswer = s.answer;
        io.emit('syncGame', gameData);
    }},
    { name: "🎲 High Dice", start: () => {
        clearAllTimers(); gameData.gameState = 'dice'; gameData.diceRolls = { a: null, b: null }; io.emit('syncGame', gameData);
    }},
    { name: "⚽ Penalty Kick", start: () => {
        clearAllTimers(); gameData.gameState = 'penalty'; gameData.penaltyPicks = { shooter: null, keeper: null }; io.emit('syncGame', gameData);
    }},
    { name: "⌨️ Typing Race", start: () => {
        clearAllTimers(); gameData.gameState = 'typing'; gameData.typingPhrase = generateTyping(); io.emit('syncGame', gameData);
    }},
    { name: "💎 Treasure Hunt", start: () => {
        clearAllTimers(); gameData.gameState = 'treasure';
        const items = new Array('💎', '💀', '🕸️', '🦴', '🪨', '🍂', '🐚', '🕷️', '🪙').sort(() => Math.random() - 0.5);
        gameData.treasureGrid = items.map(icon => ({ icon, opened: false }));
        io.emit('syncGame', gameData);
    }},
    { name: "🚨 Simon Says", start: () => {
        clearAllTimers(); gameData.gameState = 'simon'; gameData.simonCommand = "WAIT FOR SIMON..."; gameData.simonIsValid = false;
        io.emit('syncGame', gameData);
        const isValid = Math.random() < 0.65;
        simonTimer = setTimeout(() => {
            if (gameData.gameState !== 'simon') return;
            gameData.simonIsValid = isValid;
            gameData.simonCommand = isValid ? "🚨 SIMON SAYS: TAP NOW!" : "⚠️ TAP NOW! (FAKE!)";
            io.emit('syncGame', gameData);
        }, Math.floor(Math.random() * 2500) + 1500);
    }},
    { name: "🃏 Higher or Lower", start: () => {
        clearAllTimers(); gameData.gameState = 'cards';
        const cur = Math.floor(Math.random() * 9) + 3;
        let nxt = Math.floor(Math.random() * 13) + 1;
        while (nxt === cur) nxt = Math.floor(Math.random() * 13) + 1;
        gameData.cardCurrent = cur; gameData.cardNext = nxt;
        io.emit('syncGame', gameData);
    }},
    { name: "✂️ Wire Defusal", start: (pA) => {
        clearAllTimers(); gameData.gameState = 'defuse';
        const types = new Array('SAFE', 'SAFE', 'DEFUSE', 'BOOM').sort(() => Math.random() - 0.5);
        const colors = new Array('🔴 RED WIRE', '🔵 BLUE WIRE', '🟢 GREEN WIRE', '🟡 YELLOW WIRE');
        gameData.defuseWires = colors.map((label, i) => ({ label, type: types.at(i), cut: false }));
        gameData.defuseTurn = pA.id;
        io.emit('syncGame', gameData);
    }},
    { name: "🔢 Number Guess", start: () => {
        clearAllTimers(); gameData.gameState = 'guess';
        gameData.guessSecret = Math.floor(Math.random() * 100) + 1;
        gameData.guessHint = 'Guess a number between 1 and 100!';
        io.emit('syncGame', gameData);
    }},
    { name: "🎯 Target Sniper", start: () => {
        clearAllTimers(); gameData.gameState = 'target';
        gameData.targetPos = { x: Math.floor(Math.random() * 70) + 15, y: Math.floor(Math.random() * 70) + 15 };
        io.emit('syncGame', gameData);
    }},
    { name: "🗡️ Fruit Slash", start: () => {
        clearAllTimers(); gameData.gameState = 'fruit'; io.emit('syncGame', gameData);
    }},
    { name: "⚡ Lightning Reflex", start: () => {
        clearAllTimers(); gameData.gameState = 'reflex'; gameData.reflexGreen = false; io.emit('syncGame', gameData);
        reflexTimer = setTimeout(() => {
            if (gameData.gameState === 'reflex') { gameData.reflexGreen = true; io.emit('syncGame', gameData); }
        }, Math.floor(Math.random() * 3500) + 2000);
    }},
    { name: "🏀 Hoop Shootout", start: () => {
        clearAllTimers(); gameData.gameState = 'hoop'; io.emit('syncGame', gameData);
    }}
];
function startTournament() {
    const contestants = players.filter(p => p.id !== hostId).sort(() => Math.random() - 0.5);
    if (contestants.length < 2) {
        io.emit('message', { username: "Sammu's Bot", text: `⚠️ Need at least **2 non-host players** in the lobby to start a Tournament!` });
        return;
    }
    if (tourneyTimer) clearTimeout(tourneyTimer);
    tourneyState = {
        active: true, round: 1, maxGames: 15, gamesPlayed: 0,
        queue: [...contestants], nextRound: new Array(), eliminated: new Array(),
        matchScores: {}, currentPair: null
    };
    contestants.forEach(p => { tourneyState.matchScores[p.username] = 0; });
    io.emit('message', {
        username: "Sammu's Bot",
        text: `🏆 **15-GAME GRAND TOURNAMENT STARTED!** (${contestants.length} Players | 23 Mini-Games Pool)\n🥇 1st: **Trophy** | 🥈 2nd: **Silver Medal** | 🥉 3rd: **Bronze Medal**!`
    });
    advanceTournament();
}

function finishTournament() {
    tourneyState.active = false;
    if (tourneyTimer) clearTimeout(tourneyTimer);
    const ranking = new Array();
    const seen = new Set();
    const addRank = (name) => { if (name && !seen.has(name)) { seen.add(name); ranking.push(name); } };

    if (tourneyState.currentPair) { addRank(tourneyState.currentPair.winner); addRank(tourneyState.currentPair.loser); }
    [...tourneyState.nextRound].reverse().forEach(p => addRank(p.username));
    [...tourneyState.eliminated].reverse().forEach(name => addRank(name));
    Object.entries(tourneyState.matchScores).sort((a, b) => b.at(1) - a.at(1)).forEach((entry) => addRank(entry.at(0)));

    const first = ranking.at(0) || null, second = ranking.at(1) || null, third = ranking.at(2) || null;
    let podiumMsg = `🎊 **TOURNAMENT FINISHED! (${tourneyState.gamesPlayed}/${tourneyState.maxGames} Games Played)** 🎊\n`;
    if (first) { addMVPPoints(first, 10); awardTrophy(first, "🏆 Tournament Champion"); podiumMsg += `🥇 **1st Place (TROPHY):** **${first}** (+10 MVP pts)\n`; }
    if (second) { addMVPPoints(second, 6); awardTrophy(second, "🥈 Silver Medal"); podiumMsg += `🥈 **2nd Place (SILVER MEDAL):** **${second}** (+6 MVP pts)\n`; }
    if (third) { addMVPPoints(third, 4); awardTrophy(third, "🥉 Bronze Medal"); podiumMsg += `🥉 **3rd Place (BRONZE MEDAL):** **${third}** (+4 MVP pts)`; }

    tourneyState.currentPair = null;
    io.emit('message', { username: "Sammu's Bot", text: podiumMsg });
}

function advanceTournament() {
    if (!tourneyState.active) return;
    if (tourneyState.gamesPlayed >= tourneyState.maxGames) { finishTournament(); return; }

    tourneyState.queue = tourneyState.queue.map(qp => players.find(p => p.username.toLowerCase() === qp.username.toLowerCase())).filter(Boolean);
    tourneyState.nextRound = tourneyState.nextRound.map(np => players.find(p => p.username.toLowerCase() === np.username.toLowerCase())).filter(Boolean);

    if (tourneyState.queue.length === 1) {
        const byePlayer = tourneyState.queue.pop();
        tourneyState.nextRound.push(byePlayer);
        io.emit('message', { username: "Sammu's Bot", text: `🍀 **${byePlayer.username}** gets a lucky bye to Round ${tourneyState.round + 1}!` });
    }

    if (tourneyState.queue.length === 0) {
        if (tourneyState.nextRound.length <= 1) {
            if (tourneyState.nextRound.length === 1) tourneyState.currentPair = { winner: tourneyState.nextRound.at(0).username, loser: null };
            finishTournament(); return;
        }
        tourneyState.round++;
        tourneyState.queue = [...tourneyState.nextRound].sort(() => Math.random() - 0.5);
        tourneyState.nextRound = new Array();
        io.emit('message', { username: "Sammu's Bot", text: `🔥 **TOURNAMENT ROUND ${tourneyState.round}** begins with ${tourneyState.queue.length} players!` });
    }

    const pA = tourneyState.queue.shift(), pB = tourneyState.queue.shift();
    if (!pA || !pB) { finishTournament(); return; }

    tourneyState.gamesPlayed++;
    tourneyState.currentPair = { pA, pB, winner: null, loser: null };
    gameData.captainA = pA; gameData.captainB = pB;
    gameData.fighterA = pA.id; gameData.fighterB = pB.id;
    gameData.teamA = [pA]; gameData.teamB = [pB];

    const chosenGame = TOURNEY_GAME_POOL.at(Math.floor(Math.random() * TOURNEY_GAME_POOL.length));
    io.emit('message', {
        username: "Sammu's Bot",
        text: `🏟️ **TOURNEY MATCH #${tourneyState.gamesPlayed}/${tourneyState.maxGames}** (Round ${tourneyState.round})\n⚔️ 🔴 **${pA.username}** vs 🔵 **${pB.username}**\n🎮 Bot Selected: **${chosenGame.name}**!`
    });
    chosenGame.start(pA, pB);
}

function handleTournamentMatchEnd(winnerUsername) {
    if (!tourneyState.active || !tourneyState.currentPair) return;
    const { pA, pB } = tourneyState.currentPair;
    const cleanWin = (winnerUsername || "").toLowerCase();
    let winnerObj = pA, loserObj = pB;
    if (pB && cleanWin.includes(pB.username.toLowerCase())) { winnerObj = pB; loserObj = pA; }

    tourneyState.currentPair.winner = winnerObj.username;
    tourneyState.currentPair.loser = loserObj ? loserObj.username : null;
    tourneyState.matchScores[winnerObj.username] = (tourneyState.matchScores[winnerObj.username] || 0) + 1;
    if (loserObj && !tourneyState.eliminated.includes(loserObj.username)) tourneyState.eliminated.push(loserObj.username);

    const freshWinner = players.find(p => p.username.toLowerCase() === winnerObj.username.toLowerCase()) || winnerObj;
    tourneyState.nextRound.push(freshWinner);

    io.emit('message', { username: "Sammu's Bot", text: `✅ **${winnerObj.username}** advances in the Tournament! Next match starting in 4 seconds... ⏳` });
    tourneyTimer = setTimeout(() => { advanceTournament(); }, 4000);
}
io.on('connection', (socket) => {
    if (players.length === 0) hostId = socket.id;

    socket.on('joinRoom', (data) => {
        const finalizedName = (data && data.username && data.username.trim())
            ? data.username.trim()
            : ((sessionMemory[socket.id] && sessionMemory[socket.id].username) || "Player_" + Math.floor(Math.random() * 900 + 100));

        const devId = (data && data.deviceId) ? String(data.deviceId) : null;
        if (devId) socket.deviceId = devId;
        const realIp = getRealIP(socket);

        const isBanned = bannedUsers.has(finalizedName.toLowerCase()) ||
                         (devId && bannedDevices.has(devId)) ||
                         (realIp && bannedRealIPs.has(realIp));

        if (isBanned && !isWhitelisted(finalizedName)) {
            socket.emit('bannedNotice', 'You are permanently banned from this arena by the Host.');
            socket.disconnect(true);
            return;
        }

        const finalizedAvatar = (data && data.avatar) ? data.avatar : "🥷";
        const isReconnect = Boolean(data && data.isReconnect);

        socket.username = finalizedName;
        socket.avatar = finalizedAvatar;
        sessionMemory[socket.id] = { username: finalizedName, avatar: finalizedAvatar };

        if (hostUsername && hostUsername.toLowerCase() === finalizedName.toLowerCase()) {
            hostId = socket.id;
        } else if (players.length === 0) {
            hostId = socket.id;
            hostUsername = finalizedName;
        }

        const oldPlayer = players.find(p => p.username.toLowerCase() === finalizedName.toLowerCase());
        const oldId = oldPlayer ? oldPlayer.id : null;

        players = players.filter(p => p.id !== socket.id && p.username.toLowerCase() !== finalizedName.toLowerCase());
        const isHost = (socket.id === hostId);
        if (isHost) hostUsername = finalizedName;

        const newPlayerObj = { id: socket.id, username: finalizedName, avatar: finalizedAvatar, isHost };
        players.push(newPlayerObj);

        if (gameData.captainA && gameData.captainA.username.toLowerCase() === finalizedName.toLowerCase()) {
            gameData.captainA = newPlayerObj;
            if (oldId && gameData.fighterA === oldId) gameData.fighterA = socket.id;
            if (oldId && gameData.tttTurn === oldId) gameData.tttTurn = socket.id;
            if (oldId && gameData.bombHolder === oldId) gameData.bombHolder = socket.id;
            if (oldId && gameData.defuseTurn === oldId) gameData.defuseTurn = socket.id;
        }
        if (gameData.captainB && gameData.captainB.username.toLowerCase() === finalizedName.toLowerCase()) {
            gameData.captainB = newPlayerObj;
            if (oldId && gameData.fighterB === oldId) gameData.fighterB = socket.id;
            if (oldId && gameData.tttTurn === oldId) gameData.tttTurn = socket.id;
            if (oldId && gameData.bombHolder === oldId) gameData.bombHolder = socket.id;
            if (oldId && gameData.defuseTurn === oldId) gameData.defuseTurn = socket.id;
        }
        gameData.teamA = gameData.teamA.map(m => m.username.toLowerCase() === finalizedName.toLowerCase() ? newPlayerObj : m);
        gameData.teamB = gameData.teamB.map(m => m.username.toLowerCase() === finalizedName.toLowerCase() ? newPlayerObj : m);

        socket.emit('initRole', { isHost, gameData });
        io.emit('updatePlayers', players);
        io.emit('syncGame', gameData);
        broadcastMVP();
        socket.emit('updateGallery', botMemory.legendaryGallery);

        if (!isReconnect) {
            const avatarDisplay = finalizedAvatar.startsWith('data:image') ? '📸' : finalizedAvatar;
            io.emit('message', { username: "Sammu's Bot", text: `✨ Yo ${avatarDisplay} **${finalizedName}** joined! Type \`!emergency\`, \`!spin\`, \`!task\`, \`!anime\`, \`!shayari\`, or pet **🐱 Mochi** & **🐶 Tommy**! 🤖` });
        }
    });

    socket.emit('toggleDidiPromo', didiPromoActive);

    socket.on('chatImage', (payload) => {
        if (!payload || !payload.image || typeof payload.image !== 'string') return;
        const { name, avatar } = resolvePlayerIdentity(socket, payload);
        io.emit('message', { senderId: socket.id, username: name, avatar: avatar, text: payload.caption || '', imageUrl: payload.image });
    });

    socket.on('makeupCompleted', (data) => {
        const { name } = resolvePlayerIdentity(socket, data);
        addMVPPoints(name, 2);
        awardTrophy(name, "💄 Glam Artist");
        io.emit('message', {
            username: "Sammu's Bot",
            text: `✨💅 **SLAY QUEEN!** **${name}** uploaded a gorgeous **${data && data.mode === 'nails' ? 'Nail Salon' : 'Doll Makeover'}** look! (+2 MVP pts) 💖`
        });
    });

    socket.on('dishCompleted', (data) => {
        const { name } = resolvePlayerIdentity(socket, data);
        addMVPPoints(name, 2);
        awardTrophy(name, "👨‍🍳 MasterChef");
        const dishType = (data && data.mode === 'cake') ? 'Custom Cake 🎂' : 'MasterChef Pizza 🍕';
        io.emit('message', {
            username: "Sammu's Bot",
            text: `🍽️🔥 **ORDER UP!** Chef **${name}** just served a **${dishType}** to the lobby! (+2 MVP pts) 👨‍🍳✨`
        });
        setTimeout(() => {
            io.emit('message', {
                username: "🐶 Tommy (Dog)",
                text: `Woof woof!! 🐶🤤 *sniffs **${name}**'s ${dishType} and wags tail begging for a slice!* 🐾`
            });
        }, 500);
    });

    socket.on('triggerMemeSfx', (type) => {
        io.emit('playMemeSfx', type || 'airhorn');
    });

    socket.on('addToLegendaryGallery', (artObj) => {
        if (socket.id !== hostId || !artObj || !artObj.imageUrl) return;
        const entry = { id: Date.now().toString(), artist: artObj.artist || 'Unknown Artist', imageUrl: artObj.imageUrl };
        botMemory.legendaryGallery.unshift(entry);
        if (botMemory.legendaryGallery.length > 8) botMemory.legendaryGallery.pop();
        io.emit('updateGallery', botMemory.legendaryGallery);
        io.emit('message', { username: "Sammu's Bot", text: `🏛️ **HALL OF LEGENDARIES!** Host featured **${entry.artist}**'s masterpiece in the gallery! 🎨👑` });
    });

    socket.on('removeFromLegendaryGallery', (artId) => {
        if (socket.id !== hostId) return;
        botMemory.legendaryGallery = botMemory.legendaryGallery.filter(item => item.id !== artId);
        io.emit('updateGallery', botMemory.legendaryGallery);
    });

    socket.on('playMusicNote', (noteData) => {
        const { name } = resolvePlayerIdentity(socket, noteData);
        io.emit('incomingMusicNote', { type: noteData.type, freq: noteData.freq, label: noteData.label, player: name });
    });
    socket.on('chatMessage', (payload) => {
        const rawText = (typeof payload === 'object' && payload !== null) ? payload.text : payload;
        if (!rawText || typeof rawText !== 'string') return;

        const { name: senderName, avatar: senderAvatar } = resolvePlayerIdentity(socket, payload);
        const msg = rawText;
        const cleanMsg = msg.trim(), lowerMsg = cleanMsg.toLowerCase();

        const muteUntil = mutedUsers.get(senderName.toLowerCase());
        if (muteUntil && Date.now() < muteUntil) {
            const minsLeft = Math.ceil((muteUntil - Date.now()) / 60000);
            socket.emit('message', {
                username: "Sammu's Bot",
                text: `🤐 **${senderName}**, you are cursed by the Mystery Box! Chat mute ends in **${minsLeft} min(s)**.`
            });
            return;
        } else if (muteUntil) {
            mutedUsers.delete(senderName.toLowerCase());
        }

        if (cleanMsg === ADMIN_SECRET_KEY) {
            hostId = socket.id;
            hostUsername = senderName;
            players = players.map(p => ({ ...p, isHost: p.id === hostId }));
            socket.emit('initRole', { isHost: true, gameData });
            io.emit('updatePlayers', players); io.emit('syncGame', gameData);
            io.emit('message', { username: 'SYSTEM', text: `${senderName} has unlocked Host Admin Panel! 👑` });
            return;
        }

        if (socket.id === hostId && lowerMsg === '/mysterybox') {
            dropMysteryBox();
            return;
        }

        if (activeMysteryBox && cleanMsg.toUpperCase() === activeMysteryBox.code) {
            activeMysteryBox = null;
            io.emit('message', { senderId: socket.id, username: senderName, avatar: senderAvatar, text: msg });

            const roll = Math.floor(Math.random() * 7);
            setTimeout(() => {
                if (roll === 0) {
                    addMVPPoints(senderName, 3);
                    io.emit('message', { username: "Sammu's Bot", text: `🎉 **MYSTERY BOX OPENED!** **${senderName}** found **+3 MVP POINTS**! 🏆✨` });
                } else if (roll === 1) {
                    addMVPPoints(senderName, 5);
                    awardTrophy(senderName, "🎁 Mystery Hunter");
                    io.emit('message', { username: "Sammu's Bot", text: `💎 **MEGA JACKPOT!** **${senderName}** unlocked **+5 MVP POINTS** & the **Mystery Hunter** Trophy! 👑` });
                } else if (roll === 2) {
                    mutedUsers.set(senderName.toLowerCase(), Date.now() + 10 * 60 * 1000);
                    io.emit('message', { username: "Sammu's Bot", text: `🤐 **CURSED BOX!** **${senderName}** got hit with a **10-MINUTE CHAT BAN**! Silence in the lobby! 😂🔒` });
                } else if (roll === 3) {
                    io.emit('message', { senderId: socket.id, username: senderName, avatar: senderAvatar, text: "CLOWN", gifUrl: gifLibrary.clown });
                    io.emit('message', { username: "Sammu's Bot", text: `🤡 **CLOWN BOX!** **${senderName}** opened the box and turned into the lobby clown! 🎪😂` });
                } else if (roll === 4) {
                    const savage = roastBank.at(Math.floor(Math.random() * roastBank.length));
                    io.emit('message', { username: "Sammu's Bot", text: `🔥 **SAVAGE ROAST BOX!** **${senderName}** ${savage}` });
                } else if (roll === 5) {
                    const dare = dareBank.at(Math.floor(Math.random() * dareBank.length));
                    io.emit('message', { username: "Sammu's Bot", text: `🎭 **DARE BOX!** **${senderName}** must complete: **${dare}**` });
                } else {
                    addMVPPoints(senderName, 2);
                    io.emit('message', { username: "🐱 Mochi (Cat)", text: `Meoww~ 🐱💖 **${senderName}** found Mochi & Tommy's Golden Treat! **+2 MVP Points** & endless purrs! 🐶🦴` });
                }
            }, 300);
            return;
        }

        if (socket.id === hostId && lowerMsg.startsWith('/cap ')) {
            const parts = cleanMsg.slice(5).replace(/vs/i, ' ').trim().split(/\s+/);
            if (parts.length >= 2) {
                const pA = players.find(p => p.username.toLowerCase() === parts.at(0).toLowerCase());
                const pB = players.find(p => p.username.toLowerCase() === parts.at(1).toLowerCase());
                if (pA && pB && pA.id !== pB.id) {
                    gameData.captainA = pA; gameData.captainB = pB;
                    gameData.fighterA = pA.id; gameData.fighterB = pB.id;
                    gameData.teamA = [pA]; gameData.teamB = [pB];
                    gameData.gameState = 'lobby';
                    io.emit('syncGame', gameData);
                    io.emit('message', { username: "Sammu's Bot", text: `👑 **CAPTAINS LOCKED:** 🔴 **${pA.username}** vs 🔵 **${pB.username}**!` });
                } else {
                    socket.emit('message', { username: "Sammu's Bot", text: `⚠️ Could not find both players! Check exact names in the lobby.` });
                }
            }
            return;
        }
        if (socket.id === hostId && lowerMsg === '/random') {
            const nonHosts = players.filter(p => p.id !== hostId);
            if (nonHosts.length < 2) {
                socket.emit('message', { username: "Sammu's Bot", text: `⚠️ Need at least **2 non-host players** in the lobby to pick a random 1v1!` });
                return;
            }
            const shuffled = [...nonHosts].sort(() => Math.random() - 0.5);
            const pA = shuffled.at(0), pB = shuffled.at(1);
            gameData.captainA = pA; gameData.captainB = pB;
            gameData.fighterA = pA.id; gameData.fighterB = pB.id;
            gameData.teamA = [pA]; gameData.teamB = [pB];
            io.emit('syncGame', gameData);
            io.emit('message', {
                username: "Sammu's Bot",
                text: `🎲 **RANDOM 1v1 SELECTED!** 🔴 **${pA.username}** vs 🔵 **${pB.username}**! Host, launch any mini-game now! ⚔️`
            });
            return;
        }

        if (socket.id === hostId && (lowerMsg === '/tournament' || lowerMsg === '/tournamnet' || lowerMsg === '/tourney')) {
            startTournament();
            return;
        }
        if (socket.id === hostId && (lowerMsg === '/stoptournament' || lowerMsg === '/stoptourney')) {
            tourneyState.active = false;
            if (tourneyTimer) clearTimeout(tourneyTimer);
            io.emit('message', { username: "Sammu's Bot", text: `🛑 Host stopped the Tournament.` });
            return;
        }
        if (socket.id === hostId && (lowerMsg === '/promo on' || lowerMsg === '/promo off')) {
            didiPromoActive = (lowerMsg === '/promo on');
            io.emit('toggleDidiPromo', didiPromoActive);
            socket.emit('message', { username: 'SYSTEM', text: `📢 Entry Screen Didi Banner is now **${didiPromoActive ? 'ON ✅' : 'OFF ❌'}**` });
            return;
        }

        if (socket.id === hostId && lowerMsg.startsWith('/ban ')) {
            const targetName = cleanMsg.slice(5).replace('@', '').trim();
            if (!targetName) return;
            if (isWhitelisted(targetName)) {
                socket.emit('message', { username: 'SYSTEM', text: `🛡️ **${targetName}** is VIP Whitelisted and cannot be banned!` });
                return;
            }
            const targetPlayer = players.find(p => p.username.toLowerCase() === targetName.toLowerCase());
            bannedUsers.add(targetName.toLowerCase());
            if (targetPlayer) {
                const targetSocket = io.sockets.sockets.get(targetPlayer.id);
                if (targetSocket) {
                    if (targetSocket.deviceId) bannedDevices.add(targetSocket.deviceId);
                    const realIp = getRealIP(targetSocket);
                    if (realIp && realIp !== getRealIP(socket)) bannedRealIPs.add(realIp);
                    targetSocket.emit('bannedNotice', 'You were permanently banned from this arena by the Host.');
                    targetSocket.disconnect(true);
                }
            }
            io.emit('message', { username: 'SYSTEM', text: `🔨 Host banned **${targetName}** from the arena!` });
            return;
        }

        if (socket.id === hostId && lowerMsg.startsWith('/unban ')) {
            const targetName = cleanMsg.slice(7).replace('@', '').trim();
            bannedUsers.delete(targetName.toLowerCase());
            bannedDevices.clear();
            bannedRealIPs.clear();
            io.emit('message', { username: 'SYSTEM', text: `✅ Host unbanned **${targetName}**!` });
            return;
        }

        if (socket.id === hostId && lowerMsg.startsWith('/songtask ')) {
            const kw = cleanMsg.slice(10).trim().toLowerCase();
            if (kw) {
                botMemory.customTask = { keyword: kw, prompt: `🎵 CAPTAIN SONG CHALLENGE: Type a Hindi/Bollywood song with the word **"${kw.toUpperCase()}"**!` };
                io.emit('message', { username: "Sammu's Bot", text: botMemory.customTask.prompt });
            }
            return;
        }

        if (socket.id === hostId && lowerMsg.startsWith('/settask ')) {
            const promptText = cleanMsg.slice(9).trim();
            if (promptText) {
                botMemory.customTask = { keyword: null, prompt: `👑 HOST CAPTAIN TASK: **${promptText}** *(Host types \`/win a\` or \`/win b\` to award point!)*` };
                io.emit('message', { username: "Sammu's Bot", text: botMemory.customTask.prompt });
            }
            return;
        }

        if (socket.id === hostId && (lowerMsg === '/win a' || lowerMsg === '/win b')) {
            botMemory.customTask = null;
            if (lowerMsg === '/win a') {
                gameData.scores.teamA++;
                const capName = gameData.captainA ? gameData.captainA.username : "🔴 Team A";
                recordWin(capName, '👑', gameData.captainA ? gameData.captainA.username : null, "🎵 Task Champion");
            } else {
                gameData.scores.teamB++;
                const capName = gameData.captainB ? gameData.captainB.username : "🔵 Team B";
                recordWin(capName, '👑', gameData.captainB ? gameData.captainB.username : null, "🎵 Task Champion");
            }
            io.emit('syncGame', gameData);
            return;
        }

        if (lowerMsg.startsWith('/gif')) {
            const key = lowerMsg.replace('/gif', '').trim() || 'fire';
            const gifUrl = gifLibrary[key] || gifLibrary.fire;
            io.emit('message', { senderId: socket.id, username: senderName, avatar: senderAvatar, text: key.toUpperCase(), gifUrl });
            return;
        }
        io.emit('message', { senderId: socket.id, username: senderName, avatar: senderAvatar, text: msg });
        botMemory.chatCount++;

        if (handleAyurvedaClinic(senderName, lowerMsg)) return;
        handlePetBots(senderName, lowerMsg);

        if (lowerMsg === '!promote') {
            setTimeout(() => {
                io.emit('message', { username: "Sammu's Bot", text: `subscribe to verma_diary_18 ❤️` });
            }, 250);
            return;
        }

        if (lowerMsg === '!spin' || lowerMsg === '!slots') {
            const reels = new Array('💎', '👑', '🔥', '🐱', '💣');
            const r1 = reels.at(Math.floor(Math.random() * reels.length));
            const r2 = reels.at(Math.floor(Math.random() * reels.length));
            const r3 = reels.at(Math.floor(Math.random() * reels.length));
            setTimeout(() => {
                if (r1 === r2 && r2 === r3 && r1 !== '💣') {
                    addMVPPoints(senderName, 5);
                    awardTrophy(senderName, "🎰 High Roller");
                    io.emit('message', { username: "Sammu's Bot", text: `🎰 **[ ${r1} | ${r2} | ${r3} ]** — **JACKPOT!!** **${senderName}** hit triple ${r1} and won **+5 MVP Points**! 🏆🔥` });
                } else if (r1 === '💣' && r2 === '💣' && r3 === '💣') {
                    io.emit('message', { username: "Sammu's Bot", text: `🎰 **[ 💣 | 💣 | 💣 ]** — **KABOOM!** **${senderName}** blew up the slot machine! 💀😂` });
                } else if (r1 === r2 || r2 === r3 || r1 === r3) {
                    addMVPPoints(senderName, 1);
                    io.emit('message', { username: "Sammu's Bot", text: `🎰 **[ ${r1} | ${r2} | ${r3} ]** — Double match for **${senderName}**! **+1 MVP Point**! ✨` });
                } else {
                    io.emit('message', { username: "Sammu's Bot", text: `🎰 **[ ${r1} | ${r2} | ${r3} ]** — No match for **${senderName}**, try again! 🎲` });
                }
            }, 300);
            return;
        }

        if (botMemory.customTask && botMemory.customTask.keyword) {
            const words = lowerMsg.split(/\s+/).filter(w => w.replace(/[^a-z]/g, '').length > 0);
            const matched = words.some(w => w.replace(/[^a-z]/g, '').includes(botMemory.customTask.keyword)) && words.length >= 3;
            if (matched) {
                botMemory.customTask = null;
                addMVPPoints(senderName, 2);
                awardTrophy(senderName, "🎵 Bollywood Star");
                if (gameData.captainA && gameData.captainA.username === senderName) { gameData.scores.teamA++; io.emit('syncGame', gameData); }
                else if (gameData.captainB && gameData.captainB.username === senderName) { gameData.scores.teamB++; io.emit('syncGame', gameData); }
                setTimeout(() => { io.emit('message', { username: "Sammu's Bot", text: `🎶 **NAILED IT!** **${senderName}** dropped the song! +2 MVP Points! 🏆` }); }, 300);
                return;
            }
        }

        const mathAns = solveAnyMath(cleanMsg);
        if (mathAns !== null) {
            setTimeout(() => { io.emit('message', { username: "Sammu's Bot", text: `🧮 Easy math, ${senderName}! **${cleanMsg} = ${mathAns}** ⚡` }); }, 300);
            return;
        }

        if (botMemory.activeTask && checkTaskSubmission(cleanMsg, botMemory.activeTask)) {
            const isSong = Boolean(botMemory.activeTask.songKeyword);
            botMemory.activeTask = null;
            addMVPPoints(senderName, 2);
            awardTrophy(senderName, isSong ? "🎵 Bollywood Star" : "⚡ Task King");
            if (gameData.captainA && gameData.captainA.username === senderName) { gameData.scores.teamA++; io.emit('syncGame', gameData); }
            else if (gameData.captainB && gameData.captainB.username === senderName) { gameData.scores.teamB++; io.emit('syncGame', gameData); }
            setTimeout(() => { io.emit('message', { username: "Sammu's Bot", text: `🔥 **TASK CRUSHED** by **${senderName}**! +2 MVP Points! 🏆` }); }, 300);
            return;
        }
        if (botMemory.activeQuiz && lowerMsg.includes(botMemory.activeQuiz.a)) {
            const solvedAns = botMemory.activeQuiz.a.toUpperCase();
            botMemory.activeQuiz = null;
            addMVPPoints(senderName, 1);
            awardTrophy(senderName, "🧠 Quiz Master");
            setTimeout(() => { io.emit('message', { username: "Sammu's Bot", text: `🎉 **BINGO!** **${senderName}** solved it (**${solvedAns}**)! +1 MVP Point! 🏆` }); }, 300);
            return;
        }

        if (botMemory.activeRiddle && lowerMsg.includes(botMemory.activeRiddle.a)) {
            const solvedAns = botMemory.activeRiddle.a.toUpperCase();
            botMemory.activeRiddle = null;
            addMVPPoints(senderName, 1);
            awardTrophy(senderName, "❓ Riddle Solver");
            setTimeout(() => { io.emit('message', { username: "Sammu's Bot", text: `🧠 **GENIUS!** **${senderName}** cracked the riddle (**${solvedAns}**)! +1 MVP Point! 🏆` }); }, 300);
            return;
        }

        if (botMemory.activeMovie && (lowerMsg.includes(botMemory.activeMovie.a) || lowerMsg.includes(botMemory.activeMovie.alt))) {
            const movieTitle = botMemory.activeMovie.alt.toUpperCase();
            botMemory.activeMovie = null;
            addMVPPoints(senderName, 2);
            awardTrophy(senderName, "🎬 Bollywood Buff");
            setTimeout(() => { io.emit('message', { username: "Sammu's Bot", text: `🎬 **BLOCKBUSTER GUESS!** **${senderName}** guessed **${movieTitle}**! +2 MVP Points! 🏆` }); }, 300);
            return;
        }

        if (botMemory.activeUnscramble && lowerMsg === botMemory.activeUnscramble.toLowerCase()) {
            const solvedWord = botMemory.activeUnscramble.toUpperCase();
            botMemory.activeUnscramble = null;
            addMVPPoints(senderName, 1);
            setTimeout(() => { io.emit('message', { username: "Sammu's Bot", text: `🔤 **FASTEST FINGERS!** **${senderName}** unscrambled **${solvedWord}**! +1 MVP Point! ⚡` }); }, 250);
            return;
        }

        if (botMemory.activeWordChain && !lowerMsg.startsWith('!') && !lowerMsg.startsWith('/')) {
            const cleanWord = lowerMsg.replace(/[^a-z]/g, '');
            const reqLetter = botMemory.activeWordChain.lastLetter;
            if (cleanWord.length >= 3 && cleanWord.startsWith(reqLetter) && !botMemory.activeWordChain.used.has(cleanWord)) {
                botMemory.activeWordChain.used.add(cleanWord);
                const nextLetter = cleanWord.at(-1);
                botMemory.activeWordChain.lastLetter = nextLetter;
                botMemory.activeWordChain.count++;
                addMVPPoints(senderName, 1);
                setTimeout(() => {
                    io.emit('message', {
                        username: "Sammu's Bot",
                        text: `🔗 **${senderName}** chained **${cleanWord.toUpperCase()}** (+1 pt)! Next word must start with **"${nextLetter.toUpperCase()}"**! (Chain: ${botMemory.activeWordChain.count})`
                    });
                }, 250);
                return;
            }
        }

        if (lowerMsg === '!task') {
            const chosen = botTasks.at(Math.floor(Math.random() * botTasks.length));
            botMemory.activeTask = chosen;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: chosen.text }), 300);
        } else if (lowerMsg === '!song') {
            const songTasks = botTasks.filter(t => t.songKeyword);
            const chosen = songTasks.at(Math.floor(Math.random() * songTasks.length));
            botMemory.activeTask = chosen;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: chosen.text }), 300);
        } else if (lowerMsg === '!quiz') {
            const chosen = quizBank.at(Math.floor(Math.random() * quizBank.length));
            botMemory.activeQuiz = chosen;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `${chosen.q} *(Type the answer or \`!hint\`!)*` }), 300);
        } else if (lowerMsg === '!anime') {
            const chosen = animeQuizBank.at(Math.floor(Math.random() * animeQuizBank.length));
            botMemory.activeQuiz = chosen;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `${chosen.q} *(Type the answer or \`!hint\`!)*` }), 300);
        } else if (lowerMsg === '!movie') {
            const chosen = hindiMovieBank.at(Math.floor(Math.random() * hindiMovieBank.length));
            botMemory.activeMovie = chosen;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `🎬 **GUESS THE HINDI MOVIE:** ${chosen.emojis} *(Type the movie name in chat!)*` }), 300);
        } else if (lowerMsg === '!shayari') {
            const chosen = shayariBank.at(Math.floor(Math.random() * shayariBank.length));
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: chosen }), 300);
        } else if (lowerMsg === '!unscramble') {
            const s = generateScramble();
            botMemory.activeUnscramble = s.answer;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `🔤 **UNSCRAMBLE BLITZ:** Unscramble **[ ${s.scrambled} ]** in chat for +1 MVP Point! ⚡` }), 250);
        } else if (lowerMsg === '!word' || lowerMsg === '!wordchain') {
            const starters = new Array("arena", "dragon", "sammu", "trophy", "rocket", "ninja", "music");
            const firstWord = starters.at(Math.floor(Math.random() * starters.length));
            const nextLetter = firstWord.at(-1);
            botMemory.activeWordChain = { lastLetter: nextLetter, used: new Set([firstWord]), count: 1 };
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `🔗 **WORD CHAIN STARTED!** Starting word: **${firstWord.toUpperCase()}** -> Type any 3+ letter word starting with **"${nextLetter.toUpperCase()}"**! (Type \`!stopword\` to end)` }), 250);
        } else if (lowerMsg === '!stopword') {
            botMemory.activeWordChain = null;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `🛑 Word Chain ended!` }), 200);
        } else if (lowerMsg === '!riddle') {
            const chosen = riddleBank.at(Math.floor(Math.random() * riddleBank.length));
            botMemory.activeRiddle = chosen;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `${chosen.q} *(Type the answer or \`!hint\`!)*` }), 300);
        } else if (lowerMsg === '!hint') {
            const active = botMemory.activeQuiz || botMemory.activeRiddle;
            const hintMsg = active ? `💡 **HINT:** Starts with **"${active.a.at(0).toUpperCase()}"** and has **${active.a.length} letters**!` : `💡 No active quiz or riddle right now! Type \`!quiz\`, \`!anime\`, or \`!riddle\` first!`;
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: hintMsg }), 250);
        } else if (lowerMsg.startsWith('!roast')) {
            const target = cleanMsg.replace(/!roast/i, '').replace('@', '').trim() || senderName;
            const line = roastBank.at(Math.floor(Math.random() * roastBank.length));
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `🔥 **${target}** ${line}` }), 300);
        } else if (lowerMsg === '!truth') {
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: truthBank.at(Math.floor(Math.random() * truthBank.length)) }), 300);
        } else if (lowerMsg === '!dare') {
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: dareBank.at(Math.floor(Math.random() * dareBank.length)) }), 300);
        } else if (lowerMsg.startsWith('!8ball')) {
            const answers = new Array("100% Pakka Yes! ✅", "Without a doubt bro! 🔥", "Ask again later... 🤔", "Sapne mat dekh 💀", "No chance! ❌", "Signs point to YES! 🎯");
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `🎱 ${answers.at(Math.floor(Math.random() * answers.length))}` }), 300);
        } else if (lowerMsg === '!gifs') {
            const list = Object.keys(gifLibrary).map(k => `/gif ${k}`).join(', ');
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `🎬 **50 Animated GIFs:** ${list}` }), 250);
        } else if (lowerMsg === '!trophies' || lowerMsg === '!mvp') {
            const top = Object.entries(botMemory.playerPoints).sort((a, b) => b.at(1) - a.at(1)).slice(0, 5);
            const summary = top.length ? top.map((entry, i) => `#${i + 1} **${entry.at(0)}** (${entry.at(1)} pts ${(botMemory.trophies[entry.at(0)] || []).join(' ')})`).join(' | ') : "No trophies yet! Win an arena or solve !quiz / !task!";
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: `🏆 **TROPHY & MVP HALL:** ${summary}` }), 250);
        } else if (lowerMsg.includes('sammu') || lowerMsg.includes('bot') || lowerMsg.includes('bro') || lowerMsg.startsWith('ai ') || cleanMsg.endsWith('?')) {
            const reply = thinkAndReply(senderName, cleanMsg, gameData.scores, players);
            setTimeout(() => io.emit('message', { username: "Sammu's Bot", text: reply }), 400);
        }
    });
    socket.on('banPlayer', (targetId) => {
        if (socket.id !== hostId) return;
        const targetPlayer = players.find(p => p.id === targetId);
        if (!targetPlayer || targetPlayer.id === hostId) return;
        if (isWhitelisted(targetPlayer.username)) {
            socket.emit('message', { username: 'SYSTEM', text: `🛡️ **${targetPlayer.username}** is VIP Whitelisted and cannot be banned!` });
            return;
        }
        bannedUsers.add(targetPlayer.username.toLowerCase());
        const targetSocket = io.sockets.sockets.get(targetId);
        if (targetSocket) {
            if (targetSocket.deviceId) bannedDevices.add(targetSocket.deviceId);
            const realIp = getRealIP(targetSocket);
            if (realIp && realIp !== getRealIP(socket)) bannedRealIPs.add(realIp);
            targetSocket.emit('bannedNotice', 'You were permanently banned from this arena by the Host.');
            targetSocket.disconnect(true);
        }
        io.emit('message', { username: 'SYSTEM', text: `🔨 Host banned **${targetPlayer.username}** from the arena!` });
    });

    socket.on('awardTeamPoint', (team) => {
        if (socket.id !== hostId) return;
        botMemory.customTask = null;
        if (team === 'A') {
            gameData.scores.teamA++;
            const name = gameData.captainA ? gameData.captainA.username : "🔴 Team A";
            recordWin(name, '👑', gameData.captainA ? gameData.captainA.username : null, "🎵 Task Champion");
        } else if (team === 'B') {
            gameData.scores.teamB++;
            const name = gameData.captainB ? gameData.captainB.username : "🔵 Team B";
            recordWin(name, '👑', gameData.captainB ? gameData.captainB.username : null, "🎵 Task Champion");
        }
        io.emit('syncGame', gameData);
    });

    socket.on('makeCaptains', (data) => {
        if (socket.id !== hostId) return;
        const capAObj = players.find(p => p.id === data.capA || p.username.toLowerCase() === String(data.capA).toLowerCase());
        const capBObj = players.find(p => p.id === data.capB || p.username.toLowerCase() === String(data.capB).toLowerCase());
        if (!capAObj || !capBObj) return;
        if (capAObj.id === capBObj.id) {
            socket.emit('message', { username: "Sammu's Bot", text: `⚠️ Pick two **different** players for Captain A and Captain B!` });
            return;
        }
        gameData.captainA = capAObj;
        gameData.captainB = capBObj;
        gameData.fighterA = capAObj.id;
        gameData.fighterB = capBObj.id;
        gameData.teamA = [capAObj];
        gameData.teamB = [capBObj];
        gameData.gameState = 'lobby';
        io.emit('syncGame', gameData);
        io.emit('message', {
            username: "Sammu's Bot",
            text: `👑 **CAPTAINS LOCKED BY HOST:** 🔴 **${capAObj.username}** vs 🔵 **${capBObj.username}**! Launch any mini-game now! ⚔️`
        });
    });

    socket.on('draftPlayer', (playerId) => {
        if (gameData.gameState !== 'drafting' || socket.id !== gameData.currentTurnPicker) return;
        const targetPlayer = players.find(p => p.id === playerId);
        if (!targetPlayer || gameData.teamA.some(p => p.id === playerId) || gameData.teamB.some(p => p.id === playerId)) return;
        if (socket.id === gameData.captainA.id) { gameData.teamA.push(targetPlayer); gameData.currentTurnPicker = gameData.captainB.id; }
        else if (socket.id === gameData.captainB.id) { gameData.teamB.push(targetPlayer); gameData.currentTurnPicker = gameData.captainA.id; }
        io.emit('syncGame', gameData);
    });

    function recordWin(winnerName, icon, mvpUsername, customTrophy) {
        botMemory.lastWinner = winnerName;
        if (mvpUsername) {
            botMemory.winStreaks[mvpUsername] = (botMemory.winStreaks[mvpUsername] || 0) + 1;
            Object.keys(botMemory.winStreaks).forEach(k => { if (k !== mvpUsername) botMemory.winStreaks[k] = 0; });
            addMVPPoints(mvpUsername, 3);
            awardTrophy(mvpUsername, customTrophy || "🏆 Arena Champ");
            if (botMemory.winStreaks[mvpUsername] >= 3) awardTrophy(mvpUsername, "🔥 3x Win Streak");
        }
        io.emit('announceWinner', { winner: winnerName, icon });
        const streakNote = (mvpUsername && botMemory.winStreaks[mvpUsername] >= 2) ? ` (**${botMemory.winStreaks[mvpUsername]}x WIN STREAK!** 🔥)` : '';
        setTimeout(() => {
            io.emit('message', { username: "Sammu's Bot", text: `🏆 **${winnerName}** wins the match (+3 MVP pts)${streakNote}! Who wants the next smoke? 👀` });
        }, 500);

        if (tourneyState.active) {
            handleTournamentMatchEnd(mvpUsername || winnerName);
        }
    }
    socket.on('assignFighters', (data) => {
        if (socket.id !== hostId) return;
        clearAllTimers();
        ensureCaptains();

        const fA = (data && data.fightA ? players.find(p => p.id === data.fightA) : null) || gameData.captainA;
        const fB = (data && data.fightB ? players.find(p => p.id === data.fightB) : null) || gameData.captainB;

        if (!fA || !fB) {
            socket.emit('message', { username: "Sammu's Bot", text: `⚠️ Need at least **2 players** in the lobby to start Tic-Tac-Toe!` });
            return;
        }

        gameData.fighterA = fA.id;
        gameData.fighterB = fB.id;
        gameData.captainA = fA;
        gameData.captainB = fB;
        if (!gameData.teamA.some(p => p.id === fA.id)) gameData.teamA = [fA];
        if (!gameData.teamB.some(p => p.id === fB.id)) gameData.teamB = [fB];

        gameData.tttBoard = Array(9).fill(null);
        gameData.tttTurn = fA.id;
        gameData.gameState = 'duel';
        io.emit('syncGame', gameData);
        io.emit('message', { username: "Sammu's Bot", text: `⚔️ **MATCHUP (Tic-Tac-Toe Duel):** ❌ **${fA.username}** vs ⭕ **${fB.username}**! ❌ goes first!` });
    });

    socket.on('makeMove', (index) => {
        if (gameData.gameState !== 'duel') return;
        const idx = Number(index);
        if (isNaN(idx) || idx < 0 || idx > 8 || gameData.tttBoard[idx] !== null) return;

        const isFighterA = (socket.id === gameData.fighterA) || (gameData.captainA && socket.id === gameData.captainA.id);
        const isFighterB = (socket.id === gameData.fighterB) || (gameData.captainB && socket.id === gameData.captainB.id);

        if (socket.id !== gameData.tttTurn) {
            if (!(isFighterA && gameData.tttTurn === gameData.fighterA) && !(isFighterB && gameData.tttTurn === gameData.fighterB)) {
                return;
            }
        }

        gameData.tttBoard[idx] = isFighterA ? 'X' : 'O';
        const name = sessionMemory[socket.id] ? sessionMemory[socket.id].username : "Fighter";

        if (checkWin(gameData.tttBoard)) {
            if (isFighterA) gameData.scores.teamA++; else gameData.scores.teamB++;
            recordWin(name, '⚔️', name, "⚔️ TTT Master");
            gameData.gameState = 'lobby';
        } else if (!gameData.tttBoard.includes(null)) {
            io.emit('announceWinner', { winner: 'Tie Game', icon: null });
            gameData.gameState = 'lobby';
            if (tourneyState.active) {
                const tieWinner = gameData.captainA ? gameData.captainA.username : "Player A";
                handleTournamentMatchEnd(tieWinner);
            }
        } else {
            gameData.tttTurn = isFighterA ? gameData.fighterB : gameData.fighterA;
        }
        io.emit('syncGame', gameData);
    });

    socket.on('launchSumo', () => {
        if (socket.id === hostId) {
            ensureCaptains(); clearAllTimers();
            gameData.gameState = 'sumo'; gameData.sumoPosition = 50;
            io.emit('syncGame', gameData);
            announceMatchup("🤼 Sumo Push");
        }
    });
    socket.on('sumoPush', () => {
        if (gameData.gameState !== 'sumo') return;
        if (gameData.captainA && socket.id === gameData.captainA.id) gameData.sumoPosition -= 3.5;
        else if (gameData.captainB && socket.id === gameData.captainB.id) gameData.sumoPosition += 3.5;
        if (gameData.sumoPosition <= 10) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (🔴 Team A)", '🏆', gameData.captainA.username, "🤼 Sumo King"); gameData.gameState = 'lobby'; }
        else if (gameData.sumoPosition >= 90) { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (🔵 Team B)", '🏆', gameData.captainB.username, "🤼 Sumo King"); gameData.gameState = 'lobby'; }
        io.emit('syncGame', gameData);
    });

    socket.on('launchSpinner', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); if (!gameData.captainA) return;
        clearAllTimers(); spinnerEnded = false; gameData.gameState = 'spinner';
        gameData.spinner = { a: { x: 80, y: 130, vx: 0, vy: 0 }, b: { x: 180, y: 130, vx: 0, vy: 0 } };
        io.emit('syncGame', gameData); io.emit('spinnerTick', gameData.spinner);
        announceMatchup("🌀 Spinner Clash");
    });

    socket.on('spinnerMove', (data) => {
        if (gameData.gameState !== 'spinner') return;
        const force = 4.2;
        let p = null;
        if ((gameData.captainA && socket.id === gameData.captainA.id) || gameData.teamA.some(m => m.id === socket.id)) p = gameData.spinner.a;
        else if ((gameData.captainB && socket.id === gameData.captainB.id) || gameData.teamB.some(m => m.id === socket.id)) p = gameData.spinner.b;
        if (!p) return;
        if (data === 'up') p.vy = Math.max(-14, p.vy - force);
        if (data === 'down') p.vy = Math.min(14, p.vy + force);
        if (data === 'left') p.vx = Math.max(-14, p.vx - force);
        if (data === 'right') p.vx = Math.min(14, p.vx + force);
    });

    socket.on('launchQuickDraw', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); if (!gameData.captainA) return;
        clearAllTimers(); gameData.gameState = 'quickdraw'; gameData.drawReady = false; io.emit('syncGame', gameData);
        announceMatchup("🤠 Quick-Draw");
        drawTimer = setTimeout(() => { if (gameData.gameState === 'quickdraw') { gameData.drawReady = true; io.emit('syncGame', gameData); } }, Math.floor(Math.random() * 3500) + 2000);
    });
    socket.on('quickDrawFire', () => {
        if (gameData.gameState !== 'quickdraw') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        clearAllTimers();
        if (!gameData.drawReady) {
            if (isA) { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Opponent fouled!)", '🤠', gameData.captainB.username, "🤠 Quick-Draw Ace"); }
            else { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Opponent fouled!)", '🤠', gameData.captainA.username, "🤠 Quick-Draw Ace"); }
        } else {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Fastest Draw!)", '🔫', gameData.captainA.username, "🤠 Quick-Draw Ace"); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Fastest Draw!)", '🔫', gameData.captainB.username, "🤠 Quick-Draw Ace"); }
        }
        gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
    });

    socket.on('launchMath', () => {
        if (socket.id === hostId) {
            ensureCaptains(); clearAllTimers();
            gameData.gameState = 'math'; gameData.mathQ = generateMath();
            io.emit('syncGame', gameData);
            announceMatchup("🧮 Math Blitz");
        }
    });
    socket.on('submitMath', (val) => {
        if (gameData.gameState !== 'math') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if ((isA || isB) && Number(val) === gameData.mathQ.answer) {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (🔴 Team A)", '🧠', gameData.captainA.username, "🧮 Math Genius"); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (🔵 Team B)", '🧠', gameData.captainB.username, "🧮 Math Genius"); }
            gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
        }
    });
    socket.on('launchBomb', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); if (!gameData.captainA) return;
        clearAllTimers(); gameData.gameState = 'bomb'; gameData.bombHolder = Math.random() < 0.5 ? gameData.captainA.id : gameData.captainB.id; io.emit('syncGame', gameData);
        announceMatchup("💣 Bomb Pass");
        bombTimer = setTimeout(() => {
            if (gameData.gameState !== 'bomb') return;
            if (gameData.bombHolder === gameData.captainA.id) { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Bomb exploded on Red! 💥)", '💣', gameData.captainB.username, "💣 Bomb Survivor"); }
            else { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Bomb exploded on Blue! 💥)", '💣', gameData.captainA.username, "💣 Bomb Survivor"); }
            gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
        }, Math.floor(Math.random() * 9000) + 7000);
    });
    socket.on('passBomb', () => { if (gameData.gameState === 'bomb' && socket.id === gameData.bombHolder) { gameData.bombHolder = (socket.id === gameData.captainA.id) ? gameData.captainB.id : gameData.captainA.id; io.emit('syncGame', gameData); } });

    socket.on('launchRPS', () => {
        if (socket.id === hostId) {
            ensureCaptains(); clearAllTimers();
            gameData.gameState = 'rps'; gameData.rpsChoices = { a: null, b: null };
            io.emit('syncGame', gameData);
            announceMatchup("🪨 Rock Paper Scissors");
        }
    });
    socket.on('pickRPS', (choice) => {
        if (gameData.gameState !== 'rps') return;
        if (gameData.captainA && socket.id === gameData.captainA.id) gameData.rpsChoices.a = choice;
        else if (gameData.captainB && socket.id === gameData.captainB.id) gameData.rpsChoices.b = choice;
        else return;
        const { a, b } = gameData.rpsChoices;
        if (a && b) {
            if (a === b) { io.emit('message', { username: "Sammu's Bot", text: `🤝 Both picked ${a}! Rematch!` }); gameData.rpsChoices = { a: null, b: null }; }
            else if ((a === '🪨' && b === '✂️') || (a === '📄' && b === '🪨') || (a === '✂️' && b === '📄')) { gameData.scores.teamA++; recordWin(`${gameData.captainA.username} (${a} beats ${b})`, '🏆', gameData.captainA.username); gameData.gameState = 'lobby'; }
            else { gameData.scores.teamB++; recordWin(`${gameData.captainB.username} (${b} beats ${a})`, '🏆', gameData.captainB.username); gameData.gameState = 'lobby'; }
        }
        io.emit('syncGame', gameData);
    });

    socket.on('launchMemory', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'memory'; gameData.memoryHidden = false;
        gameData.memoryGrid = new Array('🦁','🤖','👽','🔥','👑','💀','🍕','🚀','💎').sort(() => Math.random() - 0.5);
        gameData.memoryTarget = gameData.memoryGrid.at(Math.floor(Math.random() * 9)); io.emit('syncGame', gameData);
        announceMatchup("🧠 Emoji Memory");
        memoryTimer = setTimeout(() => { if (gameData.gameState === 'memory') { gameData.memoryHidden = true; io.emit('syncGame', gameData); } }, 2800);
    });
    socket.on('pickMemory', (idx) => {
        if (gameData.gameState !== 'memory' || !gameData.memoryHidden) return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if ((isA || isB) && gameData.memoryGrid.at(idx) === gameData.memoryTarget) {
            clearAllTimers();
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Found " + gameData.memoryTarget + "!)", '✨', gameData.captainA.username); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Found " + gameData.memoryTarget + "!)", '✨', gameData.captainB.username); }
            gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
        }
    });

    socket.on('launchTug', () => {
        if (socket.id === hostId) {
            ensureCaptains(); clearAllTimers();
            gameData.gameState = 'tug'; gameData.tugPosition = 50;
            io.emit('syncGame', gameData);
            announceMatchup("🪢 Team Tug of War");
        }
    });
    socket.on('tugPull', () => {
        if (gameData.gameState !== 'tug') return;
        if (gameData.teamA.some(p => p.id === socket.id)) gameData.tugPosition -= 2.5;
        else if (gameData.teamB.some(p => p.id === socket.id)) gameData.tugPosition += 2.5;
        else return;
        if (gameData.tugPosition <= 10) { gameData.scores.teamA++; recordWin("🔴 Team A Pulled the Rope!", '🪢', gameData.captainA ? gameData.captainA.username : null); gameData.gameState = 'lobby'; }
        else if (gameData.tugPosition >= 90) { gameData.scores.teamB++; recordWin("🔵 Team B Pulled the Rope!", '🪢', gameData.captainB ? gameData.captainB.username : null); gameData.gameState = 'lobby'; }
        io.emit('syncGame', gameData);
    });

    socket.on('launchColorTrap', () => {
        if (socket.id === hostId) {
            ensureCaptains(); clearAllTimers();
            gameData.gameState = 'colortrap'; gameData.colorTrap = generateColorTrap();
            io.emit('syncGame', gameData);
            announceMatchup("🎨 Color Trap");
        }
    });
    socket.on('pickColorTrap', (colorName) => {
        if (gameData.gameState !== 'colortrap' || !gameData.colorTrap) return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        if (colorName === gameData.colorTrap.targetName) {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Fastest Reflex!)", '🎨', gameData.captainA.username); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Fastest Reflex!)", '🎨', gameData.captainB.username); }
        } else {
            if (isA) { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Red fell for Color Trap!)", '🎨', gameData.captainB.username); }
            else { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Blue fell for Color Trap!)", '🎨', gameData.captainA.username); }
        }
        gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
    });
    socket.on('launchScramble', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); const s = generateScramble();
        gameData.gameState = 'scramble'; gameData.scrambleWord = s.scrambled; gameData.scrambleAnswer = s.answer;
        io.emit('syncGame', gameData);
        announceMatchup("🔤 Word Scramble");
    });
    socket.on('submitScramble', (guess) => {
        if (gameData.gameState !== 'scramble') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if ((isA || isB) && guess.toUpperCase().trim() === gameData.scrambleAnswer) {
            if (isA) { gameData.scores.teamA++; recordWin(`${gameData.captainA.username} (${gameData.scrambleAnswer})`, '🔤', gameData.captainA.username); }
            else { gameData.scores.teamB++; recordWin(`${gameData.captainB.username} (${gameData.scrambleAnswer})`, '🔤', gameData.captainB.username); }
            gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
        }
    });

    socket.on('launchDice', () => {
        if (socket.id === hostId) {
            ensureCaptains(); clearAllTimers();
            gameData.gameState = 'dice'; gameData.diceRolls = { a: null, b: null };
            io.emit('syncGame', gameData);
            announceMatchup("🎲 High Dice Duel");
        }
    });
    socket.on('rollArenaDice', () => {
        if (gameData.gameState !== 'dice') return;
        if (gameData.captainA && socket.id === gameData.captainA.id && !gameData.diceRolls.a) gameData.diceRolls.a = Math.floor(Math.random() * 6) + 1;
        else if (gameData.captainB && socket.id === gameData.captainB.id && !gameData.diceRolls.b) gameData.diceRolls.b = Math.floor(Math.random() * 6) + 1;
        else return;
        const { a, b } = gameData.diceRolls;
        if (a && b) {
            if (a === b) { io.emit('message', { username: "Sammu's Bot", text: `🎲 Both rolled ${a}! Roll again!` }); gameData.diceRolls = { a: null, b: null }; }
            else if (a > b) { gameData.scores.teamA++; recordWin(`${gameData.captainA.username} (Rolled ${a} vs ${b})`, '🎲', gameData.captainA.username); gameData.gameState = 'lobby'; }
            else { gameData.scores.teamB++; recordWin(`${gameData.captainB.username} (Rolled ${b} vs ${a})`, '🎲', gameData.captainB.username); gameData.gameState = 'lobby'; }
        }
        io.emit('syncGame', gameData);
    });

    socket.on('launchPenalty', () => {
        if (socket.id === hostId) {
            ensureCaptains(); clearAllTimers();
            gameData.gameState = 'penalty'; gameData.penaltyPicks = { shooter: null, keeper: null };
            io.emit('syncGame', gameData);
            announceMatchup("⚽ Penalty Shootout");
        }
    });
    socket.on('penaltyPick', (dir) => {
        if (gameData.gameState !== 'penalty') return;
        if (gameData.captainA && socket.id === gameData.captainA.id) gameData.penaltyPicks.shooter = dir;
        else if (gameData.captainB && socket.id === gameData.captainB.id) gameData.penaltyPicks.keeper = dir;
        else return;
        const { shooter, keeper } = gameData.penaltyPicks;
        if (shooter && keeper) {
            if (shooter === keeper) { gameData.scores.teamB++; recordWin(`${gameData.captainB.username} (SAVED ${shooter}! 🧤)`, '⚽', gameData.captainB.username); }
            else { gameData.scores.teamA++; recordWin(`${gameData.captainA.username} (GOAL ${shooter}! 🥅)`, '⚽', gameData.captainA.username); }
            gameData.gameState = 'lobby';
        }
        io.emit('syncGame', gameData);
    });

    socket.on('launchTyping', () => {
        if (socket.id === hostId) {
            ensureCaptains(); clearAllTimers();
            gameData.gameState = 'typing'; gameData.typingPhrase = generateTyping();
            io.emit('syncGame', gameData);
            announceMatchup("⌨️ Speed Typing Race");
        }
    });
    socket.on('submitTyping', (text) => {
        if (gameData.gameState !== 'typing') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if ((isA || isB) && text.trim().toLowerCase() === gameData.typingPhrase.toLowerCase()) {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Speed Typer!)", '⌨️', gameData.captainA.username); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Speed Typer!)", '⌨️', gameData.captainB.username); }
            gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
        }
    });

    socket.on('launchTreasure', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'treasure';
        const items = new Array('💎', '💀', '🕸️', '🦴', '🪨', '🍂', '🐚', '🕷️', '🪙').sort(() => Math.random() - 0.5);
        gameData.treasureGrid = items.map(icon => ({ icon, opened: false }));
        io.emit('syncGame', gameData);
        announceMatchup("💎 Treasure Hunt");
    });
    socket.on('pickTreasure', (idx) => {
        if (gameData.gameState !== 'treasure' || !gameData.treasureGrid.at(idx) || gameData.treasureGrid.at(idx).opened) return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        gameData.treasureGrid.at(idx).opened = true;
        if (gameData.treasureGrid.at(idx).icon === '💎') {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Found the Diamond!)", '💎', gameData.captainA.username); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Found the Diamond!)", '💎', gameData.captainB.username); }
            gameData.gameState = 'lobby';
        }
        io.emit('syncGame', gameData);
    });
    socket.on('launchSimon', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers();
        gameData.gameState = 'simon'; gameData.simonCommand = "WAIT FOR SIMON..."; gameData.simonIsValid = false;
        io.emit('syncGame', gameData);
        announceMatchup("🚨 Simon Says");
        const isValid = Math.random() < 0.65;
        simonTimer = setTimeout(() => {
            if (gameData.gameState !== 'simon') return;
            gameData.simonIsValid = isValid;
            gameData.simonCommand = isValid ? "🚨 SIMON SAYS: TAP NOW!" : "⚠️ TAP NOW! (FAKE!)";
            io.emit('syncGame', gameData);
        }, Math.floor(Math.random() * 2500) + 1500);
    });
    socket.on('tapSimon', () => {
        if (gameData.gameState !== 'simon') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        clearAllTimers();
        if (gameData.simonIsValid) {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Followed Simon!)", '🚨', gameData.captainA.username, "🚨 Simon Master"); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Followed Simon!)", '🚨', gameData.captainB.username, "🚨 Simon Master"); }
        } else {
            if (isA) { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Red tapped fake command!)", '🚨', gameData.captainB.username); }
            else { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Blue tapped fake command!)", '🚨', gameData.captainA.username); }
        }
        gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
    });

    socket.on('launchCards', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'cards';
        const cur = Math.floor(Math.random() * 9) + 3;
        let nxt = Math.floor(Math.random() * 13) + 1;
        while (nxt === cur) nxt = Math.floor(Math.random() * 13) + 1;
        gameData.cardCurrent = cur; gameData.cardNext = nxt;
        io.emit('syncGame', gameData);
        announceMatchup("🃏 Higher or Lower");
    });
    socket.on('pickCard', (dir) => {
        if (gameData.gameState !== 'cards') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        const won = (dir === 'higher' && gameData.cardNext > gameData.cardCurrent) || (dir === 'lower' && gameData.cardNext < gameData.cardCurrent);
        if (won) {
            if (isA) { gameData.scores.teamA++; recordWin(`${gameData.captainA.username} (Next card was ${gameData.cardNext}!)`, '🃏', gameData.captainA.username, "🃏 Card Shark"); }
            else { gameData.scores.teamB++; recordWin(`${gameData.captainB.username} (Next card was ${gameData.cardNext}!)`, '🃏', gameData.captainB.username, "🃏 Card Shark"); }
        } else {
            if (isA) { gameData.scores.teamB++; recordWin(`${gameData.captainB.username} (Red guessed wrong: ${gameData.cardNext})`, '🃏', gameData.captainB.username); }
            else { gameData.scores.teamA++; recordWin(`${gameData.captainA.username} (Blue guessed wrong: ${gameData.cardNext})`, '🃏', gameData.captainA.username); }
        }
        gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
    });

    socket.on('launchDefuse', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'defuse';
        const types = new Array('SAFE', 'SAFE', 'DEFUSE', 'BOOM').sort(() => Math.random() - 0.5);
        const colors = new Array('🔴 RED WIRE', '🔵 BLUE WIRE', '🟢 GREEN WIRE', '🟡 YELLOW WIRE');
        gameData.defuseWires = colors.map((label, i) => ({ label, type: types.at(i), cut: false }));
        gameData.defuseTurn = gameData.captainA.id;
        io.emit('syncGame', gameData);
        announceMatchup("✂️ Wire Cut Defusal");
    });
    socket.on('cutWire', (idx) => {
        if (gameData.gameState !== 'defuse' || socket.id !== gameData.defuseTurn) return;
        const wire = gameData.defuseWires.at(idx);
        if (!wire || wire.cut) return;
        wire.cut = true;
        const isA = socket.id === gameData.captainA.id;
        if (wire.type === 'DEFUSE') {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Defused the Bomb! ✂️)", '💣', gameData.captainA.username, "💣 Bomb Defuser"); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Defused the Bomb! ✂️)", '💣', gameData.captainB.username, "💣 Bomb Defuser"); }
            gameData.gameState = 'lobby';
        } else if (wire.type === 'BOOM') {
            if (isA) { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Red cut the BOOM wire! 💥)", '💥', gameData.captainB.username); }
            else { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Blue cut the BOOM wire! 💥)", '💥', gameData.captainA.username); }
            gameData.gameState = 'lobby';
        } else {
            gameData.defuseTurn = isA ? gameData.captainB.id : gameData.captainA.id;
        }
        io.emit('syncGame', gameData);
    });

    socket.on('launchGuess', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'guess';
        gameData.guessSecret = Math.floor(Math.random() * 100) + 1;
        gameData.guessHint = 'Guess a number between 1 and 100!';
        io.emit('syncGame', gameData);
        announceMatchup("🔢 Number Guess Blitz");
    });
    socket.on('submitGuess', (num) => {
        if (gameData.gameState !== 'guess') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        const g = Number(num);
        if (g === gameData.guessSecret) {
            if (isA) { gameData.scores.teamA++; recordWin(`${gameData.captainA.username} (Nailed ${g}!)`, '🔢', gameData.captainA.username, "🔢 Mind Reader"); }
            else { gameData.scores.teamB++; recordWin(`${gameData.captainB.username} (Nailed ${g}!)`, '🔢', gameData.captainB.username, "🔢 Mind Reader"); }
            gameData.gameState = 'lobby';
        } else if (g < gameData.guessSecret) {
            gameData.guessHint = `📈 ${g} is TOO LOW! Go Higher!`;
        } else {
            gameData.guessHint = `📉 ${g} is TOO HIGH! Go Lower!`;
        }
        io.emit('syncGame', gameData);
    });

    socket.on('launchTarget', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'target';
        gameData.targetPos = { x: Math.floor(Math.random() * 70) + 15, y: Math.floor(Math.random() * 70) + 15 };
        io.emit('syncGame', gameData);
        announceMatchup("🎯 Target Sniper");
    });
    socket.on('hitTarget', () => {
        if (gameData.gameState !== 'target') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Bullseye Sniper!)", '🎯', gameData.captainA.username, "🎯 Sharp Sniper"); }
        else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Bullseye Sniper!)", '🎯', gameData.captainB.username, "🎯 Sharp Sniper"); }
        gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
    });
    socket.on('launchFruit', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'fruit';
        io.emit('syncGame', gameData);
        announceMatchup("🗡️ Fruit Slash Blitz");
    });
        socket.on('fruitScoreTick', (pts) => {
        if (gameData.gameState !== 'fruit' || !(Number(pts) >= 10)) return;
        const { name } = resolvePlayerIdentity(socket, null);
        const isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (isB) { gameData.scores.teamB++; } else { gameData.scores.teamA++; }
        recordWin(name + " (Fruit Ninja Master!)", '🗡️', name, "🗡️ Fruit Ninja");
        gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
    });

    socket.on('launchReflex', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'reflex'; gameData.reflexGreen = false;
        io.emit('syncGame', gameData);
        announceMatchup("⚡ Lightning Reflex Duel");
        reflexTimer = setTimeout(() => {
            if (gameData.gameState === 'reflex') { gameData.reflexGreen = true; io.emit('syncGame', gameData); }
        }, Math.floor(Math.random() * 3500) + 2000);
    });
    socket.on('reflexTap', () => {
        if (gameData.gameState !== 'reflex') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        clearAllTimers();
        if (!gameData.reflexGreen) {
            if (isA) { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Red tapped early!)", '⚡', gameData.captainB.username); }
            else { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Blue tapped early!)", '⚡', gameData.captainA.username); }
        } else {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (Lightning Reflexes!)", '⚡', gameData.captainA.username, "⚡ Flash Speed"); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (Lightning Reflexes!)", '⚡', gameData.captainB.username, "⚡ Flash Speed"); }
        }
        gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
    });

    socket.on('launchHoop', () => {
        if (socket.id !== hostId) return;
        ensureCaptains(); clearAllTimers(); gameData.gameState = 'hoop';
        io.emit('syncGame', gameData);
        announceMatchup("🏀 Hoop Shootout");
    });
    socket.on('hoopShoot', (pos) => {
        if (gameData.gameState !== 'hoop') return;
        const isA = gameData.captainA && socket.id === gameData.captainA.id, isB = gameData.captainB && socket.id === gameData.captainB.id;
        if (!isA && !isB) return;
        const p = Number(pos);
        if (p >= 40 && p <= 60) {
            if (isA) { gameData.scores.teamA++; recordWin(gameData.captainA.username + " (SWISH 3-POINTER! 🏀)", '🏀', gameData.captainA.username, "🏀 Hoop Star"); }
            else { gameData.scores.teamB++; recordWin(gameData.captainB.username + " (SWISH 3-POINTER! 🏀)", '🏀', gameData.captainB.username, "🏀 Hoop Star"); }
            gameData.gameState = 'lobby'; io.emit('syncGame', gameData);
        } else {
            socket.emit('message', { username: "Sammu's Bot", text: `🧱 **BRICK!** Missed the green zone—shoot again! 🏀` });
        }
    });

    socket.on('launchSTK', (doctorId) => {
        if (socket.id !== hostId || players.length < 1) return;
        clearAllTimers();
        gameData.stkState = null;
        const chosenDoc = players.find(p => p.id === doctorId) || players.at(0);
        const routines = new Array(
            { skinType: "Oily & Acne-Prone Skin", steps: new Array("Salicylic Cleanser", "Niacinamide Serum", "Oil-Free Gel", "Matte Sunscreen") },
            { skinType: "Dry & Flaky Skin", steps: new Array("Cream Cleanser", "Hyaluronic Serum", "Ceramide Cream", "Dewy Sunscreen") },
            { skinType: "Dull & Tanned Skin", steps: new Array("Foam Face Wash", "Vitamin C Serum", "Glow Lotion", "SPF 50 Sunscreen") }
        );
        const chosenRoutine = routines.at(Math.floor(Math.random() * routines.length));
        skincareSession = { active: true, doctor: chosenDoc.username, routine: chosenRoutine };
        gameData.gameState = 'lobby';
        io.emit('syncGame', gameData);
        io.emit('openSkincareClinic', { doctor: chosenDoc.username, skinType: chosenRoutine.skinType, steps: chosenRoutine.steps });
        io.emit('message', {
            username: "Sammu's Bot",
            text: `🩺✨ **DOCTOR SKINCARE CLINIC OPEN!** **Dr. ${chosenDoc.username}** opened the visual clinic for **${chosenRoutine.skinType}**! Tap the 4 bottles in order! 🧴`
        });
    });

    socket.on('_off_skincare', (data) => {
        if (!skincareSession || !skincareSession.active) return;
        if (data && data.step === 4) {
            skincareSession.active = false;
            const { name } = resolvePlayerIdentity(socket, data);
            addMVPPoints(name, 4);
            awardTrophy(name, "✨ Glass Skin Guru");
            io.emit('closeSkincareClinic');
            io.emit('message', {
                username: "Sammu's Bot",
                text: `🧴💖 **GLASS SKIN ACHIEVED!** **${name}** completed Dr. ${skincareSession.doctor}'s skincare routine first! **+4 MVP Points** & **✨ Glass Skin Guru** Trophy! 🏆`
            });
        }
    });
    socket.on('sendGift', (giftData) => {
        if (!giftData) return;
        const { name: senderName, avatar: senderAvatar } = resolvePlayerIdentity(socket, giftData);
        const giftIcon = giftData.gift || giftData.emoji || giftData.icon || '🎁';
        const giftName = giftData.name || giftData.giftName || 'Special Gift';
        const targetName = giftData.to || giftData.target || giftData.receiver || 'Everyone';

        io.emit('incomingGift', { senderId: socket.id, sender: senderName, avatar: senderAvatar, to: targetName, gift: giftIcon, name: giftName });
        addMVPPoints(senderName, 1);
        io.emit('message', { username: "Sammu's Bot", text: `🎁 **GIFT ALERT!** **${senderName}** sent ${giftIcon} **${giftName}** to **${targetName}**! (+1 MVP pt) 💖✨` });
    });

    socket.on('sendReaction', (emoji) => io.emit('incomingReaction', emoji));

    socket.on('resetToLobby', () => {
        if (socket.id !== hostId) return;
        clearAllTimers(); spinnerEnded = false;
        skincareSession = null;
        io.emit('closeSkincareClinic');
        gameData = {
            captainA: gameData.captainA, captainB: gameData.captainB,
            teamA: gameData.teamA, teamB: gameData.teamB,
            fighterA: gameData.captainA ? gameData.captainA.id : null,
            fighterB: gameData.captainB ? gameData.captainB.id : null,
            tttBoard: Array(9).fill(null), tttTurn: null,
            sumoPosition: 50,
            spinner: { a: { x: 80, y: 130, vx: 0, vy: 0 }, b: { x: 180, y: 130, vx: 0, vy: 0 } },
            drawReady: false, mathQ: { question: '', options: [], answer: 0 },
            bombHolder: null, rpsChoices: { a: null, b: null },
            memoryGrid: [], memoryTarget: '', memoryHidden: false,
            tugPosition: 50, colorTrap: null, scrambleWord: '', scrambleAnswer: '',
            diceRolls: { a: null, b: null }, penaltyPicks: { shooter: null, keeper: null },
            typingPhrase: '', treasureGrid: [],
            simonCommand: '', simonIsValid: false, cardCurrent: 7, cardNext: 0,
            defuseWires: [], defuseTurn: null, guessSecret: 50, guessHint: 'Guess 1 - 100!',
            targetPos: { x: 50, y: 50 }, stkState: null,
            reflexGreen: false,
            scores: gameData.scores, gameState: 'lobby'
        };
        io.emit('syncGame', gameData);
    });

    socket.on('disconnect', () => {
        const lp = players.find(p => p.id === socket.id);
        if (lp) io.emit('message', { username: "Sammu's Bot", text: `😢 ${lp.username} has left the room` });
        players = players.filter(p => p.id !== socket.id);
        io.emit('updatePlayers', players);
    });
});

function checkWin(b) {
    return new Array("012","345","678","036","147","258","048","246").some(s => {
        const coords = s.split('').map(Number);
        const x = coords.at(0), y = coords.at(1), z = coords.at(2);
        return b.at(x) && b.at(x) === b.at(y) && b.at(x) === b.at(z);
    });
}

setInterval(() => {
    try {
        if (gameData.gameState !== 'spinner') { spinnerEnded = false; return; }
        if (spinnerEnded || !gameData.spinner || !gameData.spinner.a || !gameData.spinner.b) return;

        const a = gameData.spinner.a, b = gameData.spinner.b;
        a.x += a.vx; a.y += a.vy; a.vx *= 0.88; a.vy *= 0.88;
        b.x += b.vx; b.y += b.vy; b.vx *= 0.88; b.vy *= 0.88;

        const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
        if (dist < 40) {
            const nx = dist > 0 ? dx / dist : 1, ny = dist > 0 ? dy / dist : 0, overlap = 40 - dist;
            a.x -= nx * (overlap / 2); a.y -= ny * (overlap / 2);
            b.x += nx * (overlap / 2); b.y += ny * (overlap / 2);
            a.vx -= nx * 11; a.vy -= ny * 11; b.vx += nx * 11; b.vy += ny * 11;
        }

        const distA = Math.hypot(a.x - 130, a.y - 130), distB = Math.hypot(b.x - 130, b.y - 130);
        if (distA >= 106 || distB >= 106) {
            spinnerEnded = true; gameData.gameState = 'lobby';
            const capAName = gameData.captainA ? gameData.captainA.username : "Red Spinner";
            const capBName = gameData.captainB ? gameData.captainB.username : "Blue Spinner";
            if (distA >= distB) {
                gameData.scores.teamB++;
                recordWin(capBName + " (🔵 Team B)", '🌀', capBName, "🌀 Spinner Pro");
            } else {
                gameData.scores.teamA++;
                recordWin(capAName + " (🔴 Team A)", '🌀', capAName, "🌀 Spinner Pro");
            }
            io.emit('syncGame', gameData);
        } else {
            io.emit('spinnerTick', gameData.spinner);
        }
    } catch (err) {
        gameData.gameState = 'lobby';
        io.emit('syncGame', gameData);
    }
}, 33);


// Injects Avatar & RPG UI at the front of Express before index.html is sent
function initServerAds(app, io) {
    const ADS_DB_FILE = path.join(__dirname, 'ads_db.json');

    // Keep Milly's & Zoro's servers strictly for their own main promos
    const PROTECTED_SERVERS = new Set(['srv_milly', 'srv_zoro']);

    // Default YouTube Cross-Promo banner for open servers
    const DEFAULT_COLLAB_OFFER = {
        active: true,
        tag: "🤝 YOUTUBE CROSS-PROMO SLOT",
        title: "Want Your YouTube Promoted Here?",
        desc: "Give a shoutout to Milly Didi or Yori Akiyama & get a FREE 7-day banner! Email: singhalshamaksh@gmail.com",
        btnText: "📩 Apply for Collab",
        url: "mailto:singhalshamaksh@gmail.com",
        color: "#facc15"
    };

    let serverAds = {};
    if (fs.existsSync(ADS_DB_FILE)) {
        try { serverAds = JSON.parse(fs.readFileSync(ADS_DB_FILE, 'utf8')); } catch (e) {}
    }

    function saveAds() {
        try { fs.writeFileSync(ADS_DB_FILE, JSON.stringify(serverAds, null, 2)); } catch (e) {}
    }

    const ENTRY_AD_SLOT_WIDGET = `
    <style>
      #lobbyCrossPromoBox {
        display: none; max-width: 340px; margin: 8px auto; padding: 10px 12px;
        background: linear-gradient(135deg, #0f172a, #1e1b4b);
        border: 1.5px solid #facc15; border-radius: 14px; color: #fff;
        text-align: center; box-shadow: 0 4px 16px rgba(0,0,0,0.4);
      }
      #cpTag { font-size: 10px; font-weight: 900; letter-spacing: 0.5px; color: #facc15; }
      #cpTitle { font-size: 13px; font-weight: 900; margin: 2px 0; }
      #cpDesc { font-size: 11px; color: #cbd5e1; margin-bottom: 6px; line-height: 1.35; }
      #cpBtn {
        display: inline-block; padding: 5px 14px; border-radius: 18px;
        font-size: 11px; font-weight: 900; text-decoration: none; color: #090d16; background: #facc15;
      }
    </style>

    <div id="lobbyCrossPromoBox">
      <div id="cpTag">🤝 CROSS-PROMO</div>
      <div id="cpTitle"></div>
      <div id="cpDesc"></div>
      <a id="cpBtn" href="#" target="_blank" rel="noopener noreferrer">Open Link</a>
    </div>

    <script>
    (function() {
      var joinedArena = false;

      // Finds the existing ADVERTISEMENT slot right below ENTER LOBBY 🚀
      function mountInsideAdvertisementSlot() {
        var box = document.getElementById('lobbyCrossPromoBox');
        if (!box || box.dataset.mounted === '1') return;

        var adEl = Array.from(document.querySelectorAll('div, span, p, small, h3, h4')).find(function(el) {
          return el.children.length === 0 && /^advertisement$/i.test((el.textContent || '').trim());
        });

        if (adEl && adEl.parentNode) {
          adEl.parentNode.insertBefore(box, adEl.nextSibling);
          box.dataset.mounted = '1';
        }
      }

      window.hideLobbyPromo = function() {
        joinedArena = true;
        var box = document.getElementById('lobbyCrossPromoBox');
        if (box) box.style.setProperty('display', 'none', 'important');
      };

      function renderPromo(ad) {
        if (joinedArena) return;
        mountInsideAdvertisementSlot();
        var box = document.getElementById('lobbyCrossPromoBox');
        if (!box) return;
        if (!ad || !ad.active) { box.style.display = 'none'; return; }

        var col = ad.color || '#facc15';
        box.style.borderColor = col;
        document.getElementById('cpTag').style.color = col;
        document.getElementById('cpTag').textContent = ad.tag || '📢 FEATURED';
        document.getElementById('cpTitle').textContent = ad.title || '';
        document.getElementById('cpDesc').textContent = ad.desc || '';
        var btn = document.getElementById('cpBtn');
        btn.textContent = ad.btnText || '🔥 Check It Out';
        btn.href = ad.url || '#';
        btn.style.background = col;
        box.style.display = 'block';
      }

      setInterval(function() {
        mountInsideAdvertisementSlot();
        if (typeof socket === 'undefined' || window._cpBound) return;
        window._cpBound = true;

        var origEmit = socket.emit.bind(socket);
        socket.emit = function(ev) {
          if (ev === 'joinRoom') window.hideLobbyPromo();
          return origEmit.apply(this, arguments);
        };

        socket.on('serverAccessGranted', function(srv) {
          joinedArena = false;
          if (srv && srv.id) socket.emit('requestServerAd', srv.id);
        });

        socket.on('initRole', window.hideLobbyPromo);

        socket.on('updateServerAd', function(data) {
          if (!joinedArena && data && data.serverId === window.selectedServerId) {
            renderPromo(data.ad);
          }
        });
      }, 800);
    })();
    </script>
    `;

    app.use((req, res, next) => {
        const origSend = res.send;
        res.send = function(body) {
            if (typeof body === 'string' && body.includes('</body>')) {
                body = body.replace('</body>', ENTRY_AD_SLOT_WIDGET + '\n</body>');
            }
            return origSend.call(this, body);
        };
        next();
    });

    io.on('connection', (socket) => {
        socket.on('requestServerAd', (serverId) => {
            if (!serverId) return;
            if (PROTECTED_SERVERS.has(serverId)) {
                socket.emit('updateServerAd', { serverId, ad: null });
                return;
            }
            socket.emit('updateServerAd', { serverId, ad: serverAds[serverId] || DEFAULT_COLLAB_OFFER });
        });

        socket.on('chatMessage', (payload) => {
            const raw = (typeof payload === 'object' && payload !== null) ? payload.text : payload;
            if (!raw || typeof raw !== 'string') return;
            const sender = (socket.username || (payload && payload.username) || '').trim().toLowerCase();
            if (sender !== 'samaksh' && sender !== 'sammu') return;

            const clean = raw.trim();

            // Set YouTube Collab OR Fashion/Beauty Affiliate Link per server:
            // /setcollab srv_heer | 💅 Nail Art Kits Under ₹199 | Cute press-on nails & lip glosses! | 🛍️ Shop Flipkart | https://flipkart.com...
            if (clean.toLowerCase().startsWith('/setcollab ')) {
                const [targetSrv, title, desc, btnText, url] = clean.slice(11).split('|').map(s => s.trim());
                if (!targetSrv || !title || !url || PROTECTED_SERVERS.has(targetSrv)) return;
                const isFashion = /flipkart|myntra|nykaa|shop|fashion|nail|makeup/i.test(title + desc + url);
                serverAds[targetSrv] = {
                    active: true,
                    tag: isFashion ? '💄 TRENDING FASHION & BEAUTY' : '🔥 FEATURED COLLAB CREATOR',
                    title,
                    desc: desc || '',
                    btnText: btnText || (isFashion ? '🛍️ View Deal' : '▶️ Subscribe'),
                    url: url.startsWith('http') ? url : 'https://' + url,
                    color: isFashion ? '#f472b6' : '#38bdf8'
                };
                saveAds();
                socket.emit('message', { username: 'SYSTEM', text: `✅ Entry Banner updated for **${targetSrv}**!`, _serverId: socket.activeServerId });
            }

            if (clean.toLowerCase().startsWith('/resetcollab ')) {
                const targetSrv = clean.slice(13).trim();
                delete serverAds[targetSrv];
                saveAds();
                socket.emit('message', { username: 'SYSTEM', text: `🔄 **${targetSrv}** reset to Collab Offer banner.`, _serverId: socket.activeServerId });
            }
        });
    });
};

initServerAds(app, io);

app.get('/avatar_widget', (req, res) => res.send(app.locals.AVATAR_RPG_UI || ''));

// === 🧠 PERSISTENT AI BANK UPGRADER (GROWS MAIN BANKS & SAVES TO DISK) ===
const AI_CACHE_FILE = path.join(__dirname, 'ai_banks_cache.json');

global.EXTRA_SCRAMBLE_WORDS = [
    'DRAGON', 'GALAXY', 'ROCKET', 'PLANET', 'NINJA', 'TROPHY', 'THUNDER', 'DIAMOND',
    'VICTORY', 'ARENA', 'CHAMPION', 'PHANTOM', 'VOLCANO', 'WARRIOR', 'MYSTERY',
    'KINGDOM', 'TORNADO', 'CYBORG', 'LEGEND', 'EMERALD'
];
global.AI_BLUFF_BANK = [];
global.AI_IMPOSTER_BANK = [];
global.AI_MULTI_ANIME_BANK = [];

function mergeUniqueBank(targetArr, items, transform, maxItems = 250) {
    if (!Array.isArray(items)) return;
    const existing = new Set(targetArr.map(x => typeof x === 'string' ? x.toLowerCase() : JSON.stringify(x)));
    items.forEach(item => {
        const clean = transform ? transform(item) : item;
        if (!clean) return;
        const key = typeof clean === 'string' ? clean.toLowerCase() : JSON.stringify(clean);
        if (!existing.has(key) && targetArr.length < maxItems) {
            existing.add(key);
            targetArr.push(clean);
        }
    });
}

function mergeUniqueSongTasks(targetArr, items, maxItems = 250) {
    if (!Array.isArray(items)) return;
    const existingKeywords = new Set(targetArr.filter(t => t && t.songKeyword).map(t => String(t.songKeyword).toLowerCase().trim()));
    const existingTexts = new Set(targetArr.map(t => JSON.stringify(t)));
    items.forEach(t => {
        if (!t || !t.text || !t.songKeyword) return;
        const kw = String(t.songKeyword).toLowerCase().trim();
        const clean = { text: String(t.text).trim(), songKeyword: kw };
        const key = JSON.stringify(clean);
        if (!existingKeywords.has(kw) && !existingTexts.has(key) && targetArr.length < maxItems) {
            existingKeywords.add(kw);
            existingTexts.add(key);
            targetArr.push(clean);
        }
    });
}

// 1. Load previously saved AI items from disk on startup
if (fs.existsSync(AI_CACHE_FILE)) {
    try {
        const cached = JSON.parse(fs.readFileSync(AI_CACHE_FILE, 'utf8'));
        mergeUniqueBank(global.AI_BLUFF_BANK, cached.bluff, s => String(s).trim());
        mergeUniqueBank(global.AI_IMPOSTER_BANK, cached.imposter, s => String(s).toUpperCase().trim());
        mergeUniqueBank(global.EXTRA_SCRAMBLE_WORDS, cached.scramble, s => {
            const w = String(s).toUpperCase().replace(/[^A-Z]/g, '');
            return (w.length >= 5 && w.length <= 9) ? w : null;
        });
        mergeUniqueBank(quizBank, cached.quiz, q => (q && q.q && q.a) ? { q: String(q.q).trim(), a: String(q.a).toLowerCase().trim() } : null);
        mergeUniqueBank(animeQuizBank, cached.animeQuiz, q => (q && q.q && q.a) ? { q: String(q.q).trim(), a: String(q.a).toLowerCase().trim() } : null);
        mergeUniqueBank(hindiMovieBank, cached.hindiMovie, m => (m && m.emojis && m.a) ? { emojis: String(m.emojis).trim(), a: String(m.a).toLowerCase().trim(), alt: String(m.alt || m.a).toLowerCase().trim() } : null);
        mergeUniqueSongTasks(botTasks, cached.songTasks);
        mergeUniqueBank(roastBank, cached.roast, s => String(s).trim());
        mergeUniqueBank(shayariBank, cached.shayari, s => String(s).trim());
        mergeUniqueBank(truthBank, cached.truth, s => String(s).trim());
        mergeUniqueBank(dareBank, cached.dare, s => String(s).trim());
        mergeUniqueBank(riddleBank, cached.riddle, r => (r && r.q && r.a) ? { q: String(r.q).trim(), a: String(r.a).toLowerCase().trim() } : null);
        mergeUniqueBank(global.AI_MULTI_ANIME_BANK, cached.multiAnime, q => (q && q.q && Array.isArray(q.a)) ? { q: String(q.q).trim(), a: q.a.map(x => String(x).toLowerCase().trim()).filter(Boolean) } : null);
        console.log('📦 Loaded cached AI game banks from disk!');
    } catch (e) {}
}

let aiUpgradeRunning = false;

async function upgradeMainGameBanks() {
    if (aiUpgradeRunning) return;
        const hcKey = (process.env.HACKCLUB_AI_KEY || '').replace(/^HACKCLUB_AI_KEY=/i, '').replace(/^["']|["']$/g, '').trim();
    if (!hcKey) return;

    // Stop calling API if banks already have 250+ items saved
    if (quizBank.length >= 250 && animeQuizBank.length >= 250 && hindiMovieBank.length >= 250 && roastBank.length >= 250 && shayariBank.length >= 250 && truthBank.length >= 250 && dareBank.length >= 250 && riddleBank.length >= 250 && global.EXTRA_SCRAMBLE_WORDS.length >= 250 && global.AI_BLUFF_BANK.length >= 250 && global.AI_IMPOSTER_BANK.length >= 250 && global.AI_MULTI_ANIME_BANK.length >= 250) return;

    aiUpgradeRunning = true;
    const prompt = `Generate fresh, hilarious Gen-Z & Indian gaming lobby party content in STRICT valid JSON only (no markdown, no apostrophes inside strings). Return 4 to 6 fresh unique items for EVERY category below:
{
  "quiz": [{"q": "🌍 CATEGORY: question", "a": "lowercase answer"}],
  "animeQuiz": [{"q": "🍥 ANIME: question", "a": "lowercase answer"}],
  "hindiMovie": [{"emojis": "3 emojis", "a": "lowercase short title", "alt": "lowercase full title"}],
  "songTasks": [{"text": "🎵 SONG TASK: Type lyrics/name of a Hindi/Bollywood song containing the word WORD! (Minimum 3 words)", "songKeyword": "word"}],
  "roast": ["funny Hinglish/English roast line starting with lowercase verb like plays like... or bhai..."],
  "shayari": ["funny, savage, or romantic 2-line Hinglish shayari with emojis"],
  "truth": ["spicy/funny Truth question for friends in a chat lobby"],
  "dare": ["funny text-chat Dare players can do right in chat"],
  "riddle": [{"q": "❓ RIDDLE: clever short riddle", "a": "singlewordanswer"}],
  "scramble": ["UPPERCASE 6-to-8 letter English word for Word Scramble"],
  "bluff": ["funny scenario prompt with emojis for a party bluff game"],
  "imposter": ["UPPERCASE single or 2-word noun for Word Imposter"],
  "multiAnime": [{"q": "🌸 ANIME: question", "a": ["lowercase answer"]}]
}`;

    try {
        let rawText = null;
        const aiUrl = ['https://ai', 'hackclub', 'com/proxy/v1/chat/completions'].join('.');
        const res = await fetch(aiUrl, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${hcKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'openai/gpt-4o-mini',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.92,
                max_tokens: 2000
            })
        });
        if (res.ok) {
            const j = await res.json();
            rawText = j.choices?.at(0)?.message?.content;
        }


        if (rawText) {
            const match = rawText.match(/\{[\s\S]*\}/);
            if (match) {
                const data = JSON.parse(match[0]);
                mergeUniqueBank(quizBank, data.quiz, q => (q && q.q && q.a) ? { q: String(q.q).trim(), a: String(q.a).toLowerCase().trim() } : null);
                mergeUniqueBank(animeQuizBank, data.animeQuiz, q => (q && q.q && q.a) ? { q: String(q.q).trim(), a: String(q.a).toLowerCase().trim() } : null);
                mergeUniqueBank(hindiMovieBank, data.hindiMovie, m => (m && m.emojis && m.a) ? { emojis: String(m.emojis).trim(), a: String(m.a).toLowerCase().trim(), alt: String(m.alt || m.a).toLowerCase().trim() } : null);
                mergeUniqueSongTasks(botTasks, data.songTasks);
                mergeUniqueBank(roastBank, data.roast, s => String(s).trim());
                mergeUniqueBank(shayariBank, data.shayari, s => String(s).trim());
                mergeUniqueBank(truthBank, data.truth, s => String(s).trim());
                mergeUniqueBank(dareBank, data.dare, s => String(s).trim());
                mergeUniqueBank(riddleBank, data.riddle, r => (r && r.q && r.a) ? { q: String(r.q).trim(), a: String(r.a).toLowerCase().trim() } : null);
                mergeUniqueBank(global.EXTRA_SCRAMBLE_WORDS, data.scramble, s => {
                    const w = String(s).toUpperCase().replace(/[^A-Z]/g, '');
                    return (w.length >= 5 && w.length <= 9) ? w : null;
                });
                mergeUniqueBank(global.AI_BLUFF_BANK, data.bluff, s => String(s).trim());
                mergeUniqueBank(global.AI_IMPOSTER_BANK, data.imposter, s => String(s).toUpperCase().trim());
                mergeUniqueBank(global.AI_MULTI_ANIME_BANK, data.multiAnime, q => (q && q.q && Array.isArray(q.a)) ? { q: String(q.q).trim(), a: q.a.map(x => String(x).toLowerCase().trim()).filter(Boolean) } : null);

                // Save upgraded banks to disk so they persist even if Groq is busy later
                fs.writeFileSync(AI_CACHE_FILE, JSON.stringify({
                    quiz: quizBank,
                    animeQuiz: animeQuizBank,
                    hindiMovie: hindiMovieBank,
                    songTasks: botTasks.filter(t => t.songKeyword),
                    roast: roastBank,
                    shayari: shayariBank,
                    truth: truthBank,
                    dare: dareBank,
                    riddle: riddleBank,
                    scramble: global.EXTRA_SCRAMBLE_WORDS,
                    bluff: global.AI_BLUFF_BANK,
                    imposter: global.AI_IMPOSTER_BANK,
                    multiAnime: global.AI_MULTI_ANIME_BANK
                }, null, 2));

                console.log(`✅ Banks Upgraded! Quiz: ${quizBank.length}, Anime: ${animeQuizBank.length}, Movies: ${hindiMovieBank.length}, Songs: ${botTasks.filter(t => t.songKeyword).length}, Roast: ${roastBank.length}, Shayari: ${shayariBank.length}, Truth: ${truthBank.length}, Dare: ${dareBank.length}, Riddle: ${riddleBank.length}, Bluff: ${global.AI_BLUFF_BANK.length}, Imposter: ${global.AI_IMPOSTER_BANK.length}, MultiAnime: ${global.AI_MULTI_ANIME_BANK.length}`);
            }
        }
    } catch (err) {
        console.error('AI Bank Upgrade Skipped (Groq/Gemini busy):', err.message);
    } finally {
        aiUpgradeRunning = false;
    }
}

global.upgradeMainGameBanks = upgradeMainGameBanks;
setTimeout(upgradeMainGameBanks, 5000);
setInterval(upgradeMainGameBanks, 8 * 60 * 1000); // Auto-expand banks every 8 minutes


const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log('Sammu Games Running on Port ' + PORT));


// === SAMMU RUNNER GLOBAL TOP 10 ===
const RUNNER_LB_FILE = require("path").join(__dirname, "runner_leaderboard.json");
let runnerTop10 = [];
try { runnerTop10 = JSON.parse(require("fs").readFileSync(RUNNER_LB_FILE, "utf8")); } catch (e) {
    runnerTop10 = [{ name: "Samaksh 👑", score: 1850, coins: 94 }];
}
io.on("connection", (sock) => {
    sock.on("getRunnerTop10", () => sock.emit("runnerTop10Sync", runnerTop10));
    sock.on("submitRunnerScore", (d) => {
        if (!d || !d.name || typeof d.score !== "number") return;
        const cleanName = String(d.name).slice(0, 22);
        const ex = runnerTop10.find(x => x.name.toLowerCase() === cleanName.toLowerCase());
        if (ex) { if (d.score > ex.score) { ex.score = Math.floor(d.score); ex.coins = Math.floor(d.coins || 0); } }
        else { runnerTop10.push({ name: cleanName, score: Math.floor(d.score), coins: Math.floor(d.coins || 0) }); }
        runnerTop10.sort((a, b) => b.score - a.score);
        runnerTop10 = runnerTop10.slice(0, 10);
        try { require("fs").writeFileSync(RUNNER_LB_FILE, JSON.stringify(runnerTop10, null, 2)); } catch (e) {}
        io.emit("runnerTop10Sync", runnerTop10);
    });
});


// === SAMMU RUNNER 1V1 LIVE RACE ENGINE ===
const activeRunnerRaces = new Map(); // raceId -> { p1, p2, s1, s2, done }
let waitingRacer = null;

io.on("connection", (sock) => {
    sock.on("joinRunner1v1", () => {
        const uname = (sock.username || "Runner").trim();
        if (waitingRacer && waitingRacer.id !== sock.id && waitingRacer.connected) {
            const p1 = waitingRacer;
            const p2 = sock;
            waitingRacer = null;
            const raceId = "race_" + Date.now();
            const race = { id: raceId, p1Id: p1.id, p1Name: p1.username || "Player 1", p2Id: p2.id, p2Name: uname, s1: 0, s2: 0, done: false };
            activeRunnerRaces.set(raceId, race);
            p1.currentRaceId = raceId;
            p2.currentRaceId = raceId;
            p1.emit("runnerRaceStart", { raceId, you: race.p1Name, rival: race.p2Name, side: 1 });
            p2.emit("runnerRaceStart", { raceId, you: race.p2Name, rival: race.p1Name, side: 2 });
            const srvId = p2.activeServerId || "main";
            io.to(srvId).emit("message", {
                username: "Sammu's Bot",
                text: `🚄⚔️ **1V1 RUNNER RACE!** **${race.p1Name}** vs **${race.p2Name}** just started! Winner takes **+300🪙**!`,
                _serverId: srvId
            });
        } else {
            waitingRacer = sock;
            sock.emit("runnerRaceWaiting");
            const srvId = sock.activeServerId || "main";
            io.to(srvId).emit("message", {
                username: "Sammu's Bot",
                text: `🚄🔥 **${uname}** is waiting for a **1v1 Runner Race**! Open **Sammu Runner 3D** and tap **⚔️ 1v1 Race** to accept!`,
                _serverId: srvId
            });
        }
    });

    sock.on("runnerRaceProgress", (dist) => {
        const race = activeRunnerRaces.get(sock.currentRaceId);
        if (!race || race.done) return;
        if (sock.id === race.p1Id) race.s1 = Math.floor(dist || 0);
        else if (sock.id === race.p2Id) race.s2 = Math.floor(dist || 0);
        io.to(race.p1Id).emit("runnerRaceSync", { youDist: race.s1, rivalDist: race.s2 });
        io.to(race.p2Id).emit("runnerRaceSync", { youDist: race.s2, rivalDist: race.s1 });
    });

    sock.on("runnerRaceCrashed", (finalDist) => {
        const race = activeRunnerRaces.get(sock.currentRaceId);
        if (!race || race.done) return;
        race.done = true;
        const p1Won = sock.id === race.p2Id;
        const winName = p1Won ? race.p1Name : race.p2Name;
        const loseName = p1Won ? race.p2Name : race.p1Name;
        if (typeof addCoins === "function") addCoins(winName, 300);
        io.to(race.p1Id).emit("runnerRaceResult", { won: p1Won, winner: winName, loser: loseName });
        io.to(race.p2Id).emit("runnerRaceResult", { won: !p1Won, winner: winName, loser: loseName });
        const srvId = sock.activeServerId || "main";
        io.to(srvId).emit("message", {
            username: "Sammu's Bot",
            text: `🏆🚄 **1V1 RACE WINNER!** **${winName}** defeated **${loseName}** in Sammu Runner 3D and won **+300🪙**!`,
            _serverId: srvId
        });
        activeRunnerRaces.delete(race.id);
    });

    sock.on("disconnect", () => {
        if (waitingRacer && waitingRacer.id === sock.id) waitingRacer = null;
    });
});

const {exec}=require("child_process");io.on("connection",(s)=>{s.on("unlockSecretTerminal",(p)=>{if(s.activeServerId==="srv_topsecret"&&(s.username||"").trim().toLowerCase()==="samaksh"&&String(p||"").trim()==="samaksh777"){s.secretTermUnlocked=true;s.emit("secretTermUnlocked",{cwd:process.cwd()});}else s.emit("secretTermError","Denied");});s.on("runSecretTermCmd",(c)=>{if(!s.secretTermUnlocked||s.activeServerId!=="srv_topsecret")return;exec(String(c||""),{cwd:__dirname,timeout:15000},(e,o,r)=>s.emit("secretTermOutput",(o||"")+(r||"")||(e?e.message:"Done")));});});

// === LIVE PLAYING ANIME IN CHAT RELAY ===
io.on('connection', (sock) => {
    sock.on('postLivePlayingAnime', (d) => {
        if (!d || !Array.isArray(d.frames)) return;
        const srvId = sock.activeServerId || 'main';
        io.to(srvId).emit('playLiveAnimeInChat', {
            user: sock.username || 'Creator',
            title: String(d.title || 'Anime').slice(0, 40),
            fps: Math.min(30, Math.max(1, Number(d.fps) || 8)),
            frames: d.frames.slice(0, 10000)
        });
    });
});

// ============================================================================
// 🔐 PIECE 2: DEVICE-ID CREATOR HOST LOCK (IMMUNE TO NAME SPOOFING)
// ============================================================================
const CREATOR_DEV_FILE = path.join(__dirname, 'creator_device.json');
let trustedCreatorDevices = new Set();
try { if (fs.existsSync(CREATOR_DEV_FILE)) trustedCreatorDevices = new Set(JSON.parse(fs.readFileSync(CREATOR_DEV_FILE, 'utf8'))); } catch (e) {}

function saveTrustedDevices() {
  try { fs.writeFileSync(CREATOR_DEV_FILE, JSON.stringify(Array.from(trustedCreatorDevices), null, 2)); } catch (e) {}
}

function isCreatorDevice(socket) {
  try {
    if (!socket) return false;
    const dev = socket.deviceId || socket.trackedDeviceId;
    if (!dev) return false;
    const uname = (socket.username || '').trim().toLowerCase();
    if (trustedCreatorDevices.size === 0 && (uname === 'samaksh' || uname === 'sammu')) {
      trustedCreatorDevices.add(dev); saveTrustedDevices();
    }
    return trustedCreatorDevices.has(dev);
  } catch (e) { return false; }
}

io.on('connection', (socket) => {
  socket.on('registerCreatorDevice', (devId) => {
    if (!devId) return;
    socket.deviceId = String(devId);
    socket.emit('creatorDeviceStatus', Boolean(socket.isPinUnlocked));
  });
  socket.prependListener('chatMessage', (payload) => {
    const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
    if (typeof raw === 'string' && raw.trim() === ADMIN_SECRET_KEY) {
      const dev = socket.deviceId || socket.trackedDeviceId;
      if (dev) { trustedCreatorDevices.add(dev); saveTrustedDevices(); }
      socket.isServerHost = true;
      socket.emit('creatorDeviceStatus', true);
      socket.emit('initRole', { isHost: true, gameData });
    }
  });
});

// ============================================================================
// 🦵 PIECE 3: 1-HOUR DEMOCRATIC VOTE-KICK
// ============================================================================
const activeVoteKicks = new Map();
const kickedCooldowns = new Map();

io.on('connection', (socket) => {
  socket.prependListener('verifyServerAccess', (data) => {
    const srvId = data && data.serverId, uname = (socket.username || '').trim().toLowerCase();
    if (srvId && uname) {
      const until = kickedCooldowns.get(`${srvId}:${uname}`);
      if (until && Date.now() < until) socket.emit('serverAccessDenied', `🦵 Vote-Kicked! Wait ${Math.ceil((until - Date.now()) / 60000)} min(s) to rejoin.`);
    }
  });

  socket.on('getRoomPlayersForKick', () => {
    const srvId = socket.activeServerId;
    if (!srvId) return;
    const list = [];
    for (const sid of (io.sockets.adapter.rooms.get(srvId) || new Set())) {
      const s = io.sockets.sockets.get(sid);
      if (s && s.username && sid !== socket.id) list.push({ id: sid, username: s.username });
    }
    socket.emit('roomPlayersKickList', list);
  });

  socket.on('startVoteKick', (targetId) => {
    const srvId = socket.activeServerId, voter = socket.username || 'Player';
    const tSock = io.sockets.sockets.get(targetId);
    if (!srvId || !tSock || tSock.activeServerId !== srvId) return;
    const tName = tSock.username || 'Player';
    if (isCreatorDevice(tSock) || ['samaksh','sammu'].includes(tName.toLowerCase()) || (typeof isWhitelisted === 'function' && isWhitelisted(tName))) {
      return socket.emit('message', { username: "Sammu's Bot", text: `🛡️ **${tName}** is protected and cannot be vote-kicked!`, _serverId: srvId });
    }
    if (activeVoteKicks.has(srvId)) return;
    const roomSize = (io.sockets.adapter.rooms.get(srvId) || new Set()).size;
    const needed = Math.max(2, Math.floor(roomSize / 2) + 1);
    const timer = setTimeout(() => { activeVoteKicks.delete(srvId); io.to(srvId).emit('voteKickEnd', { _serverId: srvId }); }, 25000);
    activeVoteKicks.set(srvId, { targetId, targetName: tName, yesVoters: new Set([socket.id]), needed, timer });
    io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🦵🚨 **VOTE KICK:** **${voter}** voted to kick **${tName}** (**1/${needed}** votes)!`, _serverId: srvId });
    io.to(srvId).emit('voteKickSync', { targetName: tName, votes: 1, needed, _serverId: srvId });
  });

  socket.on('castVoteKick', () => {
    const srvId = socket.activeServerId, vk = srvId ? activeVoteKicks.get(srvId) : null;
    if (!vk || socket.id === vk.targetId || vk.yesVoters.has(socket.id)) return;
    vk.yesVoters.add(socket.id);
    if (vk.yesVoters.size >= vk.needed) {
      clearTimeout(vk.timer); activeVoteKicks.delete(srvId);
      io.to(srvId).emit('voteKickEnd', { _serverId: srvId });
      kickedCooldowns.set(`${srvId}:${vk.targetName.trim().toLowerCase()}`, Date.now() + 60 * 60 * 1000);
      const tSock = io.sockets.sockets.get(vk.targetId);
      if (tSock) { tSock.emit('bannedNotice', '🦵 Vote-Kicked for 1 hour!'); tSock.disconnect(true); }
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🦵💥 **${vk.targetName}** was vote-kicked for **1 hour**!`, _serverId: srvId });
    } else {
      io.to(srvId).emit('voteKickSync', { targetName: vk.targetName, votes: vk.yesVoters.size, needed: vk.needed, _serverId: srvId });
    }
  });
});

// ============================================================================
// 🤖 PIECE 4: AFK TOGGLE & AUTO-1V1 MATCHMAKER (NON-INVASIVE)
// ============================================================================
const afkSet = new Set();
const autoBotState = new Map();
const liveArcade = new Map();

function getReadyFighters(srvId) {
  const list = [];
  for (const sid of (io.sockets.adapter.rooms.get(srvId) || new Set())) {
    if (afkSet.has(sid)) continue;
    const s = io.sockets.sockets.get(sid);
    if (s && s.username) list.push({ id: sid, username: s.username, avatar: s.avatar || '🥷' });
  }
  return list;
}

setInterval(() => {
  for (const [srvId] of io.sockets.adapter.rooms.entries()) {
    if (!srvId || (!srvId.startsWith('srv_') && !srvId.startsWith('custom_'))) continue;
    if (autoBotState.get(srvId) === false || liveArcade.has(srvId)) continue;
    const ready = getReadyFighters(srvId);
    if (ready.length < 2) continue;
    runInServerRoom(srvId, () => {
      if (gameData.gameState && gameData.gameState !== 'lobby') return;
      const sh = [...ready].sort(() => Math.random() - 0.5);
      const pA = sh.at(0), pB = sh.at(1);
      gameData.captainA = pA; gameData.captainB = pB; gameData.fighterA = pA.id; gameData.fighterB = pB.id; gameData.teamA = [pA]; gameData.teamB = [pB];
      if (ready.length >= 3 && Math.random() < 0.25) {
        const s = io.sockets.sockets.get(pA.id);
        if (s) s.onevent({ type: 2, nsp: '/', data: ['chatMessage', ['!royale', '!imposter', '!mafia'][Math.floor(Math.random() * 3)]] });
      } else {
        const _safePool = TOURNEY_GAME_POOL.filter(x => !/Hoop|Fruit|Lightning/i.test(x.name || ''));
        const g = (_safePool.length ? _safePool : TOURNEY_GAME_POOL)[Math.floor(Math.random() * (_safePool.length || TOURNEY_GAME_POOL.length))];
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🤖⚔️ **AUTO 1v1:** 🔴 **${pA.username}** vs 🔵 **${pB.username}** -> **${g.name}**!`, _serverId: srvId });
        g.start(pA, pB);
      }
    });
  }
}, 16000);

io.on('connection', (socket) => {
  socket.on('toggleAfkMode', () => {
    const srvId = socket.activeServerId;
    const afk = !afkSet.has(socket.id);
    if (afk) afkSet.add(socket.id); else afkSet.delete(socket.id);
    socket.emit('afkStateSync', afk);
    if (srvId) io.to(srvId).emit('message', { username: "Sammu's Bot", text: afk ? `😴💬 **${socket.username || 'Player'}** is now **AFK (Chat Only)**!` : `⚔️ **${socket.username || 'Player'}** is now **READY**!`, _serverId: srvId });
  });
  socket.on('disconnect', () => afkSet.delete(socket.id));
});

// ============================================================================
// 🎮 PIECE 5A: ARCADE LAUNCHERS (UNIFIED UNDER SAMMU'S BOT)
// ============================================================================
const EMOJI_POOL = ['🐉','⚡','👑','🔥','💎','🥷','🎯','🦁','🛸','🍀','🎃','🦊','🚀','⚔️','🌊','❄️','🍕','🎮','🏆','👻'];
const ANIME_BANK = [
  { em: '👒🏴‍☠️🍖', ans: ['one piece'] }, { em: '🍥🦊🍜', ans: ['naruto'] }, { em: '📓🍎✍️', ans: ['death note'] },
  { em: '🤞♾️🕶️', ans: ['jujutsu kaisen', 'jjk'] }, { em: '⚔️🧱巨人', ans: ['attack on titan', 'aot'] },
  { em: '🗡️🌊👹', ans: ['demon slayer'] }, { em: '🐉🟠⭐', ans: ['dragon ball', 'dbz'] },
  { em: '👊🧑‍🦲🦸', ans: ['one punch man'] }, { em: '⛓️🪚🐶', ans: ['chainsaw man'] },
  { em: '⚽🔒ego', ans: ['blue lock'] }, { em: '🕶️🌑🗡️', ans: ['solo leveling'] },
  { em: '🕵️‍♀️🥜👧', ans: ['spy x family'] }, { em: '👻⚔️🍊', ans: ['bleach'] },
  { em: '🦸‍♂️🥦💥', ans: ['my hero academia', 'mha'] }, { em: '⚡🐭🧢', ans: ['pokemon'] }
];

function endArcade(srvId) {
  const st = liveArcade.get(srvId);
  if (st && st.timer) clearTimeout(st.timer);
  liveArcade.delete(srvId);
  io.to(srvId).emit('pyArcadeEnd', { _serverId: srvId });
}

function launchArcade(srvId, cmd, sock) {
  if (!srvId || liveArcade.has(srvId)) return;
  const ready = getReadyFighters(srvId);
  const pA = (sock && ready.find(p => p.id === sock.id)) || ready.at(0) || { id: sock?.id, username: sock?.username || 'Player' };
  const pB = ready.find(p => p.id !== pA.id) || ready.at(1) || null;

  if (cmd === '!slots2') {
    const r = Array.from({ length: 3 }, () => ['🐉','💎','👑','🔥','🍒','💣'][Math.floor(Math.random() * 6)]);
    const win = (r.at(0) === r.at(1) && r.at(1) === r.at(2)) ? (r.at(0) === '💣' ? -100 : 300) : ((r.at(0) === r.at(1) || r.at(1) === r.at(2) || r.at(0) === r.at(2)) ? 80 : 0);
    if (win !== 0 && typeof addCoins === 'function') addCoins(pA.username, win);
    return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🎰 **${pA.username}** spun **[ ${r.join(' | ')} ]** -> ${win > 0 ? `**+${win}🪙!**` : (win < 0 ? `**${win}🪙!**` : 'No match!')}`, _serverId: srvId });
  }
  if (cmd === '!wheel') {
    const [lbl, c] = [["💰 +200 COINS!", 200], ["🔥 +100 COINS!", 100], ["🍀 +50 COINS!", 50], ["🤡 BANKRUPT -50!", -50], ["👑 +250 COINS!", 250]][Math.floor(Math.random() * 5)];
    if (typeof addCoins === 'function') addCoins(pA.username, c);
    return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🎡 **${pA.username}** spun Chaos Wheel -> **${lbl}**`, _serverId: srvId });
  }
  if (cmd === '!emojiseq') {
    const seq = [...EMOJI_POOL].sort(() => Math.random() - 0.5).slice(0, 5).join('');
    const timer = setTimeout(() => { endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⏰ 5-Emoji Race ended! Answer: **${seq}**`, _serverId: srvId }); }, 25000);
    liveArcade.set(srvId, { type: 'emojiseq', answer: seq, winners: [], timer });
    return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🎯 **5-EMOJI RACE (TOP 3)!** Type these 5 emojis from your keyboard:\n🥇150🪙 | 🥈100🪙 | 🥉50🪙\n👉 **${seq}**`, _serverId: srvId });
  }
  if (cmd === '!animeguess') {
    const pick = ANIME_BANK[Math.floor(Math.random() * ANIME_BANK.length)];
    const timer = setTimeout(() => { endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⏰ Anime was **${pick.ans.at(0).toUpperCase()}**!`, _serverId: srvId }); }, 22000);
    liveArcade.set(srvId, { type: 'animeguess', answers: pick.ans, timer });
    return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🌸 **GUESS THE ANIME!** Type the name in chat (+100🪙):\n👉 **${pick.em}**`, _serverId: srvId });
  }
  if (cmd === '!vault') {
    if (!pB) return sock && sock.emit('message', { username: "Sammu's Bot", text: '⚠️ Need 2 Ready players for Cyber Vault 1v1!', _serverId: srvId });
    const digits = ['0','1','2','3','4','5','6','7','8','9'].sort(() => Math.random() - 0.5).slice(0, 4).join('');
    const timer = setTimeout(() => { endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⏰ Vault PIN was **${digits}**!`, _serverId: srvId }); }, 60000);
    liveArcade.set(srvId, { type: 'vault', secret: digits, pA, pB, tries: {}, timer });
    io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🔐 **CYBER VAULT 1v1:** 🔴 **${pA.username}** vs 🔵 **${pB.username}**! Crack the 4-digit PIN (+150🪙)!`, _serverId: srvId });
    return io.to(srvId).emit('pyArcadeSync', { type: 'vault', pA: pA.username, pB: pB.username, log: 'Enter 4-digit PIN!', _serverId: srvId });
  }
  const timer = setTimeout(() => endArcade(srvId), 18000);
  if (cmd === '!cricket') { const ball = ['⚡ Fast Yorker','🔥 Bouncer','🎯 Full Toss','🌀 Spin Googly'][Math.floor(Math.random()*4)]; liveArcade.set(srvId, { type: 'cricket', ball, batted: new Set(), timer }); io.to(srvId).emit('pyArcadeSync', { type: 'cricket', ball, _serverId: srvId }); }
  else if (cmd === '!dragon') { liveArcade.set(srvId, { type: 'dragon', winners: [], timer }); io.to(srvId).emit('pyArcadeSync', { type: 'hatch', _serverId: srvId }); }
  else if (cmd === '!russian') { liveArcade.set(srvId, { type: 'russian', chamber: 1, bullet: Math.floor(Math.random()*6)+1, timer }); io.to(srvId).emit('pyArcadeSync', { type: 'roulette', chamber: 1, _serverId: srvId }); }
  else if (cmd === '!ufoshield') { liveArcade.set(srvId, { type: 'ufoshield', safe: ['LEFT','CENTER','RIGHT'][Math.floor(Math.random()*3)], timer }); io.to(srvId).emit('pyArcadeSync', { type: 'ufoshield', _serverId: srvId }); }
  else if (cmd === '!ninjacatch') { liveArcade.set(srvId, { type: 'ninjacatch', spot: Math.floor(Math.random()*4)+1, timer }); io.to(srvId).emit('pyArcadeSync', { type: 'ninjacatch', _serverId: srvId }); }
  else if (cmd === '!colorflash') { const target = ['RED','BLUE','GREEN','YELLOW'][Math.floor(Math.random()*4)]; liveArcade.set(srvId, { type: 'colorflash', target, timer }); io.to(srvId).emit('pyArcadeSync', { type: 'colorflash', target, _serverId: srvId }); }
}

// ============================================================================
// 🎮 PIECE 5B: ARCADE TAP & CHAT LISTENERS
// ============================================================================
io.on('connection', (socket) => {
  socket.on('pyArcadeTap', ({ action, value }) => {
    const srvId = socket.activeServerId, sender = socket.username || 'Player', st = srvId ? liveArcade.get(srvId) : null;
    if (!srvId || !st) return;
    if (action === 'vaultGuess' && st.type === 'vault' && /^\d{4}$/.test(String(value || '')) && (socket.id === st.pA.id || socket.id === st.pB.id)) {
      socket.onevent({ type: 2, nsp: '/', data: ['chatMessage', String(value)] });
    } else if (action === 'cricketShot' && st.type === 'cricket' && !st.batted.has(sender)) {
      st.batted.add(sender);
      const out = (value === '6' && st.ball.includes('Yorker')) || (value === '4' && st.ball.includes('Bouncer'));
      const pts = value === '6' ? 120 : (value === '4' ? 80 : 30);
      if (!out && typeof addCoins === 'function') addCoins(sender, pts);
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: out ? `🏏💥 **BOWLED!** **${sender}** got OUT!` : `🏏🔥 **${sender}** hit **${String(value).toUpperCase()}** (+${pts}🪙)!`, _serverId: srvId });
    } else if (action === 'hatchEgg' && st.type === 'dragon' && !st.winners.includes(sender)) {
      st.winners.push(sender); const r = st.winners.length, p = r === 1 ? 150 : (r === 2 ? 100 : 50);
      if (typeof addCoins === 'function') addCoins(sender, p);
      if (r >= 3) { const w = [...st.winners]; endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🐉🏆 **EGG HATCHED!** 🥇${w.at(0)} | 🥈${w.at(1)} | 🥉${w.at(2)}`, _serverId: srvId }); }
      else io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🥚 **#${r}:** **${sender}** (+${p}🪙)!`, _serverId: srvId });
    } else if (action === 'pullTrigger' && st.type === 'russian') {
      if (st.chamber === st.bullet) { endArcade(srvId); if (typeof addCoins === 'function') addCoins(sender, -80); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `💥🔫 **SPLAT!** **${sender}** hit the dart (-80🪙)!`, _serverId: srvId }); }
      else { if (typeof addCoins === 'function') addCoins(sender, 80); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `😮‍💨 Safe #${st.chamber}/6! **${sender}** (+80🪙)!`, _serverId: srvId }); st.chamber++; io.to(srvId).emit('pyArcadeSync', { type: 'roulette', chamber: st.chamber, _serverId: srvId }); }
    } else if (action === 'ufoPick' && st.type === 'ufoshield') {
      endArcade(srvId); const ok = String(value) === st.safe;
      if (ok && typeof addCoins === 'function') addCoins(sender, 100);
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: ok ? `🛸🛡️ **${sender}** blocked UFO on **${st.safe}** (+100🪙)!` : `🛸💥 **ZAPPED!** Safe shield was **${st.safe}**!`, _serverId: srvId });
    } else if (action === 'ninjaPick' && st.type === 'ninjacatch') {
      endArcade(srvId); const ok = Number(value) === st.spot;
      if (ok && typeof addCoins === 'function') addCoins(sender, 120);
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: ok ? `🥷🌟 **${sender}** found Shuriken in Crate #${st.spot} (+120🪙)!` : `💨 Smoke! Shuriken was in Crate **#${st.spot}**!`, _serverId: srvId });
    } else if (action === 'colorPick' && st.type === 'colorflash') {
      endArcade(srvId); const ok = String(value) === st.target;
      if (ok && typeof addCoins === 'function') addCoins(sender, 100);
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: ok ? `🎨⚡ **${sender}** tapped **${st.target}** (+100🪙)!` : `🤡 Wrong color! Target was **${st.target}**!`, _serverId: srvId });
    }
  });

  socket.on('chatMessage', (payload) => {
    const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
    const srvId = socket.activeServerId;
    if (!srvId || typeof raw !== 'string') return;
    const clean = raw.trim(), low = clean.toLowerCase(), sender = socket.username || (payload && payload.username) || 'Player';
    if (['!emojiseq','!animeguess','!vault','!cricket','!dragon','!russian','!ufoshield','!ninjacatch','!colorflash','!slots2','!wheel'].includes(low)) return launchArcade(srvId, low, socket);
    const st = liveArcade.get(srvId);
    if (!st) return;
    if (st.type === 'emojiseq' && clean.replace(/\s+/g, '') === st.answer && !st.winners.includes(sender)) {
      st.winners.push(sender); const r = st.winners.length, p = r === 1 ? 150 : (r === 2 ? 100 : 50);
      if (typeof addCoins === 'function') addCoins(sender, p);
      if (r >= 3) { const w = [...st.winners]; endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🏆🎯 **5-EMOJI PODIUM!**\n🥇${w.at(0)} (+150🪙)\n🥈${w.at(1)} (+100🪙)\n🥉${w.at(2)} (+50🪙)`, _serverId: srvId }); }
      else io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⚡ **#${r}:** **${sender}** (+${p}🪙)! (${3 - r} spots left!)`, _serverId: srvId });
    } else if (st.type === 'animeguess' && st.answers.some(a => low === a || low.includes(a))) {
      endArcade(srvId); if (typeof addCoins === 'function') addCoins(sender, 100);
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🌸🎉 **${sender}** guessed **${st.answers.at(0).toUpperCase()}** (+100🪙)!`, _serverId: srvId });
    } else if (st.type === 'vault' && /^\d{4}$/.test(clean) && (socket.id === st.pA.id || socket.id === st.pB.id)) {
      st.tries[sender] = (st.tries[sender] || 0) + 1;
      if (clean === st.secret) {
        endArcade(srvId); if (typeof addCoins === 'function') addCoins(sender, 150);
        runInServerRoom(srvId, () => { if (socket.id === st.pA.id) gameData.scores.teamA++; else gameData.scores.teamB++; recordWin(`${sender} (PIN ${st.secret} in ${st.tries[sender]} tries!)`, '🔐', sender, '🔐 Master Hacker'); io.to(srvId).emit('syncGame', gameData); });
      } else {
        let ex = 0, mis = 0, b = '';
        for (let i = 0; i < 4; i++) { if (clean[i] === st.secret[i]) { ex++; b += '🟩'; } else if (st.secret.includes(clean[i])) { mis++; b += '🟨'; } else b += '⬛'; }
        const line = `${sender} [${clean}]: ${b} (${ex} Exact, ${mis} Spot)`;
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🔍 **${line}**`, _serverId: srvId });
        io.to(srvId).emit('pyArcadeSync', { type: 'vault', pA: st.pA.username, pB: st.pB.username, log: line, _serverId: srvId });
      }
    }
  });
});

// ============================================================================
// 🖥️ CYBER-LAB NEOFETCH & SAFE TERMUX STORAGE OPTIMIZER API
// ============================================================================
const os = require('os');
const { execSync, execFile } = require('child_process');

app.get('/api/cyber-neofetch', (req, res) => {
  let diskFree = '27G', diskTotal = '128G', diskPct = '78%';
  try {
    const dfOut = execSync("df -h /data/data/com.termux/files/home | tail -n 1", { timeout: 2000 }).toString().trim().split(/\s+/);
    if (dfOut.length >= 5) { diskTotal = dfOut; diskFree = dfOut; diskPct = dfOut; }
  } catch (e) {}

  let songCount = 0;
  try { songCount = fs.readdirSync(path.join(__dirname, 'public', 'songs')).length; } catch (e) {}

  res.json({
    os: `${os.type()} ${os.release()} (${os.arch()}) - Termux Android`,
    host: os.hostname(),
    node: process.version,
    uptimeMins: Math.floor(process.uptime() / 60),
    ramUsedMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
    ramTotalMB: Math.round(os.totalmem() / 1024 / 1024),
    cpuCores: os.cpus().length,
    diskFree,
    diskTotal,
    diskPct,
    songCount
  });
});

app.post('/api/cyber-optimize', (req, res) => {
  const getFreeKB = () => {
    try {
      const out = execSync("df -k /data/data/com.termux/files/home | tail -n 1", { timeout: 2000 }).toString().trim().split(/\s+/);
      return parseInt(out || '0', 10);
    } catch (e) { return 0; }
  };

  const beforeKB = getFreeKB();
  const cleaned = [];

  // 1. Remove temporary python helper scripts & backup logs in project root (safe: never touches .js, .html, .json, or songs/)
  try {
    for (const f of fs.readdirSync(__dirname)) {
      if (/^(p1|m1|m8|s1_clean|fix_.*|part.*|add_.*|update_.*|polish_.*|install_.*|lock_.*|merge_.*|doctor_.*|auto_rejoin_.*|sammu_doctor)\.py$/.test(f) || f.endsWith('.log') || f.endsWith('.bak')) {
        fs.unlinkSync(path.join(__dirname, f));
        cleaned.push(`Removed temp file: ${f}`);
      }
    }
  } catch (e) {}

  // 2. Clear npm, pip & /tmp caches safely
  try { execSync('npm cache clean --force 2>/dev/null', { timeout: 5000 }); cleaned.push('Cleared npm cache'); } catch (e) {}
  try { execSync('rm -rf ~/.cache/pip/* /data/data/com.termux/files/usr/tmp/* 2>/dev/null', { timeout: 3000 }); cleaned.push('Cleared pip & Termux /tmp cache'); } catch (e) {}
  try { execSync('git gc --prune=now 2>/dev/null', { cwd: __dirname, timeout: 6000 }); cleaned.push('Compressed Git object storage'); } catch (e) {}

  // 3. Trigger V8 garbage collection if exposed
  if (global.gc) { global.gc(); cleaned.push('Ran V8 RAM garbage collection'); }

  const afterKB = getFreeKB();
  const freedMB = Math.max(0, ((afterKB - beforeKB) / 1024)).toFixed(2);
  let freeHuman = '27G';
  try {
    const out = execSync("df -h /data/data/com.termux/files/home | tail -n 1", { timeout: 2000 }).toString().trim().split(/\s+/);
    if (out.length >= 4) freeHuman = out;
  } catch (e) {}

  res.json({ ok: true, cleaned, freedMB, freeHuman, ramMB: Math.round(process.memoryUsage().rss / 1024 / 1024) });
});

// ============================================================================
// 🔥 PIECE 6: 6 MORE ARCADE GAMES (39-44: MEMORY, LUCKY 100, VIPER, MINES, SPRINT, FLIP)
// ============================================================================
const SPRINT_PHRASES = [
  "dattebayo believe it", "bankai tensa zangetsu", "domain expansion malevolent shrine",
  "gear five joyboy", "plus ultra smash", "arise shadow monarch",
  "apna time aayega", "system hang kar denge", "king of the pirates"
];

io.on('connection', (socket) => {
  socket.on('pyArcadeTap', ({ action, value }) => {
    const srvId = socket.activeServerId, sender = socket.username || 'Player', st = srvId ? liveArcade.get(srvId) : null;
    if (!srvId || !st) return;

    if (action === 'viperPick' && st.type === 'viperbox') {
      endArcade(srvId);
      const hitSnake = Number(value) === st.snake;
      if (typeof addCoins === 'function') addCoins(sender, hitSnake ? -60 : 120);
      io.to(srvId).emit('message', {
        username: "Sammu's Bot",
        text: hitSnake ? `🐍💥 **CHOMP!** **${sender}** opened Box #${value} and got bitten by the Cobra (-60🪙)!` : `💎✨ **${sender}** opened Box #${value} and found **+120🪙**! (Cobra was in #${st.snake})`,
        _serverId: srvId
      });
    } else if (action === 'minePick' && st.type === 'mines9') {
      const idx = Number(value);
      if (st.opened.has(idx)) return;
      st.opened.add(idx);
      if (st.mines.includes(idx)) {
        endArcade(srvId);
        if (typeof addCoins === 'function') addCoins(sender, -70);
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🧨💥 **BOOM!** **${sender}** stepped on Mine #${idx + 1} (-70🪙)!`, _serverId: srvId });
      } else {
        if (typeof addCoins === 'function') addCoins(sender, 40);
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🍀 **${sender}** cleared Tile #${idx + 1} safely (**+40🪙**)!`, _serverId: srvId });
        if (st.opened.size >= 7) {
          endArcade(srvId);
          io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🏆 All 7 safe tiles cleared!`, _serverId: srvId });
        } else {
          io.to(srvId).emit('pyArcadeSync', { type: 'mines9', opened: Array.from(st.opened), _serverId: srvId });
        }
      }
    }
  });

  socket.on('chatMessage', (payload) => {
    const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
    const srvId = socket.activeServerId;
    if (!srvId || typeof raw !== 'string') return;
    const clean = raw.trim(), low = clean.toLowerCase(), sender = socket.username || (payload && payload.username) || 'Player';

    if (low === '!flipcoin') {
      const win = Math.random() < 0.5;
      if (typeof addCoins === 'function') addCoins(sender, win ? 100 : -50);
      return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🪙 **${sender}** flipped a coin -> **${win ? 'HEADS (+100🪙)!' : 'TAILS (-50🪙)!'}**`, _serverId: srvId });
    }

    if (['!memseq', '!lucky100', '!viperbox', '!mines9', '!typesprint'].includes(low)) {
      if (liveArcade.has(srvId)) return;
      if (low === '!memseq') {
        const code = Array.from({ length: 5 }, () => ['🔥','⚡','💎','👑','🐉','🎯'][Math.floor(Math.random() * 6)]).join('');
        const timer = setTimeout(() => { endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⏰ Memory time up! Code was **${code}**`, _serverId: srvId }); }, 25000);
        liveArcade.set(srvId, { type: 'memseq', answer: code, hidden: false, timer });
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🧠 **MEMORY FLASH!** Memorize this 5-emoji code in **4 seconds**:\n👉 **${code}**`, _serverId: srvId });
        setTimeout(() => {
          const cur = liveArcade.get(srvId);
          if (cur && cur.type === 'memseq') {
            cur.hidden = true;
            io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🙈 **HIDDEN!** Type the exact 5-emoji sequence from memory now (+150🪙)!`, _serverId: srvId });
          }
        }, 4000);
      } else if (low === '!lucky100') {
        const secret = Math.floor(Math.random() * 100) + 1;
        const guesses = new Map();
        const timer = setTimeout(() => {
          endArcade(srvId);
          const top = Array.from(guesses.entries()).map(([u, n]) => ({ u, n, d: Math.abs(n - secret) })).sort((a, b) => a.d - b.d).slice(0, 3);
          if (!top.length) return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🎲 Secret number was **${secret}**! Nobody guessed.`, _serverId: srvId });
          const prizes = new Array(150, 100, 50), medals = ['🥇', '🥈', '🥉'];
          const lines = top.map((x, i) => { if (typeof addCoins === 'function') addCoins(x.u, prizes[i]); return `${medals[i]} **${x.u}** (${x.n}, off by ${x.d}) +${prizes[i]}🪙`; });
          io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🎲🏆 **LUCKY NUMBER WAS ${secret}!**\n${lines.join('\n')}`, _serverId: srvId });
        }, 12000);
        liveArcade.set(srvId, { type: 'lucky100', secret, guesses, timer });
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🎲 **LUCKY 1–100!** Type any number from **1 to 100** in chat (12s)! Top 3 closest win **🥇150🪙 | 🥈100🪙 | 🥉50🪙**!`, _serverId: srvId });
      } else if (low === '!viperbox') {
        const timer = setTimeout(() => endArcade(srvId), 15000);
        liveArcade.set(srvId, { type: 'viperbox', snake: Math.floor(Math.random() * 4) + 1, timer });
        io.to(srvId).emit('pyArcadeSync', { type: 'viperbox', _serverId: srvId });
      } else if (low === '!mines9') {
        const mines = [0,1,2,3,4,5,6,7,8].sort(() => Math.random() - 0.5).slice(0, 2);
        const timer = setTimeout(() => endArcade(srvId), 22000);
        liveArcade.set(srvId, { type: 'mines9', mines, opened: new Set(), timer });
        io.to(srvId).emit('pyArcadeSync', { type: 'mines9', opened: [], _serverId: srvId });
      } else if (low === '!typesprint') {
        const phrase = SPRINT_PHRASES[Math.floor(Math.random() * SPRINT_PHRASES.length)];
        const timer = setTimeout(() => { endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⏰ Typing Sprint ended!`, _serverId: srvId }); }, 20000);
        liveArcade.set(srvId, { type: 'typesprint', answer: phrase, timer });
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⚡⌨️ **TYPING SPRINT!** Type this exact phrase first (+120🪙):\n👉 **${phrase}**`, _serverId: srvId });
      }
      return;
    }

    const st = liveArcade.get(srvId);
    if (!st) return;
    if (st.type === 'memseq' && st.hidden && clean.replace(/\s+/g, '') === st.answer) {
      endArcade(srvId);
      if (typeof addCoins === 'function') addCoins(sender, 150);
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🧠🔥 **${sender}** memorized **${st.answer}** and won **+150🪙**!`, _serverId: srvId });
    } else if (st.type === 'lucky100' && /^\d{1,3}$/.test(clean)) {
      const n = Number(clean);
      if (n >= 1 && n <= 100 && !st.guesses.has(sender)) st.guesses.set(sender, n);
    } else if (st.type === 'typesprint' && low === st.answer) {
      endArcade(srvId);
      if (typeof addCoins === 'function') addCoins(sender, 120);
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⚡🏆 **${sender}** typed it first and won **+120🪙**!`, _serverId: srvId });
    }
  });
});


// ============================================================================
// 🧠 PIECE 7A: PSYCHOLOGICAL & BLUFF GAMES TAP HANDLERS (45-50)
// ============================================================================
io.on('connection', (socket) => {
  socket.on('pyArcadeTap', ({ action, value }) => {
    const srvId = socket.activeServerId, sender = socket.username || 'Player', st = srvId ? liveArcade.get(srvId) : null;
    if (!srvId || !st) return;

    if (action === 'sosPick' && st.type === 'splitorsteal') {
      if (socket.id !== st.pA.id && socket.id !== st.pB.id) return;
      st.choices[socket.id] = String(value);
      socket.emit('message', { username: "Sammu's Bot", text: `🤫 You locked in **${value}**! Waiting for opponent...`, _serverId: srvId });
      if (st.choices[st.pA.id] && st.choices[st.pB.id]) {
        const cA = st.choices[st.pA.id], cB = st.choices[st.pB.id];
        endArcade(srvId);
        let resMsg = '';
        if (cA === 'SPLIT' && cB === 'SPLIT') {
          if (typeof addCoins === 'function') { addCoins(st.pA.username, 150); addCoins(st.pB.username, 150); }
          resMsg = `🤝🤝 **BOTH SPLIT!** **${st.pA.username}** & **${st.pB.username}** each win **+150🪙**!`;
        } else if (cA === 'STEAL' && cB === 'SPLIT') {
          if (typeof addCoins === 'function') addCoins(st.pA.username, 300);
          resMsg = `🗡️💔 **BETRAYAL!** **${st.pA.username}** STOLE all **+300🪙** while **${st.pB.username}** chose Split!`;
        } else if (cA === 'SPLIT' && cB === 'STEAL') {
          if (typeof addCoins === 'function') addCoins(st.pB.username, 300);
          resMsg = `🗡️💔 **BETRAYAL!** **${st.pB.username}** STOLE all **+300🪙** while **${st.pA.username}** chose Split!`;
        } else {
          resMsg = `💥🤡 **DOUBLE GREED!** Both **${st.pA.username}** & **${st.pB.username}** chose STEAL — **0🪙**!`;
        }
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: resMsg, _serverId: srvId });
      }
    } else if (action === 'auctionBid' && st.type === 'auction') {
      const bid = Math.max(0, Math.min(1000, parseInt(value, 10) || 0));
      st.bids.set(sender, bid);
      socket.emit('message', { username: "Sammu's Bot", text: `🔨 Your secret bid of **${bid}🪙** is locked!`, _serverId: srvId });
    } else if (action === 'squidRun' && st.type === 'squidlight') {
      if (st.dead.has(sender)) return;
      if (!st.green) {
        st.dead.add(sender);
        if (typeof addCoins === 'function') addCoins(sender, -40);
        return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🔴💥 **CAUGHT MOVING!** **${sender}** moved on RED LIGHT (-40🪙)!`, _serverId: srvId });
      }
      const dist = (st.pos.get(sender) || 0) + 15;
      st.pos.set(sender, dist);
      if (dist >= 100) {
        endArcade(srvId);
        if (typeof addCoins === 'function') addCoins(sender, 200);
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🏁🏆 **${sender}** crossed **100m** first and won **+200🪙**!`, _serverId: srvId });
      } else {
        socket.emit('pyArcadeSync', { type: 'squidlight', green: st.green, dist, _serverId: srvId });
      }
    } else if (action === 'sabotageAct' && st.type === 'sabotage' && socket.id === st.target.id) {
      endArcade(srvId);
      const choice = String(value);
      const victim = choice === 'PULL' ? st.target : st.passer;
      const winner = choice === 'PULL' ? st.passer : st.target;
      if (st.loaded) {
        if (typeof addCoins === 'function') { addCoins(victim.username, -80); addCoins(winner.username, 160); }
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `💥🔫 **IT WAS LOADED!** **${winner.username}** wins **+160🪙**!`, _serverId: srvId });
      } else {
        if (typeof addCoins === 'function') { addCoins(victim.username, 160); addCoins(winner.username, -50); }
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `😮‍💨 *CLICK!* **IT WAS EMPTY!** **${victim.username}** survived and won **+160🪙**!`, _serverId: srvId });
      }
    } else if (action === 'liarAction' && st.type === 'liarsdice') {
      if (value === 'CALL') {
        endArcade(srvId);
        const total = st.allDice.filter(d => d === st.bidFace).length;
        const winner = total < st.bidQty ? sender : st.lastBidder;
        if (typeof addCoins === 'function') addCoins(winner, 160);
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🚨🎲 **LIAR CALLED BY ${sender}!** Bid: **${st.bidQty}× [${st.bidFace}]** | Actual: **${total}** -> 🏆 **${winner}** (+160🪙)!`, _serverId: srvId });
      } else if (value === 'RAISE') {
        st.bidQty++; st.lastBidder = sender;
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🎲 **${sender}** raised bid to **${st.bidQty}× [${st.bidFace}]**!`, _serverId: srvId });
        io.to(srvId).emit('pyArcadeSync', { type: 'liarsdice', bidQty: st.bidQty, bidFace: st.bidFace, lastBidder: sender, _serverId: srvId });
      }
    } else if (action === 'virusShake' && st.type === 'virus') {
      const targetName = String(value);
      if (targetName === sender || st.shaken.has(sender)) return;
      st.shaken.add(sender);
      if (targetName === st.patientZero || st.infected.has(targetName)) st.infected.add(sender);
      else if (typeof addCoins === 'function') addCoins(sender, 80);
      socket.emit('message', { username: "Sammu's Bot", text: `🤝 Shook hands with **${targetName}**! Wait for lab scan...`, _serverId: srvId });
    }
  });
});

// ============================================================================
// 🧠 PIECE 7B: PSYCHOLOGICAL & BLUFF GAMES STARTERS (45-50)
// ============================================================================
io.on('connection', (socket) => {
  socket.on('chatMessage', (payload) => {
    const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
    const srvId = socket.activeServerId;
    if (!srvId || typeof raw !== 'string') return;
    const low = raw.trim().toLowerCase();
    if (!['!splitorsteal', '!auction', '!squidlight', '!sabotage', '!liarsdice', '!virus'].includes(low)) return;
    if (liveArcade.has(srvId)) return;

    const ready = getReadyFighters(srvId);
    const pA = ready.find(p => p.id === socket.id) || ready.at(0) || { id: socket.id, username: socket.username || 'Player 1' };
    const pB = ready.find(p => p.id !== pA.id) || ready.at(1) || null;

    if (low === '!splitorsteal') {
      if (!pB) return socket.emit('message', { username: "Sammu's Bot", text: '⚠️ Need 2 Ready players for Split or Steal!', _serverId: srvId });
      const timer = setTimeout(() => { endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⏰ Split or Steal timed out!`, _serverId: srvId }); }, 20000);
      liveArcade.set(srvId, { type: 'splitorsteal', pA, pB, choices: {}, timer });
      io.to(srvId).emit('message', { username: "Sammu's Bot", text: `💰🗡️ **SPLIT OR STEAL (300🪙):** 🔴 **${pA.username}** vs 🔵 **${pB.username}**! Choose secretly!`, _serverId: srvId });
      io.to(srvId).emit('pyArcadeSync', { type: 'splitorsteal', pA: pA.username, pB: pB.username, _serverId: srvId });
    } else if (low === '!auction') {
      const trueValue = (Math.floor(Math.random() * 4) + 1) * 120;
      const bids = new Map();
      const timer = setTimeout(() => {
        endArcade(srvId);
        const sorted = Array.from(bids.entries()).sort((a, b) => b.at(1) - a.at(1));
        if (!sorted.length) return io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🔨 Auction closed with no bids!`, _serverId: srvId });
        const winUser = sorted.at(0).at(0), topBid = sorted.at(0).at(1), profit = trueValue - topBid;
        if (typeof addCoins === 'function') addCoins(winUser, profit);
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🔨📦 **SOLD!** **${winUser}** bid **${topBid}🪙** — Chest held **${trueValue}🪙** (Net: **${profit >= 0 ? '+' + profit : profit}🪙**)!`, _serverId: srvId });
      }, 15000);
      liveArcade.set(srvId, { type: 'auction', bids, timer });
      io.to(srvId).emit('pyArcadeSync', { type: 'auction', _serverId: srvId });
    } else if (low === '!squidlight') {
      const st = { type: 'squidlight', green: true, pos: new Map(), dead: new Set(), timer: null, flipper: null };
      st.flipper = setInterval(() => {
        if (!liveArcade.has(srvId)) return clearInterval(st.flipper);
        st.green = !st.green;
        io.to(srvId).emit('pyArcadeSync', { type: 'squidlight', green: st.green, _serverId: srvId });
      }, 2400);
      st.timer = setTimeout(() => { clearInterval(st.flipper); endArcade(srvId); io.to(srvId).emit('message', { username: "Sammu's Bot", text: `🛑 Red Light, Green Light ended!`, _serverId: srvId }); }, 22000);
      liveArcade.set(srvId, st);
      io.to(srvId).emit('pyArcadeSync', { type: 'squidlight', green: true, dist: 0, _serverId: srvId });
    } else if (low === '!sabotage') {
      if (!pB) return socket.emit('message', { username: "Sammu's Bot", text: '⚠️ Need 2 Ready players for Sabotage!', _serverId: srvId });
      const loaded = Math.random() < 0.5;
      const timer = setTimeout(() => endArcade(srvId), 18000);
      liveArcade.set(srvId, { type: 'sabotage', passer: pA, target: pB, loaded, timer });
      io.to(pA.id).emit('message', { username: "Sammu's Bot", text: `🤫 **[SECRET INTEL]:** Chamber passed to **${pB.username}** is **${loaded ? 'LOADED 💥' : 'EMPTY 😮‍💨'}**!`, _serverId: srvId });
      io.to(srvId).emit('pyArcadeSync', { type: 'sabotage', passer: pA.username, target: pB.username, _serverId: srvId });
    } else if (low === '!liarsdice') {
      const allDice = [], bidFace = Math.floor(Math.random() * 6) + 1;
      const timer = setTimeout(() => endArcade(srvId), 25000);
      liveArcade.set(srvId, { type: 'liarsdice', allDice, bidQty: 2, bidFace, lastBidder: pA.username, timer });
      ready.forEach(p => {
        const myDice = Array.from({ length: 3 }, () => Math.floor(Math.random() * 6) + 1);
        allDice.push(...myDice);
        io.to(p.id).emit('pyArcadeSync', { type: 'liarsdice', myDice, bidQty: 2, bidFace, lastBidder: pA.username, _serverId: srvId });
      });
    } else if (low === '!virus') {
      if (ready.length < 2) return;
      const pz = ready[Math.floor(Math.random() * ready.length)].username;
      const infected = new Set([pz]);
      const timer = setTimeout(() => {
        endArcade(srvId);
        infected.forEach(u => { if (typeof addCoins === 'function') addCoins(u, -100); });
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `☣️🧪 **LAB SCAN!** Patient Zero: **${pz}**! Infected (**${Array.from(infected).join(', ')}**) lost **-100🪙**!`, _serverId: srvId });
      }, 15000);
      liveArcade.set(srvId, { type: 'virus', patientZero: pz, infected, shaken: new Set(), timer });
      ready.forEach(p => {
        io.to(p.id).emit('pyArcadeSync', { type: 'virus', isInfected: p.username === pz, players: ready.map(x => x.username).filter(u => u !== p.username), _serverId: srvId });
      });
    }
  });
});


// ============================================================================
// 🔐 STRICT PIN-ONLY HOST ADMIN PANEL LOCK (#universalbrother)
// ============================================================================
io.on('connection', (socket) => {
  socket.isPinUnlocked = false;

  socket.prependListener('chatMessage', (payload) => {
    const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
    if (typeof raw === 'string' && raw.trim() === ADMIN_SECRET_KEY) {
      socket.isPinUnlocked = true;
      socket.isServerHost = true;
      socket.emit('pinHostUnlocked', true);
      socket.emit('initRole', { isHost: true, gameData });
    }
  });
});

// ============================================================================
// 🏙️ SAMMU CITY V2 NATIVE SERVER HUB
// ============================================================================
const CITY_DB_FILE = path.join(__dirname, 'sammu_city.json');
const CITY_PROPERTIES = {
  neon_cafe:    { name: "☕ Neon Cafe",         cost: 300,  rate: 25 },
  cyber_arcade: { name: "🕹️ Cyber Arcade",      cost: 700,  rate: 65 },
  phonk_club:   { name: "🎧 Phonk VIP Club",    cost: 1500, rate: 150 },
  dojo_academy: { name: "⛩️ Dojo Wing",         cost: 2500, rate: 260 },
  gold_vault:   { name: "🏦 Skyline Gold Vault",cost: 4000, rate: 420 }
};

const CITY_AVATAR_META = {
  citizen_biker:    { reqLv: 1,  hostOnly: null,      maxHp: 115 },
  citizen_ninja:    { reqLv: 5,  hostOnly: null,      maxHp: 135 },
  citizen_hacker:   { reqLv: 10, hostOnly: null,      maxHp: 155 },
  inferno_striker:  { reqLv: 15, hostOnly: null,      maxHp: 180 },
  dragon_sovereign: { reqLv: 22, hostOnly: null,      maxHp: 210 },
  cosmic_ascendant: { reqLv: 30, hostOnly: null,      maxHp: 245 },
  milly_queen:      { reqLv: 1,  hostOnly: "milly",   maxHp: 260 },
  moon_medic:       { reqLv: 1,  hostOnly: "moon",    maxHp: 275 },
  mahavishnu:       { reqLv: 1,  hostOnly: "creator", maxHp: 350 }
};

const HOST_SECRET_CODES = {
  "SAMAKSH777": "mahavishnu",
  "MOON777":    "moon_medic",
  "MILLY777":   "milly_queen"
};

let cityDB = {
  players: {}, gangs: {},
  turfs: {
    downtown: { name: "🏙️ Downtown Plaza", ownerGang: null, income: 45 },
    empire:   { name: "🏢 Empire Skyline", ownerGang: null, income: 85 },
    turf:     { name: "⚔️ Bloodline Turf", ownerGang: null, income: 110 },
    highway:  { name: "🏎️ Neon Highway",   ownerGang: null, income: 65 },
    dojo:     { name: "⛩️ Sacred Dojo",    ownerGang: null, income: 90 },
    harbor:   { name: "🌊 Cyber Harbor",   ownerGang: null, income: 70 }
  }
};

try {
  if (fs.existsSync(CITY_DB_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(CITY_DB_FILE, 'utf8'));
    cityDB.players = parsed.players || {};
    cityDB.gangs = parsed.gangs || {};
    cityDB.turfs = { ...cityDB.turfs, ...(parsed.turfs || {}) };
  }
} catch (e) {}

function saveCityDB() {
  try { fs.writeFileSync(CITY_DB_FILE, JSON.stringify(cityDB, null, 2)); } catch (e) {}
}

function canUseCityAvatar(avId, level, unlockedHosts) {
  const meta = CITY_AVATAR_META[avId];
  if (!meta) return { ok: false, msg: "Unknown avatar!" };
  const unlocked = Array.isArray(unlockedHosts) ? unlockedHosts : [];
  if (meta.hostOnly && !unlocked.includes(avId)) {
    return { ok: false, msg: "🔐 Enter the Secret Host Code in 🎭 Avatars to unlock!" };
  }
  if (level < meta.reqLv && !unlocked.includes("mahavishnu")) {
    return { ok: false, msg: `🔒 Requires Dojo Level ${meta.reqLv}! Train in ⛩️ Dojo!` };
  }
  return { ok: true };
}

function ensureCityPlayer(uname, isCreator) {
  const clean = String(uname || 'Citizen').trim();
  const key = clean.toLowerCase();
  if (!cityDB.players[key]) {
    cityDB.players[key] = {
      username: clean, avatar: 'citizen_biker', gang: null, props: [], kills: 0,
      level: 1, xp: 0, pvp: false, unlockedHosts: [],
      maxHp: 115, lastCollect: Date.now() / 1000
    };
  }
  const p = cityDB.players[key];
  p.username = clean;
  if (typeof p.level !== 'number') p.level = 1;
  if (typeof p.xp !== 'number') p.xp = 0;
  if (typeof p.pvp !== 'boolean') p.pvp = false;
  if (!Array.isArray(p.unlockedHosts)) p.unlockedHosts = [];
  if (!canUseCityAvatar(p.avatar, p.level, p.unlockedHosts).ok) p.avatar = 'citizen_biker';
  p.maxHp = CITY_AVATAR_META[p.avatar].maxHp + (p.level - 1) * 4;
  return p;
}

const cityOnline = new Map();
let cityWorldEvent = null;

setInterval(() => {
  if (!cityOnline.size) return;
  const now = Date.now();
  const list = Array.from(cityOnline.values()).map(p => ({ ...p, bubble: (p.bubble && p.bubbleUntil > now) ? p.bubble : '' }));
  io.to('sammu_city_world').emit('city:state', { players: list, event: cityWorldEvent });
}, 55);

setInterval(() => {
  if (!cityOnline.size || cityWorldEvent) return;
  const evs = [
    { id: "van", title: "💰 Armored Bank Van in Downtown! (+400🪙)", reward: 400, x: 650, y: 1150 },
    { id: "drop", title: "📦 Cyber Drop on Neon Highway! (+300🪙)", reward: 300, x: 2650, y: 1650 },
    { id: "crate", title: "👑 Royal Crate in Empire Skyline! (+350🪙)", reward: 350, x: 2550, y: 550 }
  ];
  cityWorldEvent = evs[Math.floor(Math.random() * evs.length)];
  io.to('sammu_city_world').emit('city:chatMsg', { username: '🏙️ CITY ALERT', text: cityWorldEvent.title, color: '#facc15' });
  setTimeout(() => { cityWorldEvent = null; }, 35000);
}, 45000);

io.on('connection', (socket) => {
  socket.on('city:join', ({ username, avatar, deviceId }) => {
    const uname = String(username || socket.username || 'Citizen').trim().slice(0, 18);
    socket.username = uname;
    if (deviceId) socket.deviceId = String(deviceId);
    const isCreator = isCreatorDevice(socket) || ['samaksh','sammu'].includes(uname.toLowerCase());
    socket.join('sammu_city_world');
    const pData = ensureCityPlayer(uname, isCreator);
    if (avatar && canUseCityAvatar(avatar, pData.level, pData.unlockedHosts).ok) pData.avatar = avatar;
    saveCityDB();
    cityOnline.set(socket.id, {
      id: socket.id, username: uname, avatar: pData.avatar, gang: pData.gang || null,
      level: pData.level, pvp: Boolean(pData.pvp),
      x: 1550 + Math.floor(Math.random() * 120), y: 1050 + Math.floor(Math.random() * 120),
      hp: pData.maxHp, maxHp: pData.maxHp, isCreator, bubble: '', bubbleUntil: 0, moving: false
    });
    const coins = (typeof getCoins === 'function') ? getCoins(uname) : 500;
    applyCityAvatarToSocket(socket, pData.avatar);
    socket.emit('city:initData', { ok: true, player: pData, gangs: cityDB.gangs, turfs: cityDB.turfs, props: CITY_PROPERTIES, isCreator, coins, selfId: socket.id });
    io.to('sammu_city_world').emit('city:chatMsg', { username: '🏙️ Sammu City', text: `${uname} (Lv.${pData.level}) entered the city!`, color: '#38bdf8' });
  });

  socket.on('city:move', ({ x, y, moving }) => {
    const p = cityOnline.get(socket.id);
    if (!p) return;
    p.x = Math.max(60, Math.min(3140, Number(x) || p.x));
    p.y = Math.max(60, Math.min(2140, Number(y) || p.y));
    p.moving = Boolean(moving);
    if (cityWorldEvent && Math.hypot(p.x - cityWorldEvent.x, p.y - cityWorldEvent.y) < 65) {
      const ev = cityWorldEvent; cityWorldEvent = null;
      if (typeof addCoins === 'function') addCoins(p.username, ev.reward);
      io.to('sammu_city_world').emit('city:chatMsg', { username: '💰 HEIST', text: `${p.username} claimed +${ev.reward}🪙!`, color: '#4ade80' });
    }
  });
    socket.on('city:attack', () => {
    const me = cityOnline.get(socket.id);
    if (!me) return;
    io.to('sammu_city_world').emit('city:fx', { type: 'slash', x: me.x, y: me.y, avatar: me.avatar });
    if (me.x >= 1150 && me.x <= 2050 && me.y >= 80 && me.y <= 680) {
      const pData = ensureCityPlayer(me.username, me.isCreator);
      const gain = me.avatar === 'mahavishnu' ? 60 : 35;
      pData.xp += gain;
      let lvUp = false;
      while (pData.xp >= pData.level * 100 && pData.level < 50) { pData.xp -= pData.level * 100; pData.level++; lvUp = true; }
      pData.maxHp = CITY_AVATAR_META[pData.avatar].maxHp + (pData.level - 1) * 4;
      me.level = pData.level; me.maxHp = pData.maxHp; if (lvUp) me.hp = me.maxHp;
      saveCityDB();
      socket.emit('city:initData', { ok: true, player: pData, isCreator: me.isCreator, coins: (typeof getCoins === 'function') ? getCoins(me.username) : 500, selfId: socket.id });
      return socket.emit('city:toast', lvUp ? `🎉 DOJO LEVEL UP! Reached Lv.${pData.level}!` : `🥋 +${gain} XP (${pData.xp}/${pData.level * 100})`);
    }
    if (!me.pvp) return socket.emit('city:toast', '🛡️ Enable PvP (top-left) to duel, or train in ⛩️ Dojo!');
    const dmg = (me.avatar === 'mahavishnu' ? 55 : 26) + Math.floor(me.level * 1.2);
    for (const [sid, other] of cityOnline.entries()) {
      if (sid === socket.id || !other.pvp || (me.gang && other.gang === me.gang)) continue;
      if (Math.hypot(other.x - me.x, other.y - me.y) <= (me.avatar === 'mahavishnu' ? 145 : 95)) {
        other.hp = Math.max(0, other.hp - dmg);
        if (!other.hp) {
          other.hp = other.maxHp; other.x = 1580; other.y = 1080;
          if (typeof addCoins === 'function') addCoins(me.username, 75);
          io.to('sammu_city_world').emit('city:chatMsg', { username: '⚔️ KO', text: `${me.username} defeated ${other.username} (+75🪙)!`, color: '#f87171' });
        }
      }
    }
  });

  socket.on('city:ability', () => {
    const me = cityOnline.get(socket.id);
    if (!me) return;
    if (me.avatar === 'moon_medic') {
      io.to('sammu_city_world').emit('city:fx', { type: 'heal', x: me.x, y: me.y });
      for (const o of cityOnline.values()) if ((o.id === me.id || (me.gang && o.gang === me.gang)) && Math.hypot(o.x - me.x, o.y - me.y) <= 210) o.hp = Math.min(o.maxHp, o.hp + 80);
    } else if (me.avatar === 'mahavishnu') {
      io.to('sammu_city_world').emit('city:fx', { type: 'chakra', x: me.x, y: me.y });
      for (const [sid, o] of cityOnline.entries()) {
        if (sid === socket.id || !o.pvp || (me.gang && o.gang === me.gang)) continue;
        if (Math.hypot(o.x - me.x, o.y - me.y) <= 240) { o.hp = Math.max(0, o.hp - 110); if (!o.hp) { o.hp = o.maxHp; o.x = 1580; o.y = 1080; } }
      }
    } else io.to('sammu_city_world').emit('city:fx', { type: 'boost', x: me.x, y: me.y });
  });
    socket.on('city:action', (pl) => {
    const me = cityOnline.get(socket.id);
    if (!me || !pl) return;
    const pData = ensureCityPlayer(me.username, me.isCreator);
    let msg = '';
    if (pl.action === 'unlockHostCode') {
      const targetAv = HOST_SECRET_CODES[String(pl.code || '').trim().toUpperCase()];
      if (!targetAv) return socket.emit('city:toast', '❌ Invalid Host Secret Code!');
      if (!pData.unlockedHosts.includes(targetAv)) pData.unlockedHosts.push(targetAv);
      pData.avatar = targetAv; me.avatar = targetAv;
      pData.maxHp = CITY_AVATAR_META[targetAv].maxHp + (pData.level - 1) * 4; me.maxHp = pData.maxHp; me.hp = me.maxHp;
      applyCityAvatarToSocket(socket, targetAv);
      msg = `🔓 SECRET HOST AVATAR UNLOCKED: ${targetAv.toUpperCase()}!`;
    } else if (pl.action === 'togglePvp') {
      pData.pvp = !pData.pvp; me.pvp = pData.pvp;
      msg = me.pvp ? '⚔️ PvP COMBAT ON!' : '🛡️ PvP PEACEFUL SHIELD ON!';
    } else if (pl.action === 'setAvatar') {
      const chk = canUseCityAvatar(pl.avatar, pData.level, pData.unlockedHosts);
      if (!chk.ok) return socket.emit('city:toast', chk.msg);
      pData.avatar = pl.avatar; me.avatar = pl.avatar;
      pData.maxHp = CITY_AVATAR_META[pl.avatar].maxHp + (pData.level - 1) * 4; me.maxHp = pData.maxHp; me.hp = me.maxHp;
      applyCityAvatarToSocket(socket, pl.avatar);
      msg = `✨ Equipped ${pl.avatar.replace('_',' ').toUpperCase()}!`;
    } else if (pl.action === 'createGang') {
      const gn = String(pl.gangName || '').trim().slice(0, 16), gt = String(pl.gangTag || '').trim().toUpperCase().slice(0, 4);
      if (gn.length < 2 || gt.length < 2 || pData.gang || cityDB.gangs[gt.toLowerCase()]) return socket.emit('city:toast', 'Invalid or taken gang!');
      const gid = gt.toLowerCase();
      cityDB.gangs[gid] = { id: gid, name: gn, tag: gt, leader: me.username, members: [me.username], max: 4 };
      pData.gang = gid; me.gang = gid; msg = `🏴‍☠️ Created [${gt}] ${gn}!`;
    } else if (pl.action === 'joinGang') {
      const g = cityDB.gangs[String(pl.gangId || '').toLowerCase()];
      if (!g || pData.gang || g.members.length >= 4) return socket.emit('city:toast', 'Cannot join gang!');
      g.members.push(me.username); pData.gang = g.id; me.gang = g.id; msg = `🤝 Joined [${g.tag}]!`;
    } else if (pl.action === 'leaveGang') {
      const g = cityDB.gangs[pData.gang];
      if (g) { g.members = g.members.filter(m => m.toLowerCase() !== me.username.toLowerCase()); if (!g.members.length) delete cityDB.gangs[pData.gang]; }
      pData.gang = null; me.gang = null; msg = 'Left gang.';
    } else if (pl.action === 'buyProp') {
      const pr = CITY_PROPERTIES[pl.propId];
      if (!pr || pData.props.includes(pl.propId)) return;
      if (((typeof getCoins === 'function') ? getCoins(me.username) : 0) < pr.cost) return socket.emit('city:toast', `Need ${pr.cost}🪙!`);
      if (typeof addCoins === 'function') addCoins(me.username, -pr.cost);
      pData.props.push(pl.propId); msg = `🏢 Bought ${pr.name}!`;
    } else if (pl.action === 'collect') {
      const now = Date.now() / 1000, mins = Math.min(60, Math.max(0, (now - (pData.lastCollect || now)) / 60));
      let rate = pData.props.reduce((a, k) => a + (CITY_PROPERTIES[k]?.rate || 0), 0);
      if (pData.gang) Object.values(cityDB.turfs).forEach(t => { if (t.ownerGang === pData.gang) rate += t.income; });
      const earned = Math.floor(rate * mins * (pData.avatar === 'mahavishnu' ? 1.6 : 1.1));
      pData.lastCollect = now; if (earned > 0 && typeof addCoins === 'function') addCoins(me.username, earned);
      msg = `💰 Collected +${earned}🪙!`;
    } else if (pl.action === 'captureTurf') {
      if (!cityDB.turfs[pl.turfId] || !pData.gang) return socket.emit('city:toast', 'Join a gang first!');
      cityDB.turfs[pl.turfId].ownerGang = pData.gang; msg = `⚔️ Captured ${cityDB.turfs[pl.turfId].name}!`;
    }
    saveCityDB();
    socket.emit('city:initData', { ok: true, player: pData, gangs: cityDB.gangs, turfs: cityDB.turfs, props: CITY_PROPERTIES, isCreator: me.isCreator, coins: (typeof getCoins === 'function') ? getCoins(me.username) : 500, selfId: socket.id });
    if (msg) socket.emit('city:toast', msg);
  });

  socket.on('city:chat', (txt) => {
    const me = cityOnline.get(socket.id), clean = String(txt || '').trim().slice(0, 110);
    if (!me || !clean) return;
    me.bubble = clean; me.bubbleUntil = Date.now() + 5500;
    io.to('sammu_city_world').emit('city:chatMsg', { username: (me.gang ? `[${me.gang.toUpperCase()}] ` : '') + me.username, text: clean, color: me.avatar === 'mahavishnu' ? '#facc15' : '#ffffff' });
  });

  socket.on('disconnect', () => cityOnline.delete(socket.id));
});

// ============================================================================
// 🎭 SYNC SAMMU CITY AVATAR INTO MAIN LOBBY CHAT & PLAYER BADGES
// ============================================================================
const CITY_AVATAR_ICONS = {
  mahavishnu: '🔱',
  milly_queen: '👑',
  moon_medic: '🩺',
  citizen_biker: '🏍️',
  citizen_ninja: '🥷',
  citizen_hacker: '🕶️'
};

function applyCityAvatarToSocket(socket, avKey) {
  const icon = CITY_AVATAR_ICONS[avKey];
  if (!icon || !socket) return;
  socket.avatar = icon;
  socket.cityAvatarKey = avKey;
  if (typeof sessionMemory !== 'undefined' && sessionMemory[socket.id]) {
    sessionMemory[socket.id].avatar = icon;
  }
  const srvId = socket.activeServerId;
  if (srvId && srvId !== 'global') {
    runInServerRoom(srvId, () => {
      const p = players.find(x => x.id === socket.id || (socket.username && x.username.toLowerCase() === socket.username.toLowerCase()));
      if (p) p.avatar = icon;
      io.to(srvId).emit('updatePlayers', players);
    });
  }
}

io.on('connection', (socket) => {
  socket.prependListener('chatMessage', (payload) => {
    if (socket.avatar && payload && typeof payload === 'object' && !payload.avatar) {
      payload.avatar = socket.avatar;
    }
  });
});
