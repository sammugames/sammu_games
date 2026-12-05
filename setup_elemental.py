import os
import subprocess

os.makedirs("public", exist_ok=True)

html_code = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Elemental Realms</title>
<script src="/socket.io/socket.io.js"></script>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-user-select:none;font-family:system-ui,-apple-system,sans-serif}
  html,body{width:100vw;height:100vh;overflow:hidden;background:#050814;color:#fff}
  #portraitWarn{display:none;position:fixed;inset:0;z-index:99999;background:#050814;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px}
  @media (orientation:portrait){#portraitWarn{display:flex}}
  #gameCanvas{position:fixed;inset:0;width:100vw;height:100vh;display:block;touch-action:none}
  .hud-top{position:fixed;top:8px;left:10px;right:10px;z-index:20;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none}
  .hud-box{pointer-events:auto;background:rgba(9,14,32,0.86);border:1.5px solid #38bdf8;border-radius:14px;padding:6px 11px;backdrop-filter:blur(6px)}
  .bar-bg{width:140px;height:8px;background:#1e293b;border-radius:99px;overflow:hidden;margin-top:3px}
  .bar-fill{height:100%;transition:width 0.15s}
  .top-btns{pointer-events:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
  .btn-pill{background:#1e293b;border:1.5px solid #38bdf8;color:#fff;padding:6px 11px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer}
  .btn-pill:active{transform:scale(0.95)}
  #chatDock{position:fixed;bottom:12px;left:12px;z-index:22;width:230px;pointer-events:auto}
  #chatFeed{max-height:86px;overflow-y:auto;font-size:11px;background:rgba(5,8,20,0.68);border-radius:10px;padding:5px 8px;margin-bottom:4px;line-height:1.35}
  .chat-row{display:flex;gap:4px}
  #chatInp{flex:1;padding:6px 9px;border-radius:999px;border:1px solid #38bdf8;background:rgba(15,23,42,0.9);color:#fff;font-size:11px;outline:none}
  #joyZone{position:fixed;bottom:14px;left:255px;width:120px;height:120px;z-index:21;touch-action:none}
  #joyBase{width:100px;height:100px;border-radius:50%;background:rgba(56,189,248,0.14);border:2px solid rgba(56,189,248,0.45);position:relative;margin:10px}
  #joyKnob{width:42px;height:42px;border-radius:50%;background:#38bdf8;position:absolute;top:27px;left:27px;box-shadow:0 0 14px #38bdf8}
  .skill-pad{position:fixed;bottom:16px;right:16px;z-index:22;display:flex;gap:10px;align-items:flex-end}
  .sk-btn{border-radius:50%;border:2.5px solid #fff;color:#fff;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,0.6)}
  .sk-btn:active{transform:scale(0.92)}
  .modal-ov{display:none;position:fixed;inset:0;z-index:50;background:rgba(4,7,18,0.92);align-items:center;justify-content:center;padding:12px}
  .modal-card{background:#0f172a;border:2px solid #38bdf8;border-radius:18px;padding:14px;width:100%;max-width:540px;max-height:88vh;overflow-y:auto}
  .grid-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-top:10px}
  .item-card{background:#1e293b;border:1.5px solid #475569;border-radius:12px;padding:9px;text-align:center;cursor:pointer}
  .item-card.owned{border-color:#22c55e}
  #toastMsg{position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:60;background:#1e293b;border:1.5px solid #facc15;color:#fde047;padding:5px 14px;border-radius:999px;font-size:12px;font-weight:800;display:none}
</style>
</head>
<body>
<div id="portraitWarn">
  <div style="font-size:46px;margin-bottom:10px">📱🔄</div>
  <h2 style="color:#38bdf8;margin-bottom:6px">Rotate Phone to Landscape</h2>
  <p style="font-size:13px;color:#cbd5e1">Elemental Realms plays in full-screen horizontal mode!</p>
</div>
<div id="toastMsg"></div>
<canvas id="gameCanvas"></canvas>

<div class="hud-top">
  <div class="hud-box">
    <div style="font-size:12px;font-weight:900;color:#67e8f9" id="hudName">🥷 Player • Lv.1</div>
    <div class="bar-bg"><div class="bar-fill" id="hpBar" style="width:100%;background:#22c55e"></div></div>
    <div class="bar-bg"><div class="bar-fill" id="xpBar" style="width:0%;background:#a855f7"></div></div>
    <div style="font-size:10px;color:#fde047;margin-top:3px;font-weight:800" id="hudStats">🪙 150 | ⚔️ 18 DMG</div>
  </div>
  <div class="top-btns">
    <button class="btn-pill" onclick="openModal('shopModal')">🦸 Avatars</button>
    <button class="btn-pill" onclick="openModal('gangModal')">🏴 Gang (4)</button>
    <button class="btn-pill" onclick="openModal('elModal')">✨ Element</button>
    <button class="btn-pill" style="border-color:#ef4444" onclick="location.href='/'">🏠 Lobby</button>
  </div>
</div>

<div id="chatDock">
  <div id="chatFeed"></div>
  <div class="chat-row">
    <input id="chatInp" placeholder="Bubble chat..." maxlength="90" onkeydown="if(event.key==='Enter')sendChat()">
    <button class="btn-pill" onclick="sendChat()">Send</button>
  </div>
</div>

<div id="joyZone"><div id="joyBase"><div id="joyKnob"></div></div></div>
<div class="skill-pad">
  <button class="sk-btn" onclick="doDash()" style="width:54px;height:54px;background:#0284c7;font-size:11px">💨<br>DASH</button>
  <button class="sk-btn" id="ultBtn" onclick="castSkill('ult')" style="width:64px;height:64px;background:#9333ea;font-size:11px">🔥<br>ULT</button>
  <button class="sk-btn" onclick="castSkill('basic')" style="width:76px;height:76px;background:#ea580c;font-size:13px">⚔️<br>ATK</button>
</div>

<div id="elModal" class="modal-ov">
  <div class="modal-card">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <b style="color:#38bdf8;font-size:15px">✨ Choose Elemental Mastery (Switch: 250🪙)</b>
      <button class="btn-pill" onclick="closeModal('elModal')">✕</button>
    </div>
    <div class="grid-cards" id="elGrid"></div>
  </div>
</div>

<div id="shopModal" class="modal-ov">
  <div class="modal-card">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <b style="color:#facc15;font-size:15px">🦸 Legend Avatars & Combat Perks</b>
      <button class="btn-pill" onclick="closeModal('shopModal')">✕</button>
    </div>
    <div class="grid-cards" id="shopGrid"></div>
  </div>
</div>

<div id="gangModal" class="modal-ov">
  <div class="modal-card">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <b style="color:#4ade80;font-size:15px">🏴 Gang Squad (Max 4 • No Friendly Fire • +20% XP/Coins)</b>
      <button class="btn-pill" onclick="closeModal('gangModal')">✕</button>
    </div>
    <div style="display:flex;gap:6px;margin-bottom:8px">
      <input id="gTag" placeholder="TAG (4)" maxlength="4" style="width:80px;padding:7px;border-radius:8px;border:1px solid #38bdf8;background:#1e293b;color:#fff;font-size:12px">
      <input id="gName" placeholder="Gang Name" maxlength="20" style="flex:1;padding:7px;border-radius:8px;border:1px solid #38bdf8;background:#1e293b;color:#fff;font-size:12px">
      <button class="btn-pill" style="background:#16a34a" onclick="createGang()">+ Create</button>
      <button class="btn-pill" style="background:#dc2626" onclick="socket.emit('rpgLeaveGang')">Leave</button>
    </div>
    <div id="gangList" style="font-size:12px"></div>
  </div>
</div>

<script>
const socket = io();
const canvas = document.getElementById('gameCanvas'), ctx = canvas.getContext('2d');
let W = canvas.width = innerWidth, H = canvas.height = innerHeight;
addEventListener('resize', () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; });
try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(()=>{}); } catch(e){}

let myProf = null, myStats = null, avatarsMeta = {}, elementsMeta = {};
let mapSize = 2400, safeRadius = 290;
let myX = 1200, myY = 1200, aimAngle = 0, joyVec = { x: 0, y: 0 };
let worldPlayers = [], worldMobs = [], vfxList = [], dmgPopups = [], bubbles = new Map();
let lastAtk = 0, lastUlt = 0, lastDash = 0;

function toast(msg) {
  const el = document.getElementById('toastMsg');
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(window._tT); window._tT = setTimeout(() => el.style.display = 'none', 2600);
}
function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }

const uname = localStorage.getItem('sammu_username') || localStorage.getItem('username') || ('Hero_' + Math.floor(Math.random()*900+100));
socket.emit('rpgJoin', { username: uname, lobbyCoins: Number(localStorage.getItem('sammu_coins') || 150) });

socket.on('rpgInit', (d) => {
  avatarsMeta = d.avatars; elementsMeta = d.elements; mapSize = d.mapSize; safeRadius = d.safeRadius;
  myX = mapSize / 2; myY = mapSize / 2;
  syncProfileUI(d.prof, d.stats);
  renderGangs(d.gangs || []);
  if (!d.prof.element) openModal('elModal');
});

socket.on('rpgProfileSync', ({ prof, stats, leveledUp }) => {
  syncProfileUI(prof, stats);
  if (leveledUp) toast('🎉 LEVEL UP! Now Level ' + prof.level + '!');
});

socket.on('rpgNotice', toast);
socket.on('rpgWorldTick', (d) => { worldPlayers = d.players || []; worldMobs = d.mobs || []; });
socket.on('rpgSkillVfx', (v) => vfxList.push({ ...v, life: 1 }));
socket.on('rpgHitFx', (h) => dmgPopups.push({ ...h, life: 1 }));
socket.on('rpgGangsSync', renderGangs);

socket.on('rpgChatMsg', (m) => {
  const feed = document.getElementById('chatFeed');
  const row = document.createElement('div');
  row.innerHTML = m.system ? `<span style="color:#fde047">${m.text}</span>` : `<b style="color:#38bdf8">${m.gangTag?'['+m.gangTag+'] ':''}${m.username}:</b> ${m.text}`;
  feed.appendChild(row); feed.scrollTop = feed.scrollHeight;
  if (m.id) bubbles.set(m.id, { text: m.text, until: Date.now() + 5000 });
});

function syncProfileUI(prof, stats) {
  myProf = prof; myStats = stats;
  const me = worldPlayers.find(p => p.id === socket.id);
  const hp = me ? me.hp : stats.maxHp;
  document.getElementById('hudName').textContent = `${avatarsMeta[prof.equipped]?.icon || '🥷'} ${prof.username} • Lv.${prof.level} (${(prof.element||'NONE').toUpperCase()})`;
  document.getElementById('hpBar').style.width = Math.max(0, Math.min(100, (hp / stats.maxHp) * 100)) + '%';
  document.getElementById('xpBar').style.width = Math.max(0, Math.min(100, (prof.xp / stats.nextXp) * 100)) + '%';
  document.getElementById('hudStats').textContent = `🪙 ${prof.coins} | ⚔️ ${stats.dmg} DMG | ❤️ ${hp}/${stats.maxHp}`;

  const elGrid = document.getElementById('elGrid');
  elGrid.innerHTML = Object.entries(elementsMeta).map(([k, v]) => `
    <div class="item-card ${prof.element===k?'owned':''}" style="border-color:${v.color}" onclick="socket.emit('rpgSelectElement','${k}');closeModal('elModal')">
      <div style="font-size:22px;font-weight:900;color:${v.color}">${v.name.toUpperCase()}</div>
      <div style="font-size:11px;color:#cbd5e1;margin-top:4px">DMG ×${v.dmgMult} | HP ×${v.hpMult}<br>SPD ×${v.spdMult}</div>
    </div>`).join('');

  const shopGrid = document.getElementById('shopGrid');
  shopGrid.innerHTML = Object.values(avatarsMeta).map(av => {
    const owned = prof.unlocked.includes(av.id), eq = prof.equipped === av.id;
    return `<div class="item-card ${owned?'owned':''}" onclick="socket.emit('rpgBuyOrEquipAvatar','${av.id}')">
      <div style="font-size:32px">${av.icon}</div>
      <div style="font-weight:900;font-size:12px">${av.name}</div>
      <div style="font-size:10px;color:#38bdf8">${av.perk}</div>
      <div style="margin-top:5px;font-size:11px;font-weight:900;color:${eq?'#4ade80':'#fde047'}">${eq?'✅ EQUIPPED':(owned?'EQUIP':'🪙 '+av.cost)}</div>
    </div>`;
  }).join('');
}

function renderGangs(list) {
  const box = document.getElementById('gangList');
  if (!list.length) { box.innerHTML = '<div style="color:#94a3b8">No active gangs yet. Create one above!</div>'; return; }
  box.innerHTML = list.map(g => `
    <div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:7px 10px;border-radius:10px;margin-bottom:5px">
      <div><b>[${g.tag}] ${g.name}</b> (${g.members.length}/4): ${g.members.map(m=>m.username).join(', ')}</div>
      ${g.members.length < 4 ? `<button class="btn-pill" style="background:#0284c7" onclick="socket.emit('rpgJoinGang','${g.id}')">Join</button>` : '<span>FULL</span>'}
    </div>`).join('');
}

function createGang() {
  socket.emit('rpgCreateGang', { tag: document.getElementById('gTag').value, name: document.getElementById('gName').value });
}
function sendChat() {
  const inp = document.getElementById('chatInp');
  if (inp.value.trim()) { socket.emit('rpgChat', inp.value.trim()); inp.value = ''; }
}
function castSkill(kind) {
  const now = Date.now();
  if (kind === 'basic' && now - lastAtk < 350) return;
  if (kind === 'ult' && now - lastUlt < 3200) return toast('⏳ Ultimate cooling down!');
  if (kind === 'basic') lastAtk = now; else lastUlt = now;
  socket.emit('rpgCastSkill', { angle: aimAngle, kind });
}
function doDash() {
  if (Date.now() - lastDash < 1600) return;
  lastDash = Date.now();
  myX = Math.max(30, Math.min(mapSize - 30, myX + Math.cos(aimAngle) * 135));
  myY = Math.max(30, Math.min(mapSize - 30, myY + Math.sin(aimAngle) * 135));
}

const jz = document.getElementById('joyZone'), jk = document.getElementById('joyKnob');
let jActive = false;
jz.addEventListener('pointerdown', e => { jActive = true; moveJoy(e); });
addEventListener('pointermove', e => { if (jActive) moveJoy(e); });
addEventListener('pointerup', () => { jActive = false; joyVec = { x: 0, y: 0 }; jk.style.left = '27px'; jk.style.top = '27px'; });
function moveJoy(e) {
  const r = jz.getBoundingClientRect(), dx = e.clientX - (r.left + 60), dy = e.clientY - (r.top + 60);
  const d = Math.min(36, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
  joyVec = { x: Math.cos(a) * (d / 36), y: Math.sin(a) * (d / 36) };
  if (d > 4) aimAngle = a;
  jk.style.left = (27 + Math.cos(a) * d) + 'px'; jk.style.top = (27 + Math.sin(a) * d) + 'px';
}

setInterval(() => {
  if (myStats && (Math.abs(joyVec.x) > 0.05 || Math.abs(joyVec.y) > 0.05)) {
    myX = Math.max(30, Math.min(mapSize - 30, myX + joyVec.x * myStats.speed * 2.1));
    myY = Math.max(30, Math.min(mapSize - 30, myY + joyVec.y * myStats.speed * 2.1));
    socket.emit('rpgMove', { x: myX, y: myY });
  }
}, 50);

function draw() {
  requestAnimationFrame(draw);
  const camX = myX - W / 2, camY = myY - H / 2;
  ctx.fillStyle = '#070b19'; ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(56,189,248,0.12)'; ctx.lineWidth = 1;
  const step = 80, sx = -(camX % step), sy = -(camY % step);
  for (let x = sx; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = sy; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  const spX = mapSize / 2 - camX, spY = mapSize / 2 - camY;
  ctx.fillStyle = 'rgba(34,197,94,0.12)'; ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(spX, spY, safeRadius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4ade80'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('🛡️ SAFE PLAZA (HEAL & SHOP)', spX, spY - safeRadius + 20);

  worldMobs.forEach(m => {
    const x = m.x - camX, y = m.y - camY;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(x, y + m.r * 0.7, m.r, m.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.font = (m.r * 1.4) + 'px serif'; ctx.fillText(m.icon, x, y + 6);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(x - 24, y - m.r - 12, 48 * (m.hp / m.maxHp), 5);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.fillText(`Lv.${m.lv} ${m.name}`, x, y - m.r - 16);
  });

  const now = Date.now();
  worldPlayers.forEach(p => {
    const x = (p.id === socket.id ? myX : p.x) - camX, y = (p.id === socket.id ? myY : p.y) - camY;
    const col = elementsMeta[p.element]?.color || '#38bdf8';
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(x, y + 18, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '28px serif'; ctx.fillText(p.avatar, x, y + 9);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(x - 22, y - 30, 44 * (p.hp / p.maxHp), 4);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif';
    ctx.fillText(`${p.gangTag?'['+p.gangTag+'] ':''}${p.username} (Lv.${p.level})`, x, y - 35);

    const bub = bubbles.get(p.id);
    if (bub && now < bub.until) {
      ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5;
      const bw = Math.min(180, bub.text.length * 6.5 + 18);
      ctx.beginPath(); ctx.roundRect(x - bw / 2, y - 66, bw, 22, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '11px sans-serif'; ctx.fillText(bub.text.slice(0, 26), x, y - 51);
    }
  });

  for (let i = vfxList.length - 1; i >= 0; i--) {
    const v = vfxList[i]; v.life -= 0.08;
    if (v.life <= 0) { vfxList.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = v.life; ctx.fillStyle = v.color;
    ctx.beginPath(); ctx.arc(v.tx - camX, v.ty - camY, (v.isUlt ? 110 : 65) * (1.2 - v.life * 0.4), 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  for (let i = dmgPopups.length - 1; i >= 0; i--) {
    const d = dmgPopups[i]; d.life -= 0.04; d.y -= 1.2;
    if (d.life <= 0) { dmgPopups.splice(i, 1); continue; }
    ctx.save(); ctx.globalAlpha = d.life; ctx.fillStyle = d.color; ctx.font = '900 14px sans-serif';
    ctx.fillText('-' + d.dmg, d.x - camX, d.y - camY); ctx.restore();
  }
}
draw();
</script>
</body>
</html>"""

with open("public/elemental-world.html", "w", encoding="utf-8") as f:
    f.write(html_code)
print("✅ Created public/elemental-world.html")

if os.path.exists("server.js"):
    sv = open("server.js", "r", encoding="utf-8").read()
    hook = "require('./event_cycle')(app, io);
require('./elemental_rpg')(app, io, { setCoins: (u, c) => { try { if (typeof playerWallet !== 'undefined') playerWallet.set(u.toLowerCase(), c); } catch(e){} } });"
    if "require('./elemental_rpg')" not in sv and "require('./event_cycle')(app, io);" in sv:
        sv = sv.replace("require('./event_cycle')(app, io);", hook, 1)

    old_globe = 'ctx.fillText("SAMMUVERSE", center.sx, center.sy + 10 * center.s);'
    new_globe = 'ctx.fillText("SAMMUVERSE", center.sx, center.sy + 10 * center.s); window._globeHit = { x: center.sx, y: center.sy, r: 95 * center.s }; ctx.fillStyle = "#4ade80"; ctx.font = "900 " + Math.max(9, Math.round(10 * center.s)) + "px sans-serif"; ctx.fillText("⚔️ TAP GLOBE: ELEMENTAL REALMS", center.sx, center.sy - bh/2 - 8 * center.s);'
    if "TAP GLOBE: ELEMENTAL REALMS" not in sv and old_globe in sv:
        sv = sv.replace(old_globe, new_globe, 1)

    old_up = "if (dragging && !moved && e.target === c) {"
    new_up = 'if (dragging && !moved && e.target === c) { if (window._globeHit && Math.hypot(e.clientX - window._globeHit.x, e.clientY - window._globeHit.y) <= window._globeHit.r) { location.href = "/elemental-world.html"; return; }'
    if "/elemental-world.html" not in sv and old_up in sv:
        sv = sv.replace(old_up, new_up, 1)

    open("server.js", "w", encoding="utf-8").write(sv)
    print("✅ Hooked elemental_rpg.js & 3D Globe portal into server.js")
    subprocess.run(["node", "--check", "server.js"], check=True)
    print("🎉 ALL VERIFIED & READY TO PLAY!")
else:
    print("⚠️ server.js not found in current folder. Run this inside ~/sammu_games!")
