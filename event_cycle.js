
const path = require('path');



const fs = require('fs');
try {
  const extra = JSON.parse(fs.readFileSync('offline_extra_banks.json', 'utf8'));
  if (Array.isArray(extra.words)) extra.words.forEach(w => { if (!IMPOSTER_WORDS.includes(w)) IMPOSTER_WORDS.push(w); });
  if (Array.isArray(extra.minis)) extra.minis.forEach(m => MINI_GAMES_50.push(m));
} catch (e) {}
if (Array.isArray(global.AI_IMPOSTER_BANK)) {
  global.AI_IMPOSTER_BANK.forEach(w => { if (!IMPOSTER_WORDS.includes(w)) IMPOSTER_WORDS.push(w); });
}

const _USED_FILE = path.join(__dirname, 'used_words_state.json');
let _usedState = {};
try { if (fs.existsSync(_USED_FILE)) _usedState = JSON.parse(fs.readFileSync(_USED_FILE, 'utf8')); } catch (e) {}
function drawNoRepeat(key, pool) {
    if (!Array.isArray(pool) || pool.length === 0) return null;
    if (!Array.isArray(_usedState[key])) _usedState[key] = [];
    const usedSet = new Set(_usedState[key]);
    let remaining = pool.filter(item => !usedSet.has(item));
    if (remaining.length === 0) {
        _usedState[key] = [];
        remaining = [...pool];
    }
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    _usedState[key].push(pick);
    try { fs.writeFileSync(_USED_FILE, JSON.stringify(_usedState)); } catch (e) {}
    return pick;
}

function initEventCycle(app, io) {
    const SCORE_FILE = path.join(__dirname, 'event_cycle_scores.json');
    let allTimeScores = {};
    try { if (fs.existsSync(SCORE_FILE)) allTimeScores = JSON.parse(fs.readFileSync(SCORE_FILE, 'utf8')); } catch (e) {}

    function saveScores() {
        try { fs.writeFileSync(SCORE_FILE, JSON.stringify(allTimeScores, null, 2)); } catch (e) {}
    }

    const EMOJIS = ['🐉','⚡','👑','🔥','💎','🥷','🎯','🦁','🛸','🍀','🎃','🦊','🚀','⚔️','🌊','❄️','🍕','🎮','🏆','👻'];
    const IMPOSTER_WORDS = ['PIZZA', 'MINECRAFT', 'CRICKET', 'NARUTO', 'IPHONE', 'GHOST', 'DIAMOND', 'BIRYANI', 'ZOMBIE', 'PIANO', 'ASTRONAUT', 'SHARK', 'CHOCOLATE', 'VAMPIRE', 'SUPERHERO', 'VOLCANO', 'DRAGON', 'SUBMARINE', 'HOSPITAL', 'YOUTUBE', 'SAMOSA', 'MANGO', 'BURGER', 'GOKU', 'LUFFY', 'BATMAN', 'TITANIC', 'TAJ MAHAL', 'DUBAI', 'ELEPHANT', 'TIGER', 'PENGUIN', 'GUITAR', 'HELICOPTER', 'PANI PURI', 'JALEBI', 'MOMOS', 'MAGGI', 'CHAI', 'LASSI', 'PANEER', 'DOSA', 'IDLI', 'GULAB JAMUN', 'RASGULLA', 'KULFI', 'ICE CREAM', 'COFFEE', 'POPCORN', 'SANDWICH', 'NOODLES', 'SUSHI', 'TACO', 'DONUT', 'WATERMELON', 'PINEAPPLE', 'STRAWBERRY', 'BANANA', 'COCONUT', 'AVOCADO', 'SPIDERMAN', 'IRON MAN', 'THOR', 'HULK', 'JOKER', 'SUPERMAN', 'DEADPOOL', 'THANOS', 'HARRY POTTER', 'DORAEMON', 'SHINCHAN', 'POKEMON', 'PIKACHU', 'CHARIZARD', 'ITACHI', 'SASUKE', 'KAKASHI', 'GOJO', 'SUKUNA', 'ZORO', 'TANJIRO', 'NEZUKO', 'EREN', 'LEVI', 'SAITAMA', 'DEATH NOTE', 'SOLO LEVELING', 'DEMON SLAYER', 'ONE PIECE', 'AVENGERS', 'FREE FIRE', 'PUBG', 'BGMI', 'GTA V', 'ROBLOX', 'VALORANT', 'FORTNITE', 'CHESS', 'LUDO', 'CARROM', 'FOOTBALL', 'BASKETBALL', 'BADMINTON', 'TENNIS', 'KABADDI', 'OLYMPICS', 'WORLD CUP', 'VIRAT KOHLI', 'MS DHONI', 'ROHIT SHARMA', 'MESSI', 'RONALDO', 'INSTAGRAM', 'WHATSAPP', 'SNAPCHAT', 'DISCORD', 'NETFLIX', 'SPOTIFY', 'GOOGLE', 'CHATGPT', 'PLAYSTATION', 'XBOX', 'LAPTOP', 'HEADPHONES', 'SMARTWATCH', 'DRONE', 'CAMERA', 'TELESCOPE', 'MICROSCOPE', 'ROBOT', 'ROCKET', 'SATELLITE', 'BLACK HOLE', 'MOON', 'SUN', 'MARS', 'SATURN', 'RAINBOW', 'LIGHTNING', 'TORNADO', 'EARTHQUAKE', 'TSUNAMI', 'WATERFALL', 'DESERT', 'JUNGLE', 'ISLAND', 'GLACIER', 'CAVE', 'PYRAMID', 'EIFFEL TOWER', 'STATUE OF LIBERTY', 'GREAT WALL', 'BURJ KHALIFA', 'MUMBAI', 'DELHI', 'TOKYO', 'PARIS', 'LONDON', 'NEW YORK', 'SPACE STATION', 'LION', 'CHEETAH', 'GORILLA', 'PANDA', 'KOALA', 'KANGAROO', 'DOLPHIN', 'WHALE', 'OCTOPUS', 'CROCODILE', 'DINOSAUR', 'T-REX', 'UNICORN', 'PHOENIX', 'WEREWOLF', 'NINJA', 'SAMURAI', 'PIRATE', 'COWBOY', 'DETECTIVE', 'SCIENTIST', 'DOCTOR', 'PILOT', 'CHEF', 'MAGICIAN', 'CLOWN', 'KING', 'QUEEN', 'PRINCE', 'PHARAOH', 'CASTLE', 'PRISON', 'SCHOOL', 'LIBRARY', 'MUSEUM', 'STADIUM', 'AIRPORT', 'RAILWAY STATION', 'CINEMA', 'AMUSEMENT PARK', 'ROLLER COASTER', 'FERRIS WHEEL', 'CIRCUS', 'CARNIVAL', 'WEDDING', 'BIRTHDAY', 'DIWALI', 'HOLI', 'HALLOWEEN', 'CHRISTMAS', 'TREASURE', 'CROWN', 'SWORD', 'SHIELD', 'LASER', 'TIME MACHINE', 'INVISIBILITY', 'TELEPORTATION', 'GRAVITY', 'MAGNET', 'BATTERY', 'MIRROR', 'COMPASS', 'HOURGLASS', 'PARACHUTE', 'HOT AIR BALLOON', 'MONSTER TRUCK', 'SPORTS CAR', 'BULLET TRAIN', 'CRUISE SHIP', 'SKATEBOARD', 'SURFBOARD', 'BICYCLE', 'MOTORCYCLE', 'AMBULANCE', 'FIRE TRUCK', 'POLICE CAR', 'TRACTOR', 'BULLDOZER', 'EXCAVATOR', 'BACKPACK', 'SUNGLASSES', 'UMBRELLA', 'PERFUME', 'WALLET', 'PASSPORT', 'TROPHY', 'MEDAL', 'DIAMOND RING', 'GOLD COIN'];
    const DRAW_PROMPTS = [
        "🐉 Fire Breathing Dragon", "🍕 Flying Pepperoni Pizza", "👽 Alien Eating Samosa",
        "👑 Golden King Crown", "🤖 Dancing Robot", "🐱 Ninja Cat with Sword",
        "🚀 Rocket to Mars", "👻 Cute Ghost with Sunglasses", "🦈 Shark Surfing",
        "🏰 Haunted Castle", "⚡ Pikachu Lightning", "🍔 Monster Burger"
    ];

    const cycles = new Map();

    app.use((req, res, next) => {
        const _s = res.send;
        res.send = function(b) {
            if (typeof b === 'string' && b.includes('<script>(function(){const t=setInterval(()=>{if(typeof socket==="undefined"||window._unscrambleUiFixed)return;window._unscrambleUiFixed=true;clearInterval(t);socket.on("ecHudState",(d)=>{if(!d||d.phase!=="unscramble")return;if(d._serverId&&window.selectedServerId&&d._serverId!==window.selectedServerId)return;const titleEl=Array.from(document.querySelectorAll("div,span")).find(el=>el.children.length===0&&/5-EMOJI BLITZ|WORD UNSCRAMBLE|CURRENT SEQUENCE/i.test(el.textContent||""));if(titleEl){titleEl.textContent="🔤 WORD UNSCRAMBLE BLITZ";const box=titleEl.nextElementSibling;if(box){box.style.display="block";box.textContent=d.conqueror?("🏆 Solved by "+d.conqueror+"!"):(d.seq||"⏳ Loading...");}}});},400);})();</script></body>')) {
                b = b.replace('</body>', '<style>#ecDrawModal,[id*="ecDraw"]{position:fixed!important;top:65px!important;right:10px!important;left:auto!important;bottom:auto!important;inset:auto!important;width:245px!important;max-height:55vh!important;overflow-y:auto!important;background:rgba(15,23,42,0.95)!important;border-radius:16px!important;pointer-events:auto!important;z-index:99990!important;}</style></body>');
            }
            return _s.call(this, b);
        };
        next();
    });


    function getRoomSockets(srvId) {
        const room = io.sockets.adapter.rooms.get(srvId) || new Set();
        const list = [];
        for (const sid of room) {
            const s = io.sockets.sockets.get(sid);
            if (s && s.username) list.push({ id: sid, username: s.username });
        }
        return list;
    }

    function addCyclePoints(srvId, username, pts) {
        if (!username) return;
        const st = cycles.get(srvId);
        if (st) st.hourly[username] = (st.hourly[username] || 0) + pts;
        allTimeScores[username] = (allTimeScores[username] || 0) + pts;
        saveScores();
    }

    function getLeaderboardData(srvId) {
        const st = cycles.get(srvId);
        const hourly = st ? Object.entries(st.hourly).sort((a, b) => b[1] - a[1]).slice(0, 5) : [];
        const allTime = Object.entries(allTimeScores).sort((a, b) => b[1] - a[1]).slice(0, 5);
        return { hourly, allTime };
    }

    function clearTimers(st) {
        if (st.phaseTimer) clearTimeout(st.phaseTimer);
        if (st.subTimer) clearTimeout(st.subTimer);
        st.phaseTimer = null;
        st.subTimer = null;
    }

    function syncHud(srvId) {
        const st = cycles.get(srvId);
        if (!st) return;
        io.to(srvId).emit('ecHudState', {
            active: st.active,
            phase: st.phase,
            phaseEndsAt: st.phaseEndsAt || 0,
            seq: st.emojiAns || '',
            conqueror: st.lastConqueror || '',
            subText: st.subText || '',
            _serverId: srvId
        });
    }

    // --- PHASE 1: 10 MIN 5-EMOJI SPEED BLITZ ---
    function startEmojiBlitz(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.active) return;
        clearTimers(st);
        st.phase = 'emoji';
        st.hourly = {};
        st.lastConqueror = '';
        st.phaseEndsAt = Date.now() + 10 * 60 * 1000;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const dropNextEmoji = () => {
            const cur = cycles.get(srvId);
            if (!cur || !cur.active || cur.phase !== 'emoji') return;
            cur.lastConqueror = '';
            cur.emojiAns = [...EMOJIS].sort(() => Math.random() - 0.5).slice(0, 5).join('');
            cur.subText = 'Type these 5 emojis in chat (+1 pt)';
            syncHud(srvId);
        };
        st.dropNextEmoji = dropNextEmoji;
        dropNextEmoji();
        st.phaseTimer = setTimeout(() => startUnscramblePhase(srvId), 10 * 60 * 1000);
    }

    // --- PHASE 2: 30 MIN WORD UNSCRAMBLE ---
    function startUnscramblePhase(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.active) return;
        clearTimers(st);
        st.phase = 'unscramble';
        st.emojiAns = '';
        st.lastConqueror = '';
        st.phaseEndsAt = Date.now() + 10 * 60 * 1000;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const words = (Array.isArray(global.EXTRA_SCRAMBLE_WORDS) && global.EXTRA_SCRAMBLE_WORDS.length)
            ? global.EXTRA_SCRAMBLE_WORDS
            : ['DRAGON','GALAXY','ROCKET','PLANET','NINJA','TROPHY','THUNDER','DIAMOND','VICTORY','ARENA','SAMURAI','PHOENIX','PIKACHU','NARUTO','BIRYANI'];

        const dropNextScramble = () => {
            const cur = cycles.get(srvId);
            if (!cur || !cur.active || cur.phase !== 'unscramble') return;
            cur.lastConqueror = '';
            const word = drawNoRepeat('scr_' + srvId, words);
            let mixed = word.split('').sort(() => Math.random() - 0.5).join('');
            if (mixed === word) mixed = word.split('').reverse().join('');
            cur.scrambleAns = word;
            cur.emojiAns = mixed.split('').join(' ');
            cur.currentDisplay = mixed.split('').join(' ');
            cur.subText = `${word.length} Letters • Type answer in chat (+2 pts)`;
            syncHud(srvId);
        };
        st.dropNextScramble = dropNextScramble;
        dropNextScramble();
        st.phaseTimer = setTimeout(() => startQuickDrawPhase(srvId), 10 * 60 * 1000);
    }


    // --- PHASE 3: 10 MIN QUICK DRAW (5 ROUNDS x 2 MIN) ---
    function startQuickDrawPhase(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.active) return;
        clearTimers(st);
        st.phase = 'draw';
        st.drawRound = 0;
        st.phaseEndsAt = Date.now() + 10 * 60 * 1000;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const nextDrawRound = () => {
            const cur = cycles.get(srvId);
            if (!cur || !cur.active || cur.phase !== 'draw') return;
            cur.drawRound++;
            if (cur.drawRound > 5) return startChillPhase(srvId);

            const prompt = drawNoRepeat('draw_' + srvId, DRAW_PROMPTS);
            cur.drawData = { prompt, submissions: new Map(), votes: new Map(), voting: false };
            cur.subText = `Round ${cur.drawRound}/5: Draw ${prompt}`;
            syncHud(srvId);
            io.to(srvId).emit('ecDrawStart', { round: cur.drawRound, prompt, _serverId: srvId });

            cur.subTimer = setTimeout(() => {
                const live = cycles.get(srvId);
                if (!live || !live.drawData) return;
                live.drawData.voting = true;
                const entries = Array.from(live.drawData.submissions.entries()).map(([id, obj]) => ({ id, username: obj.username, image: obj.image }));
                if (entries.length === 0) {
                    io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });
                    live.subTimer = setTimeout(nextDrawRound, 4000);
                    return;
                }
                live.subText = `Round ${live.drawRound}/5: Vote Best Drawing!`;
                syncHud(srvId);
                io.to(srvId).emit('ecDrawVote', { prompt: live.drawData.prompt, entries, _serverId: srvId });
                live.subTimer = setTimeout(() => {
                    const endSt = cycles.get(srvId);
                    if (!endSt || !endSt.drawData) return;
                    const tally = {};
                    for (const vid of endSt.drawData.votes.values()) tally[vid] = (tally[vid] || 0) + 1;
                    let winEntry = entries[0], maxV = -1;
                    entries.forEach(e => { const v = tally[e.id] || 0; if (v > maxV) { maxV = v; winEntry = e; } });
                    addCyclePoints(srvId, winEntry.username, 3);
                    io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });
                    io.to(srvId).emit('message', {
                        username: "Sammu's Bot",
                        text: `🏆🎨 **DRAW ROUND ${endSt.drawRound} WINNER:** **${winEntry.username}** (+3 pts)!`,
                        _serverId: srvId
                    });
                    endSt.drawData = null;
                    endSt.subTimer = setTimeout(nextDrawRound, 8000);
                }, 45000);
            }, 60000);
        };
        st.nextDrawRound = nextDrawRound;
        nextDrawRound();
    }

    // --- PHASE 4: 10 MIN CHILL & CHAT COMMANDS BREAK ---
    function startChillPhase(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.active) return;
        clearTimers(st);
        st.phase = 'chill';
        st.phaseEndsAt = Date.now() + 10 * 60 * 1000;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const hTop = Object.entries(st.hourly).sort((a, b) => b[1] - a[1]);
        const champ = hTop.length ? `${hTop[0][0]} (${hTop[0][1]} pts)` : 'None';
        st.subText = `👑 Hourly Champ: ${champ} • Chill & Chat!`;
        syncHud(srvId);
        io.to(srvId).emit('message', {
            username: "Sammu's Bot",
            text: `☕🎉 **10-MIN CHILL BREAK!** 👑 Hourly Champ: **${champ}**! Try \`!quiz\`, \`!anime\`, \`!task\`, or \`!shayari\`!`,
            _serverId: srvId
        });
        st.phaseTimer = setTimeout(() => startMiniGameFrenzy(srvId), 10 * 60 * 1000);
    }

    // --- PHASE 5: 3 MIN CLASSIC MINI-GAME FRENZY ---
    function startMiniGameFrenzy(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.active) return;
        clearTimers(st);
        st.phase = 'minigames';
        st.phaseEndsAt = Date.now() + 3 * 60 * 1000;
        st.subText = 'Rapid-fire classic mini-games!';
        syncHud(srvId);
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });
        io.to(srvId).emit('message', {
            username: "Sammu's Bot",
            text: `🎮🔥 **3-MIN MINI-GAME FRENZY!** Classic games firing now!`,
            _serverId: srvId
        });

        const triggerRandomMiniGame = () => {
            const cur = cycles.get(srvId);
            if (!cur || !cur.active || cur.phase !== 'minigames') return;
            const players = getRoomSockets(srvId);
            if (players.length >= 2) {
                const pick = players[Math.floor(Math.random() * players.length)];
                const s = io.sockets.sockets.get(pick.id);
                const cmds = ['!royale', '!mafia', '!cricket', '!dragon', '!russian', '!colorflash', '!viperbox'];
                if (s) s.onevent({ type: 2, nsp: '/', data: ['chatMessage', cmds[Math.floor(Math.random() * cmds.length)]] });
            }
            cur.subTimer = setTimeout(triggerRandomMiniGame, 35000);
        };
        triggerRandomMiniGame();
        st.phaseTimer = setTimeout(() => startEmojiBlitz(srvId), 3 * 60 * 1000);
    }

    function ensureCycleRunning(srvId) {
        if (!srvId) return;
        let st = cycles.get(srvId);
        if (!st) {
            st = { active: false, phase: 'idle', hourly: {}, emojiAns: '', lastConqueror: '', subText: '', phaseEndsAt: 0, impData: null, drawData: null, drawRound: 0 };
            cycles.set(srvId, st);
        }
        if (st.active) {
            syncHud(srvId);
            return;
        }
        st.active = true;
        startEmojiBlitz(srvId);
    }

    io.on('connection', (socket) => {
        socket.on('ecGetState', () => {
            const srvId = socket.activeServerId;
            if (srvId) ensureCycleRunning(srvId);
        });

        socket.on('ecGetLeaderboard', () => {
            socket.emit('ecLeaderboardData', getLeaderboardData(socket.activeServerId));
        });

        socket.on('ecControl', (cmd) => {
            const srvId = socket.activeServerId;
            if (!srvId) return;
            const st = cycles.get(srvId);
            if (cmd === 'start') ensureCycleRunning(srvId);
            else if (cmd === 'skip' && st && st.active) {
                if (st.phase === 'emoji') return startUnscramblePhase(srvId);
                if (st.phase === 'unscramble') return startQuickDrawPhase(srvId);
                if (st.phase === 'draw') return startChillPhase(srvId);
                if (st.phase === 'chill') return startMiniGameFrenzy(srvId);
                return startEmojiBlitz(srvId);
            }
        });

        socket.on('joinRoom', () => {
            const srvId = socket.activeServerId;
            if (!srvId) return;
            setTimeout(() => {
                ensureCycleRunning(srvId);
                
            }, 600);
        });

        socket.on('ecImpVote', (targetId) => {
            const st = cycles.get(socket.activeServerId);
            if (!st || !st.impData || st.impData.votes.has(socket.id)) return;
            st.impData.votes.set(socket.id, targetId);
            if (st.impData.votes.size >= st.impData.total) finishImposterRound(socket.activeServerId);
        });

        socket.on('ecDrawSubmit', (img) => {
            const st = cycles.get(socket.activeServerId);
            if (!st || !st.drawData || st.drawData.voting || typeof img !== 'string') return;
            st.drawData.submissions.set(socket.id, { username: socket.username || 'Artist', image: img });
        });

        socket.on('ecDrawVoteCast', (entryId) => {
            const st = cycles.get(socket.activeServerId);
            if (!st || !st.drawData || !st.drawData.voting || st.drawData.votes.has(socket.id)) return;
            st.drawData.votes.set(socket.id, entryId);
        });

        socket.on('chatMessage', (payload) => {
            const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
            const srvId = socket.activeServerId;
            if (!srvId || typeof raw !== 'string') return;
            const clean = raw.trim(), sender = socket.username || 'Player';
            const st = cycles.get(srvId);

            if (st && st.active && st.phase === 'emoji' && st.emojiAns && clean.replace(/\s+/g, '') === st.emojiAns) {
                st.emojiAns = '';
                st.lastConqueror = sender;
                if (st.subTimer) clearTimeout(st.subTimer);
                addCyclePoints(srvId, sender, 1);
                syncHud(srvId);
                st.subTimer = setTimeout(st.dropNextEmoji, 2500);
            } else if (st && st.active && st.phase === "unscramble" && st.scrambleAns && clean.toUpperCase() === st.scrambleAns.toUpperCase()) {
                const solved = st.scrambleAns;
                st.scrambleAns = "";
                st.emojiAns = "";
                st.lastConqueror = sender;
                if (st.subTimer) clearTimeout(st.subTimer);
                addCyclePoints(srvId, sender, 2);
                io.to(srvId).emit("message", { username: "Sammu's Bot", text: "🔤⚡ **" + sender + "** unscrambled **" + solved + "** (+2 pts)!", _serverId: srvId });
                syncHud(srvId);
                st.subTimer = setTimeout(st.dropNextScramble, 2500);
            }
        });
    });
};

initEventCycle.EVENT_CYCLE_UI = typeof EVENT_CYCLE_UI !== 'undefined' ? EVENT_CYCLE_UI : '';



module.exports = initEventCycle;
