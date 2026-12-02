import os

os.makedirs("public", exist_ok=True)

html_content = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Sammu City V4: Ultimate Open World</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;user-select:none;font-family:system-ui,-apple-system,sans-serif}
html,body{width:100%;height:100%;overflow:hidden;background:#050811;color:#fff}
#cityCanvas{display:block;width:100vw;height:100vh;touch-action:none}
@media(orientation:portrait){#portraitWarn{display:flex!important}}
.pill{background:rgba(15,23,42,.92);border:1.5px solid #38bdf8;color:#fff;border-radius:9px;padding:5px 9px;font-size:11px;font-weight:900;cursor:pointer}
.tab-btn{flex:1;padding:7px 4px;border-radius:8px;border:1px solid #38bdf8;background:#1e293b;color:#fff;font-size:11px;font-weight:900;cursor:pointer}
.tab-btn.active{background:#38bdf8;color:#090d16}
</style>
</head>
<body>
<canvas id="cityCanvas"></canvas>

<div id="portraitWarn" style="display:none;position:fixed;inset:0;background:rgba(5,8,18,.97);z-index:999;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px">
  <div style="font-size:48px">📱🔄</div>
  <h2 style="color:#facc15;margin:8px 0">Rotate Phone to Landscape</h2>
  <p style="font-size:13px;color:#cbd5e1">Sammu City V4 plays in full-screen landscape open world!</p>
</div>

<!-- TOP LEFT HUD -->
<div style="position:fixed;top:10px;left:10px;z-index:50;width:275px;max-width:44vw">
  <div style="display:flex;gap:4px;margin-bottom:4px;flex-wrap:wrap">
    <button class="pill" onclick="const b=document.getElementById('rbxBox');b.style.display=b.style.display==='none'?'flex':'none'">💬 Chat</button>
    <button class="pill" style="background:linear-gradient(90deg,#7c3aed,#ec4899);border-color:#f472b6" onclick="toggleDj()">🎧 Phonk DJ</button>
    <button id="pvpBtn" class="pill" onclick="state.pvp=!state.pvp;save();hud()">🛡️ PvP: OFF</button>
    <button class="pill" style="background:#7f1d1d;border-color:#f87171" onclick="location.href='/'">🚪</button>
  </div>
  <div id="rbxBox" style="display:flex;flex-direction:column;background:rgba(9,13,22,.82);border:1px solid rgba(56,189,248,.35);border-radius:10px;padding:6px;height:106px">
    <div id="rbxLog" style="flex:1;overflow-y:auto;font-size:11px;line-height:1.35;margin-bottom:4px"></div>
    <form id="rbxForm" style="display:flex;gap:4px">
      <input id="rbxIn" placeholder="Tap to chat..." style="flex:1;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:4px 7px;color:#fff;font-size:11px;user-select:text">
      <button type="submit" style="background:#0284c7;border:none;border-radius:6px;padding:4px 8px;color:#fff;font-weight:bold">➤</button>
    </form>
  </div>
</div>

<!-- TOP RIGHT HUD -->
<div style="position:fixed;top:10px;right:10px;z-index:50;display:flex;flex-direction:column;align-items:flex-end;gap:5px">
  <div style="display:flex;align-items:center;gap:8px;background:rgba(15,23,42,.94);border:1.5px solid #facc15;border-radius:14px;padding:5px 10px">
    <canvas id="hudPreview" width="46" height="46" style="border-radius:10px;background:#090d16;border:1px solid #38bdf8"></canvas>
    <div>
      <div style="display:flex;align-items:center;gap:5px">
        <span id="hudName" style="font-size:12px;font-weight:900">Citizen</span>
        <span id="hudLv" style="background:#facc15;color:#090d16;font-size:9px;font-weight:900;padding:1px 5px;border-radius:5px">Lv.1</span>
      </div>
      <div id="hudBadge" style="font-size:9px;color:#38bdf8;font-weight:bold">STREET RIDER</div>
      <div style="width:124px;height:6px;background:#1e293b;border-radius:99px;overflow:hidden;margin-top:3px">
        <div id="hpFill" style="width:100%;height:100%;background:#22c55e"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:9px;margin-top:2px">
        <span id="hpTxt">120/120</span>
        <span id="hudCoins" style="color:#fde047;font-weight:bold">2000 🪙</span>
      </div>
    </div>
  </div>
  <div style="display:flex;gap:5px">
    <button class="pill" style="background:linear-gradient(90deg,#0284c7,#6366f1);border-color:#38bdf8;padding:6px 11px" onclick="useOmega()">💠 OMEGA</button>
    <button class="pill" style="background:linear-gradient(90deg,#9333ea,#ec4899);border-color:#facc15;padding:6px 11px" onclick="openMenu('avatars')">🎒 MENU</button>
  </div>
</div>

<!-- JOYSTICK & ACTION BUTTONS -->
<div id="joyZone" style="position:fixed;bottom:18px;left:18px;width:112px;height:112px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(56,189,248,.5);z-index:50;display:flex;align-items:center;justify-content:center">
  <div id="joyKnob" style="width:44px;height:44px;border-radius:50%;background:rgba(56,189,248,.85);border:2px solid #fff"></div>
</div>
<div style="position:fixed;bottom:18px;right:18px;z-index:50;display:flex;align-items:flex-end;gap:10px">
  <button onclick="dashUntil=Date.now()+360" style="width:54px;height:54px;border-radius:50%;background:#0284c7;border:2px solid #fff;color:#fff;font-weight:900;font-size:11px">💨 DASH</button>
  <button onclick="attack(true)" style="width:62px;height:62px;border-radius:50%;background:linear-gradient(135deg,#eab308,#ec4899);border:2px solid #fff;color:#fff;font-weight:900;font-size:11px">✨ POWER</button>
  <button onclick="attack(false)" style="width:72px;height:72px;border-radius:50%;background:#dc2626;border:2px solid #fff;color:#fff;font-weight:900;font-size:12px">⚔️ HIT</button>
</div>

<div id="toast" style="display:none;position:fixed;bottom:104px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,.96);border:1.5px solid #facc15;color:#fde047;padding:7px 16px;border-radius:999px;font-size:12px;font-weight:900;z-index:80"></div>

<!-- MENU MODAL -->
<div id="drawer" style="display:none;position:fixed;inset:0;background:rgba(5,8,18,.92);z-index:90;align-items:center;justify-content:center;padding:12px">
  <div style="background:#0f172a;border:2px solid #38bdf8;border-radius:16px;padding:12px;width:95%;max-width:620px;max-height:88vh;overflow-y:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <span style="font-weight:900;font-size:14px;color:#38bdf8">🏙️ SAMMU CITY V4 HUB</span>
      <button onclick="document.getElementById('drawer').style.display='none'" style="background:#ef4444;border:none;color:#fff;border-radius:7px;padding:4px 10px;font-weight:bold">✕</button>
    </div>
    <div style="display:flex;gap:4px;margin-bottom:10px;flex-wrap:wrap">
      <button class="tab-btn active" id="t_avatars" onclick="openMenu('avatars')">🎭 Avatars</button>
      <button class="tab-btn" id="t_omega" onclick="openMenu('omega')">💠 Omega & Power</button>
      <button class="tab-btn" id="t_garage" onclick="openMenu('garage')">🏎️ Garage</button>
      <button class="tab-btn" id="t_empire" onclick="openMenu('empire')">🏢 Empire</button>
      <button class="tab-btn" id="t_tp" onclick="openMenu('tp')">🗺️ Teleport</button>
    </div>
    <div id="dBody"></div>
  </div>
</div>

<script src="/socket.io/socket.io.js"></script>
<script>
if(!CanvasRenderingContext2D.prototype.roundRect){CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){r=Math.min(r||0,w/2,h/2);this.beginPath();this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath();return this;};}

const AVATARS = [
  { id:'biker', name:'Street Rider', reqLv:1, host:false, body:'#0284c7', accent:'#38bdf8', hair:'#0f172a', gear:'visor', role:'Lv.1 Starter' },
  { id:'ninja', name:'Shadow Shinobi', reqLv:3, host:false, body:'#4c1d95', accent:'#c084fc', hair:'#1e1b4b', gear:'katana', role:'Lv.3 Unlock' },
  { id:'hacker', name:'Cyber Netrunner', reqLv:6, host:false, body:'#065f46', accent:'#34d399', hair:'#022c22', gear:'holo', role:'Lv.6 Unlock' },
  { id:'inferno', name:'Inferno Striker', reqLv:10, host:false, body:'#9a3412', accent:'#fb923c', hair:'#7c2d12', gear:'flame', role:'Lv.10 Unlock' },
  { id:'raijin', name:'Thunder Raijin', reqLv:15, host:false, body:'#1e3a8a', accent:'#facc15', hair:'#fef08a', gear:'drums', role:'Lv.15 Unlock' },
  { id:'dragon', name:'Dragon Sovereign', reqLv:20, host:false, body:'#991b1b', accent:'#facc15', hair:'#450a0a', gear:'horns', role:'Lv.20 Unlock' },
  { id:'void', name:'Void Monarch', reqLv:25, host:false, body:'#311042', accent:'#e879f9', hair:'#090d16', gear:'orb', role:'Lv.25 Unlock' },
  { id:'cosmic', name:'Cosmic Ascendant', reqLv:30, host:false, body:'#1d4ed8', accent:'#67e8f9', hair:'#e0f2fe', gear:'halo', role:'Lv.30 Master' },
  { id:'milly_queen', name:'Milly: YouTube Queen', reqLv:1, host:true, body:'#db2777', accent:'#facc15', hair:'#fde047', gear:'yt', role:'Host Only' },
  { id:'moon_medic', name:'Dr. Moon: Lunar Empress', reqLv:1, host:true, body:'#059669', accent:'#a7f3d0', hair:'#f8fafc', gear:'moon', role:'Host Only' },
  { id:'mahavishnu', name:'MahaVishnu: Supreme OP+', reqLv:1, host:true, body:'#1d4ed8', accent:'#facc15', hair:'#0f172a', gear:'vishnu', role:'Host Only' },
  { id:'zoro_hell', name:'Zoro: King of Hell', reqLv:1, host:true, body:'#064e3b', accent:'#4ade80', hair:'#16a34a', gear:'swords3', role:'Host Only' },
  { id:'antim_poke', name:'Antim: PokeKing', reqLv:1, host:true, body:'#b91c1c', accent:'#facc15', hair:'#090d16', gear:'pokeball', role:'Host Only' },
  { id:'mahadev_lord', name:'Mahadev: Tandava Lord', reqLv:1, host:true, body:'#312e81', accent:'#38bdf8', hair:'#0f172a', gear:'trishul', role:'Host Only' }
];

const VEHICLES = [
  { id:'none', name:'On Foot', cost:0, spd:1.0, col:'#94a3b8' },
  { id:'bike', name:'🏍️ Neon Superbike', cost:800, spd:1.45, col:'#38bdf8' },
  { id:'car', name:'🏎️ Cyber Drift GT', cost:2500, spd:1.8, col:'#f43f5e' },
  { id:'mech', name:'🤖 Titan Hover Mech', cost:6000, spd:2.1, col:'#facc15' }
];

let state = Object.assign({
  avatar:'biker', level:1, xp:0, coins:2000, pvp:false, hasOmega:false,
  unlockedHosts:[], atkLv:1, ownedVeh:['none'], activeVeh:'none', ownedProps:[]
}, JSON.parse(localStorage.getItem('sammu_city_v4')||'{}'));
const save = () => localStorage.setItem('sammu_city_v4', JSON.stringify(state));

const cv = document.getElementById('cityCanvas'), ctx = cv.getContext('2d');
const resize = () => { cv.width = innerWidth; cv.height = innerHeight; }; addEventListener('resize', resize); resize();
const myName = (localStorage.getItem('sammu_username') || localStorage.getItem('username') || 'Citizen_' + Math.floor(Math.random()*900+100)).trim();
let me = { x:1580, y:1080, hp:120, maxHp:120, moving:false }, joy = { dx:0, dy:0 }, dashUntil = 0, omegaUntil = 0, fx = [], drops = [];

function toast(m){ const t=document.getElementById('toast'); t.textContent=m; t.style.display='block'; clearTimeout(t._t); t._t=setTimeout(()=>t.style.display='none',2600); }
function logChat(u,m,c){ const l=document.getElementById('rbxLog'), d=document.createElement('div'); d.innerHTML=`<b style="color:${c||'#38bdf8'}">${u}:</b> ${m}`; l.appendChild(d); l.scrollTop=l.scrollHeight; }
document.getElementById('rbxForm').onsubmit = e => { e.preventDefault(); const i=document.getElementById('rbxIn'); if(i.value.trim()){ logChat(myName,i.value.trim(),'#fde047'); i.value=''; } };

function drawAvatar(c, x, y, id, t, moving, pvp, omega, vehId) {
  const av = AVATARS.find(a => a.id === id) || AVATARS[0];
  const sw = moving ? Math.sin(t * 14) * 6 : Math.sin(t * 3) * 1.5;
  c.save(); c.translate(x, y);

  if (vehId && vehId !== 'none') {
    const v = VEHICLES.find(v => v.id === vehId) || VEHICLES[0];
    c.fillStyle = '#0f172a'; c.beginPath(); c.roundRect(-24, 4, 48, 16, 8); c.fill();
    c.strokeStyle = v.col; c.lineWidth = 2.5; c.strokeRect(-24, 4, 48, 16);
    c.fillStyle = v.col; c.beginPath(); c.arc(-16, 20, 6, 0, Math.PI*2); c.arc(16, 20, 6, 0, Math.PI*2); c.fill();
    c.translate(0, -6);
  }

  if (omega || av.gear === 'vishnu' || av.gear === 'halo') {
    const g = c.createRadialGradient(0, -14, 4, 0, -14, 48);
    g.addColorStop(0, omega ? 'rgba(250,204,21,0.72)' : 'rgba(56,189,248,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, -14, 48, 0, Math.PI * 2); c.fill();
  }
  if (!pvp) { c.strokeStyle = 'rgba(56,189,248,0.45)'; c.lineWidth = 2; c.beginPath(); c.arc(0, -10, 32, 0, Math.PI * 2); c.stroke(); }

  c.fillStyle = '#0f172a';
  c.fillRect(-8, 3, 6, 14 + sw * 0.4); c.fillRect(2, 3, 6, 14 - sw * 0.4);
  c.fillStyle = av.accent;
  c.fillRect(-8, 13 + sw * 0.4, 6, 4); c.fillRect(2, 13 - sw * 0.4, 6, 4);

  if (av.gear === 'vishnu') {
    c.strokeStyle = '#38bdf8'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-10, -14); c.lineTo(-26, -26); c.moveTo(10, -14); c.lineTo(26, -26); c.stroke();
    c.save(); c.translate(-29, -30); c.rotate(t * 9); c.strokeStyle = '#facc15'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(0, 0, 8, 0, Math.PI * 2); c.stroke();
    for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.moveTo(Math.cos(a)*5,Math.sin(a)*5);c.lineTo(Math.cos(a)*11,Math.sin(a)*11);c.stroke();}
    c.restore();
    c.fillStyle = '#f8fafc'; c.beginPath(); c.ellipse(29, -29, 5, 8, 0.5, 0, Math.PI * 2); c.fill();
  }

  c.fillStyle = av.body; c.beginPath(); c.roundRect(-11, -18, 22, 22, 6); c.fill();
  c.strokeStyle = omega ? '#facc15' : av.accent; c.lineWidth = 2; c.strokeRect(-11, -18, 22, 22);
  c.fillStyle = omega ? '#fef08a' : av.accent; c.beginPath(); c.arc(0, -8, 3.5, 0, Math.PI * 2); c.fill();

  c.strokeStyle = av.accent; c.lineWidth = 4.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-12, -13); c.lineTo(-17, -2 - sw * 0.5); c.stroke();
  c.beginPath(); c.moveTo(12, -13); c.lineTo(17, -2 + sw * 0.5); c.stroke();

  if (av.gear === 'katana' || av.gear === 'swords3') {
    c.strokeStyle = '#e2e8f0'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(17, -2 + sw * 0.5); c.lineTo(32, -18); c.stroke();
    if (av.gear === 'swords3') {
      c.strokeStyle = '#4ade80';
      c.beginPath(); c.moveTo(-17, -2 - sw * 0.5); c.lineTo(-32, -18); c.moveTo(-18, -24); c.lineTo(18, -24); c.stroke();
    }
  } else if (av.gear === 'trishul') {
    c.strokeStyle = '#facc15'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(18, 12); c.lineTo(18, -36); c.moveTo(13, -30); c.lineTo(13, -38); c.moveTo(23, -30); c.lineTo(23, -38); c.stroke();
  } else if (av.gear === 'pokeball') {
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(21, -6, 6, Math.PI, Math.PI*2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(21, -6, 6, 0, Math.PI); c.fill();
  } else if (av.gear === 'orb') {
    c.fillStyle = '#a855f7'; c.beginPath(); c.arc(22, -6 + Math.sin(t*6)*4, 5, 0, Math.PI*2); c.fill();
  }

  c.fillStyle = av.gear === 'vishnu' ? '#38bdf8' : '#fde68a';
  c.beginPath(); c.arc(0, -27, 9.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = av.hair; c.beginPath(); c.arc(0, -29, 10, Math.PI, Math.PI * 2); c.fill();
  if (av.gear === 'visor') { c.fillStyle = '#38bdf8'; c.fillRect(-7, -29, 14, 4); }
  else { c.fillStyle = omega ? '#fef08a' : av.accent; c.fillRect(-5, -28, 3, 2.5); c.fillRect(2, -28, 3, 2.5); }

  if (av.gear === 'horns') { c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(-8,-35); c.lineTo(-13,-45); c.lineTo(-4,-37); c.moveTo(8,-35); c.lineTo(13,-45); c.lineTo(4,-37); c.fill(); }
  else if (av.gear === 'drums') { c.strokeStyle = '#facc15'; c.lineWidth = 2; c.beginPath(); c.arc(0, -22, 22, Math.PI*1.1, Math.PI*1.9); c.stroke(); }
  else if (av.gear === 'moon') { c.strokeStyle = '#a7f3d0'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -42, 6, 0.4, Math.PI * 1.6); c.stroke(); }
  else if (av.gear === 'yt') { c.fillStyle = '#ef4444'; c.fillRect(16, -28 + Math.sin(t*5)*4, 12, 8); }
  else if (av.host || omega) { c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(-7,-36); c.lineTo(0,-47); c.lineTo(7,-36); c.closePath(); c.fill(); }
  c.restore();
}

const NPCS = [
  { name:'🥊 Punch Bag', x:1350, y:320, hp:200, max:200, xp:35, coins:50, hx:1350, hy:320 },
  { name:'🪵 Dojo Master', x:1600, y:260, hp:300, max:300, xp:55, coins:80, hx:1600, hy:260 },
  { name:'🥷 Rogue Bandit', x:520, y:1080, hp:260, max:260, xp:65, coins:130, aggro:true, hx:520, hy:1080 },
  { name:'🤖 Cyber Guard', x:2500, y:500, hp:420, max:420, xp:95, coins:220, aggro:true, hx:2500, hy:500 },
  { name:'👑 BOSS: ZOROMON', x:2580, y:1680, hp:1600, max:1600, xp:380, coins:900, aggro:true, boss:true, hx:2580, hy:1680 },
  { name:'🐉 BOSS: ABYSS DRAGON', x:580, y:1780, hp:2400, max:2400, xp:550, coins:1400, aggro:true, boss:true, hx:580, hy:1780 }
];

function gain(xp, coins) {
  state.xp += xp; state.coins += coins;
  while (state.xp >= state.level * 100) { state.xp -= state.level * 100; state.level++; toast('🎉 LEVEL UP! Reached Lv.' + state.level); }
  save(); hud();
}

function attack(isPower) {
  const om = Date.now() < omegaUntil;
  const dmg = Math.round(((isPower ? 70 : 32) + state.level * 8 + state.atkLv * 15) * (om ? 2.5 : 1));
  fx.push({ x:me.x, y:me.y, r:isPower?135:75, col:om?'#facc15':(isPower?'#ec4899':'#38bdf8'), until:Date.now()+380 });
  NPCS.forEach(n => {
    if (n.hp > 0 && Math.hypot(n.x - me.x, n.y - me.y) < (isPower ? 185 : 115)) {
      n.hp = Math.max(0, n.hp - dmg);
      if (n.hp === 0) {
        gain(n.xp, n.coins);
        logChat('🏙️ CITY', `Defeated ${n.name} (+${n.coins}🪙, +${n.xp} XP)!`, '#4ade80');
        setTimeout(() => { n.hp = n.max; n.x = n.hx; n.y = n.hy; }, 7000);
      }
    }
  });
}

function useOmega() {
  if (!state.hasOmega && !state.unlockedHosts.includes('mahavishnu')) { openMenu('omega'); return toast('🔒 Craft the Omega Stone first!'); }
  omegaUntil = Date.now() + 20000; me.hp = me.maxHp; toast('💠⚡ OMEGA STONE AWAKENED (20s)!');
}

let djTimer = null, djCtx = null;
function toggleDj() {
  if (djTimer) { clearInterval(djTimer); djTimer = null; return toast('🔇 Phonk DJ Off'); }
  djCtx = djCtx || new (window.AudioContext || window.webkitAudioContext)();
  if (djCtx.state === 'suspended') djCtx.resume();
  let s = 0; const notes = [110, 110, 130.8, 146.8];
  djTimer = setInterval(() => {
    const now = djCtx.currentTime, o = djCtx.createOscillator(), g = djCtx.createGain();
    o.type = s % 4 === 0 ? 'sine' : 'square'; o.frequency.setValueAtTime(s % 4 === 0 ? 120 : notes[s % 4], now);
    g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    o.connect(g); g.connect(djCtx.destination); o.start(now); o.stop(now + 0.21); s++;
  }, 210);
  toast('🎧 Phonk DJ Beat Live!');
}

function hud() {
  me.maxHp = 120 + (state.level - 1) * 15; if (me.hp > me.maxHp) me.hp = me.maxHp;
  const om = Date.now() < omegaUntil, av = AVATARS.find(a => a.id === state.avatar) || AVATARS[0];
  document.getElementById('hudName').textContent = myName;
  document.getElementById('hudLv').textContent = 'Lv.' + state.level;
  document.getElementById('hudBadge').textContent = om ? `💠 OMEGA ACTIVE (${Math.ceil((omegaUntil-Date.now())/1000)}s)` : av.name.toUpperCase();
  document.getElementById('hudBadge').style.color = om ? '#facc15' : '#38bdf8';
  document.getElementById('hpFill').style.width = (me.hp / me.maxHp) * 100 + '%';
  document.getElementById('hpTxt').textContent = `${Math.round(me.hp)}/${me.maxHp}`;
  document.getElementById('hudCoins').textContent = state.coins + ' 🪙';
  document.getElementById('pvpBtn').textContent = state.pvp ? '⚔️ PvP: ON' : '🛡️ PvP: OFF';
  const pc = document.getElementById('hudPreview').getContext('2d'); pc.clearRect(0, 0, 46, 46);
  drawAvatar(pc, 23, 35, state.avatar, 0, false, state.pvp, om, 'none');
}

function openMenu(tab) {
  document.getElementById('drawer').style.display = 'flex';
  ['avatars','omega','garage','empire','tp'].forEach(t => document.getElementById('t_'+t).classList.toggle('active', t === tab));
  const b = document.getElementById('dBody');
  if (tab === 'avatars') {
    const visible = AVATARS.filter(a => !a.host || state.unlockedHosts.includes(a.id));
    b.innerHTML = `<div style="display:flex;gap:6px;margin-bottom:8px;background:#1e293b;padding:7px;border-radius:10px;border:1px solid #facc15">
      <input id="hcIn" placeholder="Host Secret Code..." style="flex:1;background:#090d16;border:1px solid #475569;color:#fff;padding:6px;border-radius:7px;font-size:11px;user-select:text">
      <button onclick="unlockHost(document.getElementById('hcIn').value)" style="background:#facc15;color:#090d16;border:none;border-radius:7px;padding:6px 12px;font-weight:900;font-size:11px">🔓</button>
    </div>` + visible.map(a => {
      const ok = a.host ? true : (state.level >= a.reqLv || state.unlockedHosts.includes('mahavishnu'));
      const eq = state.avatar === a.id;
      return `<div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:7px 9px;border-radius:9px;margin-bottom:5px;border:1.5px solid ${eq?'#facc15':(ok?'#38bdf8':'#334155')}">
        <div><b style="color:${a.host?'#facc15':'#fff'};font-size:12px">${a.name}</b><div style="font-size:10px;color:#94a3b8">${a.role}</div></div>
        <button onclick="if(${ok}){state.avatar='${a.id}';save();hud();openMenu('avatars');}else toast('🔒 Reach Lv.${a.reqLv}!')" style="background:${eq?'#16a34a':(ok?'#0284c7':'#475569')};border:none;color:#fff;padding:5px 10px;border-radius:7px;font-weight:bold;font-size:11px">${eq?'EQUIPPED':(ok?'EQUIP':'🔒 Lv.'+a.reqLv)}</button>
      </div>`;
    }).join('');
  } else if (tab === 'omega') {
    b.innerHTML = `<div style="background:#1e293b;padding:10px;border-radius:10px;border:1.5px solid #38bdf8;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
      <div><b style="color:#38bdf8">💠 OMEGA STONE</b><div style="font-size:11px;color:#cbd5e1">2.5x DMG, Speed & Golden Aura (20s)</div></div>
      <button onclick="if(!state.hasOmega&&state.coins>=1000){state.coins-=1000;state.hasOmega=true;save();hud();openMenu('omega');toast('💠 Omega Stone Crafted!');}" style="background:${state.hasOmega?'#16a34a':'#eab308'};color:${state.hasOmega?'#fff':'#090d16'};border:none;padding:7px 12px;border-radius:8px;font-weight:900">${state.hasOmega?'OWNED ✅':'1,000 🪙'}</button>
    </div>
    <div style="background:#1e293b;padding:10px;border-radius:10px;border:1.5px solid #f43f5e;display:flex;justify-content:space-between;align-items:center">
      <div><b style="color:#fda4af">⚔️ POWER LEVEL (Lv.${state.atkLv})</b><div style="font-size:11px;color:#cbd5e1">Permanent +15 HIT & +15 POWER DMG</div></div>
      <button onclick="const c=state.atkLv*250;if(state.coins>=c){state.coins-=c;state.atkLv++;save();hud();openMenu('omega');}" style="background:#dc2626;color:#fff;border:none;padding:7px 12px;border-radius:8px;font-weight:900">${state.atkLv*250} 🪙</button>
    </div>`;
  } else if (tab === 'garage') {
    b.innerHTML = VEHICLES.map(v => {
      const own = state.ownedVeh.includes(v.id), eq = state.activeVeh === v.id;
      return `<div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:9px;border-radius:9px;margin-bottom:6px">
        <div><b>${v.name}</b><div style="font-size:10px;color:#38bdf8">Speed Multiplier: ${v.spd}x</div></div>
        <button onclick="if(${own}){state.activeVeh='${v.id}';save();openMenu('garage');}else if(state.coins>=${v.cost}){state.coins-=${v.cost};state.ownedVeh.push('${v.id}');state.activeVeh='${v.id}';save();hud();openMenu('garage');}" style="background:${eq?'#16a34a':(own?'#0284c7':'#eab308')};color:${own?'#fff':'#090d16'};border:none;padding:6px 11px;border-radius:7px;font-weight:bold">${eq?'DRIVING':(own?'EQUIP':v.cost+' 🪙')}</button>
      </div>`;
    }).join('');
  } else if (tab === 'empire') {
    const props = [['cafe','☕ Neon Cyber Cafe',500,150],['dojo','⛩️ Grand Martial Dojo',1500,450],['tower','🏢 Sammu Skyscraper',5000,1600]];
    b.innerHTML = props.map(([id,n,cost,inc]) => {
      const own = state.ownedProps.includes(id);
      return `<div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:9px;border-radius:9px;margin-bottom:6px">
        <div><b>${n}</b><div style="font-size:10px;color:#4ade80">+${inc} 🪙 every 15s</div></div>
        <button onclick="if(!${own}&&state.coins>=${cost}){state.coins-=${cost};state.ownedProps.push('${id}');save();hud();openMenu('empire');}" style="background:${own?'#16a34a':'#eab308'};color:${own?'#fff':'#090d16'};border:none;padding:6px 11px;border-radius:7px;font-weight:bold">${own?'EARNING ✅':cost+' 🪙'}</button>
      </div>`;
    }).join('');
  } else {
    b.innerHTML = [['⛩️ Sacred Dojo',1600,420],['🏙️ Downtown Plaza',580,1120],['🏢 Empire Skyline',2550,520],['🏎️ Neon Highway (Zoromon)',2550,1680],['🐉 Abyssal Arena (Dragon)',580,1780]].map(([n,x,y]) =>
      `<div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:9px;border-radius:9px;margin-bottom:6px"><b>${n}</b><button onclick="me.x=${x};me.y=${y};document.getElementById('drawer').style.display='none'" style="background:#0284c7;color:#fff;border:none;padding:5px 12px;border-radius:7px;font-weight:bold">GO ⚡</button></div>`
    ).join('');
  }
}

window.unlockHost = function(raw) {
  const c = (raw || '').trim().toLowerCase();
  const map = { '#mahavishnu':'mahavishnu', '#milly':'milly_queen', '#moon':'moon_medic', '#zoro':'zoro_hell', '#antim':'antim_poke', '#mahadev':'mahadev_lord' };
  if (c === '#sammuall') { state.unlockedHosts = Object.values(map); state.hasOmega = true; state.coins += 50000; save(); hud(); openMenu('avatars'); toast('👑 All Host Avatars & Omega Unlocked!'); }
  else if (map[c]) { if (!state.unlockedHosts.includes(map[c])) state.unlockedHosts.push(map[c]); state.avatar = map[c]; save(); hud(); openMenu('avatars'); toast('🔓 Host Avatar Unlocked!'); }
  else toast('❌ Invalid Host Code');
};

setInterval(() => {
  let inc = 0;
  if (state.ownedProps.includes('cafe')) inc += 150;
  if (state.ownedProps.includes('dojo')) inc += 450;
  if (state.ownedProps.includes('tower')) inc += 1600;
  if (inc > 0) { state.coins += inc; save(); hud(); }
}, 15000);

setInterval(() => {
  if (drops.length < 4) {
    const spots = [['Neon Highway',2450,1650,300],['Skyline Plaza',2400,480,350],['Downtown',500,1050,250]];
    const s = spots[Math.floor(Math.random()*spots.length)];
    drops.push({ x:s[1]+(Math.random()*140-70), y:s[2]+(Math.random()*140-70), coins:s[3] });
    logChat('🏙️ CITY ALERT', `📦 Cyber Drop on ${s[0]} (+${s[3]}🪙)`, '#38bdf8');
  }
}, 18000);

const jz = document.getElementById('joyZone'), jk = document.getElementById('joyKnob');
jz.addEventListener('touchmove', e => { e.preventDefault(); const r=jz.getBoundingClientRect(), t=e.touches[0], dx=t.clientX-(r.left+56), dy=t.clientY-(r.top+56), d=Math.min(40,Math.hypot(dx,dy)), a=Math.atan2(dy,dx); jk.style.transform=`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px)`; joy.dx=(Math.cos(a)*d)/40; joy.dy=(Math.sin(a)*d)/40; }, {passive:false});
jz.addEventListener('touchend', () => { jk.style.transform='translate(0,0)'; joy.dx=0; joy.dy=0; });
const keys = {}; addEventListener('keydown', e => { keys[e.key.toLowerCase()]=true; if(e.key===' ') attack(false); }); addEventListener('keyup', e => { keys[e.key.toLowerCase()]=false; });

function loop() {
  const t = performance.now() / 1000, om = Date.now() < omegaUntil;
  let vx = joy.dx, vy = joy.dy;
  if (keys['w']||keys['arrowup']) vy=-1; if (keys['s']||keys['arrowdown']) vy=1; if (keys['a']||keys['arrowleft']) vx=-1; if (keys['d']||keys['arrowright']) vx=1;
  me.moving = Math.hypot(vx, vy) > 0.05;
  if (me.moving) {
    const veh = VEHICLES.find(v => v.id === state.activeVeh) || VEHICLES[0];
    const s = (Date.now() < dashUntil ? 13 : 6) * veh.spd * (om ? 1.45 : 1);
    me.x = Math.max(60, Math.min(3140, me.x + vx * s));
    me.y = Math.max(60, Math.min(2140, me.y + vy * s));
  }
  drops = drops.filter(d => { if (Math.hypot(d.x-me.x, d.y-me.y) < 45) { gain(25, d.coins); toast('📦 Cyber Drop: +' + d.coins + ' 🪙!'); return false; } return true; });
  if (om) hud();

  const camX = Math.max(0, Math.min(3200 - cv.width, me.x - cv.width / 2)), camY = Math.max(0, Math.min(2200 - cv.height, me.y - cv.height / 2));
  ctx.save(); ctx.translate(-camX, -camY);
  ctx.fillStyle = '#0b1324'; ctx.fillRect(0, 0, 3200, 2200);
  [[1150,80,900,600,'#271409','#fb923c','⛩️ SACRED DOJO'],[120,820,920,650,'#0c1e38','#38bdf8','🏙️ DOWNTOWN'],[2150,180,920,650,'#23103a','#c084fc','🏢 SKYLINE'],[2150,1350,920,680,'#062620','#34d399','🏎️ NEON HIGHWAY'],[120,1550,920,520,'#2b0b18','#f43f5e','🐉 ABYSSAL ARENA']].forEach(([x,y,w,h,c,b,ti]) => {
    ctx.fillStyle=c; ctx.fillRect(x,y,w,h); ctx.strokeStyle=b; ctx.lineWidth=3; ctx.strokeRect(x,y,w,h); ctx.fillStyle=b; ctx.font='bold 15px system-ui'; ctx.textAlign='left'; ctx.fillText(ti,x+16,y+28);
  });
  ctx.fillStyle='#1e293b'; ctx.fillRect(0,720,3200,90); ctx.fillRect(0,1480,3200,90); ctx.fillRect(1060,0,90,2200); ctx.fillRect(2050,0,90,2200);

  drops.forEach(d => {
    ctx.fillStyle='#facc15'; ctx.beginPath(); ctx.arc(d.x, d.y, 18+Math.sin(t*6)*3, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle='#090d16'; ctx.font='bold 11px system-ui'; ctx.textAlign='center'; ctx.fillText('📦+'+d.coins, d.x, d.y+4);
  });

  NPCS.forEach(n => {
    if (n.hp <= 0) return;
    if (n.aggro) { const d = Math.hypot(me.x-n.x, me.y-n.y); if (d < 270 && d > 45) { n.x += ((me.x-n.x)/d)*1.85; n.y += ((me.y-n.y)/d)*1.85; } }
    const sz = n.boss ? 25 : 15;
    ctx.fillStyle = n.boss ? '#991b1b' : '#7c2d12'; ctx.beginPath(); ctx.roundRect(n.x-sz, n.y-sz*2, sz*2, sz*2.5, 8); ctx.fill();
    ctx.strokeStyle = n.boss ? '#facc15' : '#fb923c'; ctx.lineWidth = 2; ctx.strokeRect(n.x-sz, n.y-sz*2, sz*2, sz*2.5);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`${n.name} (${n.hp})`, n.x, n.y-sz*2-7);
  });

  drawAvatar(ctx, me.x, me.y, state.avatar, t, me.moving, state.pvp, om, state.activeVeh);
  ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = om ? '#facc15' : '#fff'; ctx.fillText(`Lv.${state.level} ${myName}`, me.x, me.y - 54);

  const now = Date.now(); fx = fx.filter(f => f.until > now);
  fx.forEach(f => { ctx.strokeStyle = f.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(f.x, f.y - 10, f.r, 0, Math.PI * 2); ctx.stroke(); });
  ctx.restore();
  requestAnimationFrame(loop);
}
hud(); logChat('🏙️ SYSTEM', 'Sammu City V4 Live! Unlock avatars by leveling up, buy vehicles in Garage, or use Host Codes!', '#38bdf8'); loop();
</script>
</body>
</html>"""

with open("public/sammu-city.html", "w", encoding="utf-8") as f:
    f.write(html_content)

if os.path.exists("server.js"):
    with open("server.js", "r", encoding="utf-8") as f:
        srv = f.read()
    route_line = "app.get('/sammu-city.html', (req, res) => res.sendFile(path.join(__dirname, 'public', 'sammu-city.html')));"
    start = srv.find("app.get('/sammu-city.html'")
    if start != -1:
        end_tag = "</body></html>\");"
        end = srv.find(end_tag, start)
        if end != -1:
            end += len(end_tag)
            if srv[end:end+4] == "\n});":
                end += 4
            srv = srv[:start] + route_line + srv[end:]
            with open("server.js", "w", encoding="utf-8") as f:
                f.write(srv)

print("✅ Sammu City V4 built successfully!")
