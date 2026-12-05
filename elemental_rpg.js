const fs = require('fs');
const path = require('path');

const RPG_DB_FILE = path.join(__dirname, 'elemental_rpg_db.json');

const AVATARS = {
    shinobi:  { id: 'shinobi',  name: 'Shadow Shinobi',    icon: '🥷', cost: 0,     perk: '+8% Speed',        spd: 1.08, dmg: 1.0,  hp: 1.0,  xp: 1.0,  coin: 1.0,  dodge: 0.0 },
    ronin:    { id: 'ronin',    name: 'Ronin Blademaster', icon: '⚔️', cost: 500,   perk: '+18% Damage',      spd: 1.04, dmg: 1.18, hp: 1.05, xp: 1.0,  coin: 1.0,  dodge: 0.0 },
    kitsune:  { id: 'kitsune',  name: 'Nine-Tails Sage',   icon: '🦊', cost: 1500,  perk: '+30% XP Gain',     spd: 1.08, dmg: 1.12, hp: 1.1,  xp: 1.3,  coin: 1.05, dodge: 0.05 },
    emperor:  { id: 'emperor',  name: 'Golden Emperor',    icon: '👑', cost: 3500,  perk: '+35% Coin Drop',   spd: 1.06, dmg: 1.15, hp: 1.2,  xp: 1.1,  coin: 1.35, dodge: 0.05 },
    sorcerer: { id: 'sorcerer', name: 'Infinity Sorcerer', icon: '🤞', cost: 7500,  perk: '22% Dodge Chance', spd: 1.12, dmg: 1.25, hp: 1.2,  xp: 1.2,  coin: 1.15, dodge: 0.22 },
    dragon:   { id: 'dragon',   name: 'Celestial Dragon',  icon: '🐉', cost: 15000, perk: '+35% DMG & HP',          spd: 1.15, dmg: 1.35, hp: 1.35, xp: 1.3,  coin: 1.3,  dodge: 0.10 },
    milly:    { id: 'milly',    name: 'Princess Milly',    icon: '👸', cost: 0, secret: true, perk: 'OP Royal Grace (+65% All)',   spd: 1.25, dmg: 1.65, hp: 1.65, xp: 1.5,  coin: 1.5,  dodge: 0.25 },
    moon:     { id: 'moon',     name: 'Dr. Princess Moon', icon: '🩺', cost: 0, secret: true, perk: 'OP Royal Healer (+65% All)',  spd: 1.25, dmg: 1.65, hp: 1.65, xp: 1.5,  coin: 1.5,  dodge: 0.25 },
    ishika:   { id: 'ishika',   name: 'Fairy Queen Ishika',icon: '🧚', cost: 0, secret: true, perk: 'Enchanted Fairy (+85% All)',   spd: 1.35, dmg: 1.85, hp: 1.85, xp: 1.65, coin: 1.65, dodge: 0.32 },
    antim:    { id: 'antim',    name: 'Pokémaster Antim',  icon: '🧢', cost: 0, secret: true, perk: 'Champion Aura (+75% All)',    spd: 1.28, dmg: 1.75, hp: 1.75, xp: 1.75, coin: 1.75, dodge: 0.28 },
    sarah:    { id: 'sarah',    name: 'Valkyrie Sarah',    icon: '🌹', cost: 0, secret: true, perk: 'Crimson Valkyrie (+75% All)', spd: 1.30, dmg: 1.75, hp: 1.75, xp: 1.6,  coin: 1.6,  dodge: 0.28 },
    shubhi:   { id: 'shubhi',   name: 'Astral Shubhi',     icon: '🦋', cost: 0, secret: true, perk: 'Starlight Oracle (+75% All)', spd: 1.30, dmg: 1.75, hp: 1.75, xp: 1.6,  coin: 1.6,  dodge: 0.28 },
    samaksh:  { id: 'samaksh',  name: 'Mahavishnu Samaksh',icon: '🔱', cost: 0, secret: true, perk: 'OP++ Supreme (+150% All)',    spd: 1.40, dmg: 2.50, hp: 2.50, xp: 2.0,  coin: 2.0,  dodge: 0.40 }
};
const SECRET_CODES = { MILLY777: 'milly', MOON777: 'moon', ISHIKA777: 'ishika', ANTIM777: 'antim', SARAH777: 'sarah', SHUBHI777: 'shubhi', SAMAKSH777: 'samaksh' };

const ELEMENTS = {
    fire:      { name: 'Fire',      color: '#f97316', dmgMult: 1.25, hpMult: 1.0,  spdMult: 1.04, skills: ['🔥 Fireball','🔥 Flame Wave','🌋 Inferno Pillar','☄️ Meteor'] },
    water:     { name: 'Water',     color: '#38bdf8', dmgMult: 1.08, hpMult: 1.18, spdMult: 1.05, skills: ['💧 Aqua Jet','🌊 Tidal Slash','🌀 Whirlpool','🌊 Tsunami'] },
    air:       { name: 'Air',       color: '#a7f3d0', dmgMult: 1.05, hpMult: 0.98, spdMult: 1.26, skills: ['🌪️ Wind Blade','💨 Gale Burst','🌪️ Cyclone','⚡ Tempest'] },
    earth:     { name: 'Earth',     color: '#a3e635', dmgMult: 1.12, hpMult: 1.42, spdMult: 0.94, skills: ['🪨 Rock Spike','☄️ Boulder','💥 Seismic Slam','🌍 Quake'] },
    space:     { name: 'Space',     color: '#c084fc', dmgMult: 1.22, hpMult: 1.12, spdMult: 1.14, skills: ['🌌 Void Dart','✨ Star Rift','🕳️ Gravity Well','💥 Supernova'] },
    lightning: { name: 'Lightning', color: '#facc15', dmgMult: 1.28, hpMult: 0.96, spdMult: 1.28, skills: ['⚡ Spark Bolt','⚡ Chain Arc','🌩️ Thunder Strike','🐉 Raijin'] },
    shadow:    { name: 'Shadow',    color: '#94a3b8', dmgMult: 1.30, hpMult: 1.02, spdMult: 1.20, skills: ['🌑 Dark Claw','🗡️ Night Slash','👻 Phantom Rush','🌘 Eclipse'] },
    ice:       { name: 'Ice',       color: '#67e8f9', dmgMult: 1.14, hpMult: 1.22, spdMult: 1.02, skills: ['❄️ Frost Shard','🧊 Glacier','🌨️ Blizzard','💠 Zero'] },
    light:     { name: 'Light',     color: '#fef08a', dmgMult: 1.24, hpMult: 1.15, spdMult: 1.15, skills: ['☀️ Solar Ray','🌈 Prism Beam','✨ Sacred Nova','👑 Judgement'] }
};

let db = { users: {}, gangs: {} };
if (fs.existsSync(RPG_DB_FILE)) {
    try { db = JSON.parse(fs.readFileSync(RPG_DB_FILE, 'utf8')) || { users: {}, gangs: {} }; if (!db.gangs) db.gangs = {}; } catch (e) {}
}
function saveDB() {
    try { fs.writeFileSync(RPG_DB_FILE, JSON.stringify(db, null, 2)); } catch (e) {}
}

function getProfile(username, lobbyCoins) {
    const key = String(username || 'Player').trim().toLowerCase();
    if (!db.users[key]) {
        db.users[key] = {
            username: String(username || 'Player').trim(),
            element: null, level: 1, xp: 0,
            coins: Math.max(150, Number(lobbyCoins) || 150),
            unlocked: ['shinobi'], equipped: 'shinobi', kills: 0
        };
        saveDB();
    } else if (typeof lobbyCoins === 'number' && lobbyCoins > db.users[key].coins) {
        db.users[key].coins = lobbyCoins;
        saveDB();
    }
    return db.users[key];
}

function calcStats(prof) {
    const el = ELEMENTS[prof.element] || ELEMENTS.fire;
    const av = AVATARS[prof.equipped] || AVATARS.shinobi;
    const lv = Math.max(1, prof.level || 1);
    return {
        maxHp: Math.round((120 + (lv - 1) * 32) * el.hpMult * av.hp),
        dmg: Math.round((18 + (lv - 1) * 6.5) * el.dmgMult * av.dmg),
        speed: Number((4.4 * el.spdMult * av.spd).toFixed(2)),
        nextXp: Math.round(100 * Math.pow(lv, 1.38)),
        dodge: av.dodge, xpMult: av.xp, coinMult: av.coin
    };
}

module.exports = function initElementalRPG(app, io, walletHooks = {}) {
    const livePlayers = new Map();
    const gangs = new Map();
    const mobs = new Map();
    const MAP_SIZE = 4200, SAFE_RADIUS = 300;

    function syncWallet(username, coins) {
        if (walletHooks && typeof walletHooks.setCoins === 'function') walletHooks.setCoins(username, coins);
    }

    function spawnMobs() {
        const types = [
            { kind: 'slime',     name: 'Forest Slime',     icon: '🟢', lv: 1,   hp: 85,    xp: 40,   coins: 20,   r: 20, count: 9, dMin: 360,  dMax: 620 },
            { kind: 'wolf',      name: 'Shadow Direwolf',  icon: '🐺', lv: 4,   hp: 170,   xp: 75,   coins: 35,   r: 22, count: 8, dMin: 450,  dMax: 680 },
            { kind: 'treant',    name: 'Elder Treant',     icon: '🌳', lv: 7,   hp: 320,   xp: 120,  coins: 55,   r: 26, count: 6, dMin: 520,  dMax: 720 },
            { kind: 'goblin',    name: 'Chaos Goblin',     icon: '👺', lv: 10,  hp: 450,   xp: 165,  coins: 75,   r: 24, count: 8, dMin: 740,  dMax: 980 },
            { kind: 'scorpion',  name: 'Dune Scorpion',    icon: '🦂', lv: 14,  hp: 680,   xp: 240,  coins: 105,  r: 26, count: 7, dMin: 800,  dMax: 1020 },
            { kind: 'mummy',     name: 'Pharaoh Mummy',    icon: '🧟', lv: 18,  hp: 950,   xp: 330,  coins: 140,  r: 28, count: 5, dMin: 860,  dMax: 1050 },
            { kind: 'yeti',      name: 'Frost Yeti',       icon: '🧊', lv: 24,  hp: 1400,  xp: 480,  coins: 200,  r: 30, count: 7, dMin: 1060, dMax: 1280 },
            { kind: 'wyvern',    name: 'Ice Wyvern',       icon: '🐲', lv: 30,  hp: 2100,  xp: 720,  coins: 290,  r: 33, count: 5, dMin: 1120, dMax: 1330 },
            { kind: 'golem',     name: 'Magma Golem',      icon: '🗿', lv: 38,  hp: 3200,  xp: 1100, coins: 420,  r: 35, count: 6, dMin: 1360, dMax: 1620 },
            { kind: 'hellhound', name: 'Inferno Cerberus', icon: '🐕‍🦺', lv: 45,  hp: 4500,  xp: 1550, coins: 580,  r: 36, count: 5, dMin: 1450, dMax: 1720 },
            { kind: 'reaper',    name: 'Void Reaper',      icon: '💀', lv: 55,  hp: 7500,  xp: 2600, coins: 900,  r: 38, count: 6, dMin: 1770, dMax: 1930 },
            { kind: 'boss50',    name: 'VOID OVERLORD',    icon: '🐉', lv: 70,  hp: 16000, xp: 5500, coins: 1800, r: 48, count: 1, dMin: 1850, dMax: 1920 },
            { kind: 'seraph',    name: 'Fallen Seraph',    icon: '👼', lv: 105, hp: 25000, xp: 8500, coins: 2800, r: 40, count: 5, dMin: 1970, dMax: 2040 },
            { kind: 'boss100',   name: 'COSMIC EMPEROR',   icon: '👑', lv: 125, hp: 55000, xp: 18000,coins: 5500, r: 54, count: 1, dMin: 2000, dMax: 2045 },
            { kind: 'chest',     name: 'Mystery Chest',    icon: '🎁', lv: 1,   hp: 70,    xp: 250,  coins: 220,  r: 22, count: 10,dMin: 400,  dMax: 1950 }
        ];
        let idx = 1;
        for (const t of types) {
            for (let i = 0; i < t.count; i++) {
                const id = 'mob_' + (idx++), ang = Math.random() * Math.PI * 2, dist = t.dMin + Math.random() * (t.dMax - t.dMin);
                mobs.set(id, { id, kind: t.kind, name: t.name, icon: t.icon, lv: t.lv, hp: t.hp, xp: t.xp, coins: t.coins, r: t.r, maxHp: t.hp, deadUntil: 0,
                    x: Math.max(80, Math.min(MAP_SIZE - 80, MAP_SIZE / 2 + Math.cos(ang) * dist)),
                    y: Math.max(80, Math.min(MAP_SIZE - 80, MAP_SIZE / 2 + Math.sin(ang) * dist)) });
            }
        }
    }
    spawnMobs();

    function awardProgress(pState, baseXp, baseCoins) {
        const prof = getProfile(pState.username);
        const st = calcStats(prof);
        const now = Date.now();
        pState.combo = (pState.lastKillAt && now - pState.lastKillAt < 6500) ? Math.min(10, (pState.combo || 1) + 1) : 1;
        pState.lastKillAt = now;
        const comboMult = 1 + (pState.combo - 1) * 0.15;
        const gangBonus = (pState.gangId && (db.gangs[pState.gangId]?.members.length || 0) >= 2) ? 1.2 : 1.0;
        const gainXp = Math.round(baseXp * st.xpMult * gangBonus * comboMult);
        const gainCoins = Math.round(baseCoins * st.coinMult * gangBonus * comboMult);
        prof.xp += gainXp;
        prof.coins += gainCoins;
        let leveledUp = false, req = calcStats(prof).nextXp;
        while (prof.xp >= req) { prof.xp -= req; prof.level++; leveledUp = true; req = calcStats(prof).nextXp; }
        saveDB();
        syncWallet(prof.username, prof.coins);
        const ns = calcStats(prof);
        pState.level = prof.level; pState.maxHp = ns.maxHp; pState.dmg = ns.dmg;
        if (leveledUp) pState.hp = pState.maxHp;
        io.to(pState.id).emit('rpgProfileSync', { prof, stats: ns, leveledUp, combo: pState.combo, gainXp, gainCoins });
    }
    setInterval(() => {
        if (livePlayers.size === 0) return;
        const now = Date.now();
        for (const m of mobs.values()) {
            if (m.deadUntil > 0) { if (now >= m.deadUntil) { m.deadUntil = 0; m.hp = m.maxHp; m.stunUntil = 0; } continue; }
            if (m.stunUntil && now < m.stunUntil) continue;
            let nearest = null, minD = 340;
            for (const p of livePlayers.values()) {
                if (m.kind === 'chest' || !p.element || p.hp <= 0 || Math.hypot(p.x - MAP_SIZE / 2, p.y - MAP_SIZE / 2) < SAFE_RADIUS) continue;
                const d = Math.hypot(p.x - m.x, p.y - m.y);
                if (d < minD) { minD = d; nearest = p; }
            }
            if (nearest) {
                const ang = Math.atan2(nearest.y - m.y, nearest.x - m.x);
                if (minD > m.r + 22) {
                    m.x += Math.cos(ang) * (m.kind === 'boss' ? 2.6 : 2.1);
                    m.y += Math.sin(ang) * (m.kind === 'boss' ? 2.6 : 2.1);
                } else if (!m.lastHit || now - m.lastHit > 1100) {
                    m.lastHit = now;
                    let hitDmg = Math.round(10 + m.lv * 3.2); if (nearest.shieldUntil && now < nearest.shieldUntil) hitDmg = Math.round(hitDmg * 0.25);
                    nearest.hp = Math.max(0, nearest.hp - hitDmg);
                    io.to('rpg_world').emit('rpgHitFx', { x: nearest.x, y: nearest.y, dmg: hitDmg, color: '#ef4444' });
                    if (nearest.hp <= 0) {
                        nearest.x = MAP_SIZE / 2 + (Math.random() * 80 - 40);
                        nearest.y = MAP_SIZE / 2 + (Math.random() * 80 - 40);
                        nearest.hp = nearest.maxHp;
                        io.to(nearest.id).emit('rpgRespawn', { x: nearest.x, y: nearest.y }); io.to(nearest.id).emit('rpgNotice', '💀 Defeated! Respawned in Safe Plaza.');
                    }
                }
            }
        }
        io.to('rpg_world').emit('rpgWorldTick', {
            players: Array.from(livePlayers.values()).map(p => ({ id: p.id, username: p.username, element: p.element, level: p.level, avatar: p.avatar, x: Math.round(p.x), y: Math.round(p.y), hp: p.hp, maxHp: p.maxHp, gangTag: p.gangTag || '', shielded: !!(p.shieldUntil && now < p.shieldUntil), stunned: !!(p.stunUntil && now < p.stunUntil) })),
            mobs: Array.from(mobs.values()).filter(m => m.deadUntil === 0).map(m => ({ id: m.id, kind: m.kind, name: m.name, icon: m.icon, lv: m.lv, x: Math.round(m.x), y: Math.round(m.y), hp: m.hp, maxHp: m.maxHp, r: m.r, stunned: !!(m.stunUntil && now < m.stunUntil) }))
        });
    }, 100);

    io.on('connection', (socket) => {
        socket.on('rpgJoin', ({ username, lobbyCoins, deviceId }) => {
            const devId = String(deviceId || '').trim().slice(0, 64);
            let cleanName = String(username || 'Player_' + socket.id.slice(0, 4)).trim().slice(0, 20);
            // If this device already owns a profile, auto-load it; if requested username belongs to another device, suffix it
            const ownedEntry = devId ? Object.values(db.users).find(u => u.deviceId === devId) : null;
            if (ownedEntry) {
                cleanName = ownedEntry.username;
            } else {
                const existing = db.users[cleanName.toLowerCase()];
                if (existing && existing.deviceId && devId && existing.deviceId !== devId) {
                    cleanName = (cleanName.slice(0, 14) + '_' + devId.slice(-4)).slice(0, 20);
                }
            }
            const prof = getProfile(cleanName, lobbyCoins);
            if (devId && !prof.deviceId) { prof.deviceId = devId; saveDB(); }
            const st = calcStats(prof);
            socket.join('rpg_world');
            const savedG = prof.gangId ? db.gangs[prof.gangId] : null;
            const pState = { id: socket.id, username: prof.username, element: prof.element, level: prof.level, avatar: AVATARS[prof.equipped]?.icon || '🥷', x: MAP_SIZE / 2 + (Math.random() * 100 - 50), y: MAP_SIZE / 2 + (Math.random() * 100 - 50), hp: st.maxHp, maxHp: st.maxHp, dmg: st.dmg, gangId: savedG ? savedG.id : null, gangTag: savedG ? savedG.tag : '' };
            livePlayers.set(socket.id, pState);
            socket.emit('rpgInit', { prof, stats: st, avatars: AVATARS, elements: ELEMENTS, mapSize: MAP_SIZE, safeRadius: SAFE_RADIUS, gangs: Object.values(db.gangs) });
        });

        socket.on('rpgSelectElement', (elKey) => {
            const p = livePlayers.get(socket.id);
            if (!p || !ELEMENTS[elKey]) return;
            const prof = getProfile(p.username);
            if (prof.element && prof.element !== elKey) {
                if (prof.coins < 250) return socket.emit('rpgNotice', '⚠️ Need 250🪙 to switch Element!');
                prof.coins -= 250; syncWallet(prof.username, prof.coins);
            }
            prof.element = elKey; saveDB();
            const st = calcStats(prof);
            p.element = elKey; p.maxHp = st.maxHp; p.hp = st.maxHp; p.dmg = st.dmg;
            socket.emit('rpgProfileSync', { prof, stats: st, leveledUp: false });
        });

        socket.on('rpgRenameUser', ({ newName, deviceId }) => {
            const p = livePlayers.get(socket.id);
            const devId = String(deviceId || '').trim();
            const clean = String(newName || '').trim().replace(/[^a-zA-Z0-9_ -]/g, '').slice(0, 20);
            if (!p || !clean || clean.length < 2) return socket.emit('rpgNotice', '⚠️ Name must be 2–20 chars!');
            const oldKey = p.username.toLowerCase(), newKey = clean.toLowerCase();
            const prof = db.users[oldKey];
            if (!prof) return;
            if (prof.deviceId && devId && prof.deviceId !== devId) return socket.emit('rpgNotice', '🔒 Device ID mismatch!');
            if (oldKey !== newKey && db.users[newKey]) return socket.emit('rpgNotice', '⚠️ Username already taken!');
            delete db.users[oldKey];
            prof.username = clean;
            if (devId) prof.deviceId = devId;
            db.users[newKey] = prof;
            saveDB();
            p.username = clean;
            socket.emit('rpgProfileSync', { prof, stats: calcStats(prof), leveledUp: false });
            socket.emit('rpgNotice', `✅ Renamed to ${clean} (Locked to this Device)!`);
        });

        socket.on('rpgDailyClaim', () => {
            const p = livePlayers.get(socket.id);
            if (!p) return;
            const prof = getProfile(p.username), now = Date.now();
            if (prof.lastDaily && now - prof.lastDaily < 86400000) return socket.emit('rpgNotice', '⏳ Daily gift already claimed! Come back later.');
            prof.lastDaily = now;
            awardProgress(p, 200, 300);
            socket.emit('rpgNotice', '🎁 Daily Reward Claimed: +300🪙 & +200 XP!');
        });

        socket.on('rpgGetTop', () => {
            const top = Object.values(db.users).sort((a, b) => (b.level - a.level) || (b.kills - a.kills)).slice(0, 6).map(u => ({ username: u.username, level: u.level, kills: u.kills || 0, element: u.element || 'fire' }));
            socket.emit('rpgTopList', top);
        });

        socket.on('rpgRedeemCode', (rawCode) => {
            const p = livePlayers.get(socket.id);
            const avId = SECRET_CODES[String(rawCode || '').trim().toUpperCase()];
            if (!p || !avId) return socket.emit('rpgNotice', '❌ Invalid Secret Code!');
            const prof = getProfile(p.username), av = AVATARS[avId];
            if (!prof.unlocked.includes(avId)) prof.unlocked.push(avId);
            prof.equipped = avId; saveDB();
            const st = calcStats(prof);
            p.avatar = av.icon; p.maxHp = st.maxHp; p.hp = st.maxHp; p.dmg = st.dmg;
            socket.emit('rpgProfileSync', { prof, stats: st, leveledUp: false });
            socket.emit('rpgNotice', `👑 SECRET UNLOCKED: ${av.name}!`);
        });

        socket.on('rpgBuyOrEquipAvatar', (avId) => {
            const p = livePlayers.get(socket.id), av = AVATARS[avId];
            if (!p || !av) return;
            const prof = getProfile(p.username);
            if (!prof.unlocked.includes(avId)) {
                if (prof.coins < av.cost) return socket.emit('rpgNotice', `🪙 Need ${av.cost} Coins!`);
                prof.coins -= av.cost; prof.unlocked.push(avId); syncWallet(prof.username, prof.coins);
            }
            prof.equipped = avId; saveDB();
            const st = calcStats(prof);
            p.avatar = av.icon; p.maxHp = st.maxHp; p.hp = Math.min(p.hp, st.maxHp); p.dmg = st.dmg;
            socket.emit('rpgProfileSync', { prof, stats: st, leveledUp: false });
            socket.emit('rpgNotice', `✨ Equipped ${av.icon} ${av.name} (${av.perk})!`);
        });

        socket.on('rpgMove', ({ x, y }) => {
            const p = livePlayers.get(socket.id);
            if (!p) return;
            let nx = Math.max(30, Math.min(MAP_SIZE - 30, Number(x) || p.x));
            let ny = Math.max(30, Math.min(MAP_SIZE - 30, Number(y) || p.y));
            const distC = Math.hypot(nx - MAP_SIZE / 2, ny - MAP_SIZE / 2);
            if (distC > 1750 && p.level < 50) {
                const a = Math.atan2(ny - MAP_SIZE / 2, nx - MAP_SIZE / 2);
                nx = MAP_SIZE / 2 + Math.cos(a) * 1740; ny = MAP_SIZE / 2 + Math.sin(a) * 1740;
                io.to(p.id).emit('rpgRespawn', { x: nx, y: ny });
                if (!p.lastWarn || Date.now() - p.lastWarn > 2000) { p.lastWarn = Date.now(); socket.emit('rpgNotice', '🔒 Astral Void Realm requires Level 50+!'); }
            } else if (distC > 1955 && p.level < 100) {
                const a = Math.atan2(ny - MAP_SIZE / 2, nx - MAP_SIZE / 2);
                nx = MAP_SIZE / 2 + Math.cos(a) * 1945; ny = MAP_SIZE / 2 + Math.sin(a) * 1945;
                io.to(p.id).emit('rpgRespawn', { x: nx, y: ny });
                if (!p.lastWarn || Date.now() - p.lastWarn > 2000) { p.lastWarn = Date.now(); socket.emit('rpgNotice', '👑 Celestial Throne Realm requires Level 100+!'); }
            }
            p.x = nx; p.y = ny;
            if (Math.hypot(p.x - MAP_SIZE / 2, p.y - MAP_SIZE / 2) < SAFE_RADIUS && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + Math.ceil(p.maxHp * 0.05));
        });
        socket.on('rpgCastSkill', ({ angle, kind }) => {
            const p = livePlayers.get(socket.id);
            if (!p || !p.element) return;
            const cfg = {
                s1: { range: 175, dist: 90,  mult: 1.0,  isUlt: false },
                s2: { range: 200, dist: 110, mult: 1.38, isUlt: false },
                s3: { range: 225, dist: 120, mult: 1.85, isUlt: true  },
                s4: { range: 265, dist: 130, mult: 2.55, isUlt: true  }
            }[kind] || { range: 175, dist: 90, mult: 1.0, isUlt: false };
            const range = cfg.range, mult = cfg.mult, isUlt = cfg.isUlt;
            const hitX = p.x + Math.cos(angle) * cfg.dist, hitY = p.y + Math.sin(angle) * cfg.dist;
            const elColor = ELEMENTS[p.element]?.color || '#38bdf8';
            io.to('rpg_world').emit('rpgSkillVfx', { x: p.x, y: p.y, tx: hitX, ty: hitY, element: p.element, isUlt, tier: kind, color: elColor });

            const now = Date.now();
            if (p.stunUntil && now < p.stunUntil) return socket.emit('rpgNotice', '❄️ Frozen / Stunned!');
            // Tactical Utility Effects on S2/S3/S4
            if (kind === 's2' && ['fire','earth','air','light','space'].includes(p.element)) {
                p.shieldUntil = now + 3500;
                io.to('rpg_world').emit('rpgHitFx', { x: p.x, y: p.y, dmg: '🛡️ BLOCK SHIELD!', color: '#38bdf8' });
            }
            if (kind === 's2' && p.element === 'shadow') {
                p.shieldUntil = now + 2800;
                io.to('rpg_world').emit('rpgHitFx', { x: p.x, y: p.y, dmg: '👻 SHADOW BLOCK!', color: '#c084fc' });
            }
            if ((kind === 's2' && p.element === 'water') || (kind === 's3' && p.element === 'light')) {
                const heal = Math.round(p.maxHp * 0.24);
                p.hp = Math.min(p.maxHp, p.hp + heal);
                io.to('rpg_world').emit('rpgHitFx', { x: p.x, y: p.y, dmg: '💚 +' + heal + ' HP', color: '#4ade80' });
            }

            for (const m of mobs.values()) {
                if (m.deadUntil === 0 && Math.hypot(m.x - hitX, m.y - hitY) <= range + m.r) {
                    const dealt = Math.round(p.dmg * mult * (0.9 + Math.random() * 0.25));
                    m.hp -= dealt;
                    if ((kind === 's3' || kind === 's4') && ['ice','lightning','earth'].includes(p.element)) {
                        m.stunUntil = now + 2400;
                        io.to('rpg_world').emit('rpgHitFx', { x: m.x, y: m.y - 16, dmg: p.element === 'ice' ? '❄️ FROZEN!' : '⚡ STUNNED!', color: '#67e8f9' });
                    }
                    if (kind === 's3' && p.element === 'space') { m.x = hitX; m.y = hitY; }
                    io.to('rpg_world').emit('rpgHitFx', { x: m.x, y: m.y, dmg: dealt, color: elColor });
                    if (m.hp <= 0) {
                        m.deadUntil = Date.now() + (m.kind === 'boss' ? 45000 : 7000);
                        awardProgress(p, m.xp, m.coins);
                        if (m.kind === 'boss') io.to('rpg_world').emit('rpgChatMsg', { system: true, text: `🐉🏆 ${p.username} slayed VOID OVERLORD (+${m.coins}🪙)!` });
                    }
                }
            }

            if (Math.hypot(p.x - MAP_SIZE / 2, p.y - MAP_SIZE / 2) >= SAFE_RADIUS) {
                for (const t of livePlayers.values()) {
                    if (t.id === p.id || !t.element || (p.gangId && p.gangId === t.gangId)) continue;
                    if (Math.hypot(t.x - MAP_SIZE / 2, t.y - MAP_SIZE / 2) < SAFE_RADIUS) continue;
                    if (Math.hypot(t.x - hitX, t.y - hitY) <= range) {
                        const tStats = calcStats(getProfile(t.username));
                        if (Math.random() < tStats.dodge) { io.to('rpg_world').emit('rpgHitFx', { x: t.x, y: t.y, dmg: 'DODGE!', color: '#fde047' }); continue; }
                        let dealt = Math.round(p.dmg * mult * 0.75);
                        if (t.shieldUntil && now < t.shieldUntil) { dealt = Math.round(dealt * 0.25); io.to('rpg_world').emit('rpgHitFx', { x: t.x, y: t.y - 18, dmg: '🛡️ BLOCKED!', color: '#38bdf8' }); }
                        if ((kind === 's3' || kind === 's4') && ['ice','lightning','earth'].includes(p.element)) { t.stunUntil = now + 2000; io.to(t.id).emit('rpgNotice', '❄️ You got Stunned for 2s!'); }
                        t.hp = Math.max(0, t.hp - dealt);
                        io.to('rpg_world').emit('rpgHitFx', { x: t.x, y: t.y, dmg: dealt, color: elColor });
                        if (t.hp <= 0) {
                            t.x = MAP_SIZE / 2 + (Math.random() * 80 - 40); t.y = MAP_SIZE / 2 + (Math.random() * 80 - 40); t.hp = t.maxHp; io.to(t.id).emit('rpgRespawn', { x: t.x, y: t.y });
                            const prof = getProfile(p.username); prof.kills = (prof.kills || 0) + 1;
                            awardProgress(p, 90 + t.level * 15, 60);
                            io.to('rpg_world').emit('rpgChatMsg', { system: true, text: `⚔️ ${p.gangTag ? '[' + p.gangTag + '] ' : ''}${p.username} eliminated ${t.username}!` });
                        }
                    }
                }
            }
        });

        socket.on('rpgCreateGang', ({ tag, name }) => {
            const p = livePlayers.get(socket.id);
            if (!p) return;
            const prof = getProfile(p.username);
            if (prof.gangId && db.gangs[prof.gangId]) return socket.emit('rpgNotice', '⚠️ Already in a permanent Gang!');
            const cleanTag = String(tag || 'GNG').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'GNG';
            const cleanName = String(name || p.username + ' Squad').trim().slice(0, 20);
            const gId = 'gang_' + Date.now();
            db.gangs[gId] = { id: gId, tag: cleanTag, name: cleanName, leader: prof.username, members: [prof.username] };
            prof.gangId = gId; saveDB(); p.gangId = gId; p.gangTag = cleanTag;
            io.to('rpg_world').emit('rpgGangsSync', Object.values(db.gangs));
            io.to('rpg_world').emit('rpgChatMsg', { system: true, text: `🏴 Permanent Gang [${cleanTag}] "${cleanName}" formed by ${p.username}!` });
        });
        socket.on('rpgJoinGang', (gId) => {
            const p = livePlayers.get(socket.id), g = db.gangs[gId];
            if (!p || !g) return;
            const prof = getProfile(p.username);
            if (prof.gangId && db.gangs[prof.gangId]) return socket.emit('rpgNotice', '⚠️ Leave your current Gang first!');
            if (g.members.length >= 4) return socket.emit('rpgNotice', '⚠️ Gang is full (4/4)!');
            if (!g.members.includes(prof.username)) g.members.push(prof.username);
            prof.gangId = g.id; saveDB(); p.gangId = g.id; p.gangTag = g.tag;
            io.to('rpg_world').emit('rpgGangsSync', Object.values(db.gangs));
            io.to('rpg_world').emit('rpgChatMsg', { system: true, text: `🤝 ${p.username} joined [${g.tag}] (${g.members.length}/4)!` });
        });
        socket.on('rpgLeaveGang', () => {
            const p = livePlayers.get(socket.id);
            if (!p) return;
            const prof = getProfile(p.username), g = db.gangs[prof.gangId];
            prof.gangId = null; p.gangId = null; p.gangTag = '';
            if (g) { g.members = g.members.filter(u => u !== prof.username); if (g.members.length === 0) delete db.gangs[g.id]; }
            saveDB(); io.to('rpg_world').emit('rpgGangsSync', Object.values(db.gangs));
        });
        socket.on('rpgChat', (text) => {
            const p = livePlayers.get(socket.id), clean = String(text || '').trim().slice(0, 90);
            if (!p || !clean) return;
            io.to('rpg_world').emit('rpgChatMsg', { id: socket.id, username: p.username, gangTag: p.gangTag || '', text: clean });
        });

        socket.on('disconnect', () => { livePlayers.delete(socket.id); });
    });
};
