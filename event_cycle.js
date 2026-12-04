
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

const _noRepeatDecks = new Map();
function drawNoRepeat(key, pool) {
  if (!Array.isArray(pool) || pool.length === 0) return null;
  let deck = _noRepeatDecks.get(key);
  if (!deck || deck.length === 0) {
    deck = [...pool];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    _noRepeatDecks.set(key, deck);
  }
  return deck.pop();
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
        st.phaseTimer = setTimeout(() => startImposterPhase(srvId), 10 * 60 * 1000);
    }

    // --- PHASE 2: 30 MIN WORD IMPOSTER ---
    function startImposterPhase(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.active) return;
        clearTimers(st);
        st.phase = 'imposter';
        st.emojiAns = '';
        st.phaseEndsAt = Date.now() + 30 * 60 * 1000;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const runImposterRound = () => {
            if (cycles.get(srvId)?.impData) return;
            const cur = cycles.get(srvId);
            if (!cur || !cur.active || cur.phase !== 'imposter') return;
            const players = getRoomSockets(srvId);
            if (players.length < 3) {
                cur.subText = 'Need 3+ players for Word Imposter...';
                syncHud(srvId);
                cur.subTimer = setTimeout(runImposterRound, 15000);
                return;
            }
            const word = drawNoRepeat('imp_' + srvId, IMPOSTER_WORDS);
            const imp = players[Math.floor(Math.random() * players.length)];
            cur.impData = { word, impId: imp.id, impName: imp.username, votes: new Map(), total: players.length };
            cur.subText = 'Clue in chat & vote Imposter (45s)!';
            syncHud(srvId);

            const plist = players.map(p => ({ id: p.id, username: p.username }));
            players.forEach(p => {
                io.to(p.id).emit('ecImpStart', { isImp: p.id === imp.id, word: p.id === imp.id ? null : word, players: plist, _serverId: srvId });
            });
            cur.subTimer = setTimeout(() => finishImposterRound(srvId), 45000);
        };
        st.runImposterRound = runImposterRound;
        runImposterRound();
        st.phaseTimer = setTimeout(() => startQuickDrawPhase(srvId), 30 * 60 * 1000);
    }

    function finishImposterRound(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.impData) return;
        if (st.subTimer) clearTimeout(st.subTimer);
        const d = st.impData;
        st.impData = null;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const tally = {};
        for (const vid of d.votes.values()) tally[vid] = (tally[vid] || 0) + 1;
        let topId = null, maxV = -1;
        for (const [id, c] of Object.entries(tally)) { if (c > maxV) { maxV = c; topId = id; } }

        const caught = (topId === d.impId);
        const players = getRoomSockets(srvId);
        if (caught) players.filter(p => p.id !== d.impId).forEach(p => addCyclePoints(srvId, p.username, 2));
        else addCyclePoints(srvId, d.impName, 4);

        st.subText = caught ? `Caught ${d.impName}! Word: ${d.word}` : `${d.impName} fooled all! Word: ${d.word}`;
        syncHud(srvId);
        io.to(srvId).emit('message', {
            username: "Sammu's Bot",
            text: caught
                ? `🎉 **CREWMATES WIN (+2 pts)!** Imposter **${d.impName}** was caught! Word: **${d.word}**`
                : `😈 **IMPOSTER WINS (+4 pts)!** **${d.impName}** fooled everyone! Word: **${d.word}**`,
            _serverId: srvId
        });
        if (st.active && st.phase === 'imposter') st.subTimer = setTimeout(st.runImposterRound, 6000);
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
        st.phaseTimer = setTimeout(() => startImposterPhase(srvId), 10 * 60 * 1000);
    }

    // --- PHASE 2: 30 MIN WORD IMPOSTER ---
    function startImposterPhase(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.active) return;
        clearTimers(st);
        st.phase = 'imposter';
        st.emojiAns = '';
        st.phaseEndsAt = Date.now() + 30 * 60 * 1000;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const runImposterRound = () => {
            const cur = cycles.get(srvId);
            if (!cur || !cur.active || cur.phase !== 'imposter') return;
            const players = getRoomSockets(srvId);
            if (players.length < 3) {
                cur.subText = 'Need 3+ players for Word Imposter...';
                syncHud(srvId);
                cur.subTimer = setTimeout(runImposterRound, 15000);
                return;
            }
            const word = drawNoRepeat('imp_' + srvId, IMPOSTER_WORDS);
            const imp = players[Math.floor(Math.random() * players.length)];
            cur.impData = { word, impId: imp.id, impName: imp.username, votes: new Map(), total: players.length };
            cur.subText = 'Clue in chat & vote Imposter (45s)!';
            syncHud(srvId);

            const plist = players.map(p => ({ id: p.id, username: p.username }));
            players.forEach(p => {
                io.to(p.id).emit('ecImpStart', { isImp: p.id === imp.id, word: p.id === imp.id ? null : word, players: plist, _serverId: srvId });
            });
            cur.subTimer = setTimeout(() => finishImposterRound(srvId), 45000);
        };
        st.runImposterRound = runImposterRound;
        runImposterRound();
        st.phaseTimer = setTimeout(() => startQuickDrawPhase(srvId), 30 * 60 * 1000);
    }

    function finishImposterRound(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.impData) return;
        if (st.subTimer) clearTimeout(st.subTimer);
        const d = st.impData;
        st.impData = null;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const tally = {};
        for (const vid of d.votes.values()) tally[vid] = (tally[vid] || 0) + 1;
        let topId = null, maxV = -1;
        for (const [id, c] of Object.entries(tally)) { if (c > maxV) { maxV = c; topId = id; } }

        const caught = (topId === d.impId);
        const players = getRoomSockets(srvId);
        if (caught) players.filter(p => p.id !== d.impId).forEach(p => addCyclePoints(srvId, p.username, 2));
        else addCyclePoints(srvId, d.impName, 4);

        st.subText = caught ? `Caught ${d.impName}! Word: ${d.word}` : `${d.impName} fooled all! Word: ${d.word}`;
        syncHud(srvId);
        io.to(srvId).emit('message', {
            username: "Sammu's Bot",
            text: caught
                ? `🎉 **CREWMATES WIN (+2 pts)!** Imposter **${d.impName}** was caught! Word: **${d.word}**`
                : `😈 **IMPOSTER WINS (+4 pts)!** **${d.impName}** fooled everyone! Word: **${d.word}**`,
            _serverId: srvId
        });
        if (st.active && st.phase === 'imposter') st.subTimer = setTimeout(st.runImposterRound, 6000);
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
        st.phaseTimer = setTimeout(() => startImposterPhase(srvId), 10 * 60 * 1000);
    }

    // --- PHASE 2: 30 MIN WORD IMPOSTER ---
    function startImposterPhase(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.active) return;
        clearTimers(st);
        st.phase = 'imposter';
        st.emojiAns = '';
        st.phaseEndsAt = Date.now() + 30 * 60 * 1000;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const runImposterRound = () => {
            const cur = cycles.get(srvId);
            if (!cur || !cur.active || cur.phase !== 'imposter') return;
            const players = getRoomSockets(srvId);
            if (players.length < 3) {
                cur.subText = 'Need 3+ players for Word Imposter...';
                syncHud(srvId);
                cur.subTimer = setTimeout(runImposterRound, 15000);
                return;
            }
            const word = drawNoRepeat('imp_' + srvId, IMPOSTER_WORDS);
            const imp = players[Math.floor(Math.random() * players.length)];
            cur.impData = { word, impId: imp.id, impName: imp.username, votes: new Map(), total: players.length };
            cur.subText = 'Clue in chat & vote Imposter (45s)!';
            syncHud(srvId);

            const plist = players.map(p => ({ id: p.id, username: p.username }));
            players.forEach(p => {
                io.to(p.id).emit('ecImpStart', { isImp: p.id === imp.id, word: p.id === imp.id ? null : word, players: plist, _serverId: srvId });
            });
            cur.subTimer = setTimeout(() => finishImposterRound(srvId), 45000);
        };
        st.runImposterRound = runImposterRound;
        runImposterRound();
        st.phaseTimer = setTimeout(() => startQuickDrawPhase(srvId), 30 * 60 * 1000);
    }

    function finishImposterRound(srvId) {
        const st = cycles.get(srvId);
        if (!st || !st.impData) return;
        if (st.subTimer) clearTimeout(st.subTimer);
        const d = st.impData;
        st.impData = null;
        io.to(srvId).emit('ecPhaseEnd', { _serverId: srvId });

        const tally = {};
        for (const vid of d.votes.values()) tally[vid] = (tally[vid] || 0) + 1;
        let topId = null, maxV = -1;
        for (const [id, c] of Object.entries(tally)) { if (c > maxV) { maxV = c; topId = id; } }

        const caught = (topId === d.impId);
        const players = getRoomSockets(srvId);
        if (caught) players.filter(p => p.id !== d.impId).forEach(p => addCyclePoints(srvId, p.username, 2));
        else addCyclePoints(srvId, d.impName, 4);

        st.subText = caught ? `Caught ${d.impName}! Word: ${d.word}` : `${d.impName} fooled all! Word: ${d.word}`;
        syncHud(srvId);
        io.to(srvId).emit('message', {
            username: "Sammu's Bot",
            text: caught
                ? `🎉 **CREWMATES WIN (+2 pts)!** Imposter **${d.impName}** was caught! Word: **${d.word}**`
                : `😈 **IMPOSTER WINS (+4 pts)!** **${d.impName}** fooled everyone! Word: **${d.word}**`,
            _serverId: srvId
        });
        if (st.active && st.phase === 'imposter') st.subTimer = setTimeout(st.runImposterRound, 6000);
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
                if (st.phase === 'emoji') return startImposterPhase(srvId);
                if (st.phase === 'imposter') return startQuickDrawPhase(srvId);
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
            }
        });
    });
};

initEventCycle.EVENT_CYCLE_UI = typeof EVENT_CYCLE_UI !== 'undefined' ? EVENT_CYCLE_UI : '';
module.exports = initEventCycle;
