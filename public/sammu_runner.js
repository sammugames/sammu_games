(function() {
  if (window._sammuRunnerLoaded) return;
  window._sammuRunnerLoaded = true;

  // 1. Styles for Fullscreen Mobile 3-Lane Endless Runner + Top 10 Leaderboard
  const st = document.createElement('style');
  st.id = 'sammuRunnerStyles';
  st.textContent = `
    #srModal {
      position: fixed; inset: 0; height: 100dvh; width: 100vw;
      background: #050814; z-index: 9999996; display: none;
      flex-direction: column; justify-content: space-between; overflow: hidden;
    }
    #srHeader {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 10px; background: #0c1326; border-bottom: 1px solid #1e293b;
      flex-shrink: 0; gap: 6px;
    }
    #srHud {
      display: flex; gap: 10px; font-size: 12px; font-weight: 900; color: #38bdf8;
    }
    #srStage {
      position: relative; flex: 1; display: flex; align-items: center;
      justify-content: center; overflow: hidden; touch-action: none;
    }
    #srCanvas {
      width: 100%; height: 100%; max-width: 520px; display: block;
      background: linear-gradient(180deg, #070b19 0%, #111b36 55%, #090e1c 100%);
    }
    #srOverlay {
      position: absolute; inset: 0; background: rgba(5, 8, 20, 0.88);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 16px; text-align: center; z-index: 5;
    }
    #srTop10Box {
      width: 100%; max-width: 340px; background: #0f172a;
      border: 1px solid #38bdf8; border-radius: 12px; padding: 8px 10px;
      margin: 10px 0; max-height: 215px; overflow-y: auto; text-align: left;
    }
    .sr-rank-row {
      display: flex; justify-content: space-between; padding: 4px 6px;
      border-bottom: 1px solid #1e293b; font-size: 12px; color: #e2e8f0;
    }
    .sr-rank-row:first-child { color: #facc15; font-weight: 900; }
    #srControls {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px;
      padding: 8px 10px calc(10px + env(safe-area-inset-bottom)) 10px;
      background: #0c1326; border-top: 1px solid #1e293b; flex-shrink: 0;
    }
    #srControls button {
      width: 100% !important; padding: 12px 4px !important; font-size: 15px !important;
      font-weight: 900 !important; border-radius: 10px !important;
      background: #1e293b !important; color: #fff !important; border: 1px solid #38bdf8 !important;
    }
  `;
  document.head.appendChild(st);

  // 2. Build Runner Modal DOM
  const modal = document.createElement('div');
  modal.id = 'srModal';
  modal.innerHTML = `
    <div id="srHeader">
      <div id="srHud">
        <span>🏃 <b id="srScoreTxt">0</b>m</span>
        <span>🪙 <b id="srCoinsTxt">0</b></span>
        <span id="srBuffTxt" style="color:#facc15;"></span>
      </div>
      <button onclick="closeSammuRunner()" style="width:auto!important;padding:5px 10px!important;background:#ef4444!important;color:#fff!important;border:none!important;border-radius:8px!important;font-weight:900!important;">✕ Exit</button>
    </div>
    <div id="srStage">
      <canvas id="srCanvas" width="420" height="640"></canvas>
      <div id="srOverlay">
        <div style="font-size:22px;font-weight:900;color:#38bdf8;letter-spacing:1px;">🚄 SAMMU RUNNER 3D</div>
        <div id="srFinalMsg" style="font-size:12px;color:#cbd5e1;margin-top:4px;">Swipe or tap buttons to dodge trains, slide under lasers & collect coins!</div>
        <div id="srTop10Box"></div>
        <button id="srStartBtn" onclick="startSammuRunner()" style="width:auto!important;padding:11px 26px!important;font-size:15px!important;font-weight:900!important;background:linear-gradient(90deg,#00f5d4,#0284c7)!important;color:#04131c!important;border:none!important;border-radius:12px!important;cursor:pointer;">▶ PLAY NOW</button>
      </div>
    </div>
    <div id="srControls">
      <button ontouchstart="srMove(-1);event.preventDefault()" onclick="srMove(-1)">⬅ Left</button>
      <button ontouchstart="srJump();event.preventDefault()" onclick="srJump()">⬆ Jump</button>
      <button ontouchstart="srSlide();event.preventDefault()" onclick="srSlide()">⬇ Slide</button>
      <button ontouchstart="srMove(1);event.preventDefault()" onclick="srMove(1)">➡ Right</button>
    </div>
  `;
  document.body.appendChild(modal);

  // 3. Top 10 Leaderboard Storage + Live Room Sync
  const LB_KEY = 'sammu_runner_top10_v1';
  const SEED_LB = [
    { name: 'Samaksh 👑', score: 1850, coins: 94 },
    { name: 'ShadowNinja', score: 1420, coins: 71 },
    { name: 'CyberKira', score: 1180, coins: 60 },
    { name: 'BlazeOP', score: 940, coins: 48 },
    { name: 'NeonDrift', score: 760, coins: 39 }
  ];

  window.getSrLeaderboard = function() {
    try {
      const saved = JSON.parse(localStorage.getItem(LB_KEY) || 'null');
      return Array.isArray(saved) && saved.length ? saved : SEED_LB.slice();
    } catch (e) { return SEED_LB.slice(); }
  };

  window.renderSrTop10 = function() {
    const box = document.getElementById('srTop10Box');
    if (!box) return;
    const list = getSrLeaderboard().slice(0, 10);
    const medals = ['🥇', '🥈', '🥉'];
    box.innerHTML = '<div style="font-size:11px;font-weight:900;color:#38bdf8;margin-bottom:5px;">🏆 TOP 10 GLOBAL RUNNERS</div>' +
      list.map((r, i) =>
        `<div class="sr-rank-row"><span>${medals[i] || '#' + (i + 1)} <b>${r.name}</b></span><span>${r.score}m · 🪙${r.coins}</span></div>`
      ).join('');
  };

  window.submitSrScore = function(score, coins) {
    const uname = (document.getElementById('usernameInput')?.value || window.myUsername || 'Runner').trim() || 'Runner';
    const list = getSrLeaderboard();
    const existing = list.find(x => x.name.toLowerCase() === uname.toLowerCase());
    let isNewRecord = false;
    if (existing) {
      if (score > existing.score) { existing.score = score; existing.coins = coins; isNewRecord = true; }
    } else {
      list.push({ name: uname, score, coins });
      isNewRecord = true;
    }
    list.sort((a, b) => b.score - a.score);
    const top10 = list.slice(0, 10);
    localStorage.setItem(LB_KEY, JSON.stringify(top10));
    renderSrTop10();
    if (isNewRecord && score >= 250 && typeof socket !== 'undefined') {
      socket.emit('chatMessage', `🚄🏆 **SAMMU RUNNER!** **${uname}** just ran **${score}m** (🪙 ${coins}) on the Top 10 Leaderboard!`);
    }
  };

  // 4. 3-Lane 3D Endless Runner Game Engine
  const canvas = document.getElementById('srCanvas');
  const ctx = canvas.getContext('2d');
  let running = false, lane = 1, visualLane = 1, jumpY = 0, jumpVel = 0, slideTimer = 0;
  let score = 0, coins = 0, speed = 7, magnetTimer = 0, shieldActive = false;
  let objects = [], spawnTick = 0, rafId = null;

  window.openSammuRunner = function() {
    document.getElementById('srModal').style.display = 'flex';
    document.getElementById('srOverlay').style.display = 'flex';
    renderSrTop10();
  };

  window.closeSammuRunner = function() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    document.getElementById('srModal').style.display = 'none';
  };

  window.srMove = function(dir) {
    if (!running) return;
    lane = Math.max(0, Math.min(2, lane + dir));
  };
  window.srJump = function() {
    if (!running || jumpY > 0) return;
    jumpVel = 14.5; slideTimer = 0;
  };
  window.srSlide = function() {
    if (!running) return;
    if (jumpY > 0) jumpVel = -16;
    slideTimer = 28;
  };

  // Swipe gesture support on stage
  let touchStartX = 0, touchStartY = 0;
  const stage = document.getElementById('srStage');
  stage.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  stage.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 25) srMove(dx > 0 ? 1 : -1);
    else if (Math.abs(dy) > 25) dy < 0 ? srJump() : srSlide();
  }, { passive: true });

  window.startSammuRunner = function() {
    document.getElementById('srOverlay').style.display = 'none';
    lane = 1; visualLane = 1; jumpY = 0; jumpVel = 0; slideTimer = 0;
    score = 0; coins = 0; speed = 7.2; magnetTimer = 0; shieldActive = false;
    objects = []; spawnTick = 0; running = true;
    loopRunner();
  };

  function laneX(l, z) {
    // Perspective projection from horizon (y=170) to player line (y=560)
    const t = Math.max(0, Math.min(1.2, z));
    const center = 210;
    const spread = 34 + t * 92;
    return center + (l - 1) * spread;
  }

  function loopRunner() {
    if (!running) return;
    ctx.clearRect(0, 0, 420, 640);

    // Draw 3D Neon Highway & Moving Grid Lines
    ctx.fillStyle = '#0b1224';
    ctx.beginPath();
    ctx.moveTo(155, 170); ctx.lineTo(265, 170);
    ctx.lineTo(405, 640); ctx.lineTo(15, 640);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    [-0.5, 0.5, -1.5, 1.5].forEach(offset => {
      ctx.beginPath();
      ctx.moveTo(210 + offset * 34, 170);
      ctx.lineTo(210 + offset * 126, 640);
      ctx.stroke();
    });

    // Update player physics
    visualLane += (lane - visualLane) * 0.25;
    if (jumpY > 0 || jumpVel !== 0) {
      jumpY += jumpVel; jumpVel -= 0.95;
      if (jumpY <= 0) { jumpY = 0; jumpVel = 0; }
    }
    if (slideTimer > 0) slideTimer--;
    if (magnetTimer > 0) magnetTimer--;

    score += speed * 0.08;
    speed = Math.min(15.5, 7.2 + score * 0.0022);

    // Spawn Trains, High Lasers, Coins & Powerups
    spawnTick++;
    if (spawnTick > Math.max(22, Math.floor(46 - speed * 1.6))) {
      spawnTick = 0;
      const rLane = Math.floor(Math.random() * 3);
      const roll = Math.random();
      if (roll < 0.42) objects.push({ type: 'train', lane: rLane, z: 0.02 });
      else if (roll < 0.62) objects.push({ type: 'laser', lane: rLane, z: 0.02 });
      else if (roll < 0.92) {
        for (let k = 0; k < 3; k++) objects.push({ type: 'coin', lane: rLane, z: 0.02 - k * 0.08 });
      } else {
        objects.push({ type: Math.random() < 0.5 ? 'magnet' : 'shield', lane: rLane, z: 0.02 });
      }
    }

    // Update & Draw Objects sorted back-to-front
    objects.forEach(o => {
      o.z += speed * 0.0024;
      if (magnetTimer > 0 && o.type === 'coin' && o.z > 0.35) {
        o.lane += (lane - o.lane) * 0.18;
      }
    });
    objects.sort((a, b) => a.z - b.z);

    let crashed = false;
    objects = objects.filter(o => {
      if (o.z < 0) return true;
      if (o.z > 1.15) return false;
      const x = laneX(o.lane, o.z);
      const y = 170 + o.z * 390;
      const sc = 0.28 + o.z * 0.85;

      if (o.type === 'train') {
        const w = 68 * sc, h = 76 * sc;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x - w * 0.35, y - h * 0.78, w * 0.7, h * 0.28);
      } else if (o.type === 'laser') {
        const w = 74 * sc, h = 18 * sc;
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(x - w / 2, y - 58 * sc, w, h);
      } else if (o.type === 'coin') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(x, y - 22 * sc, 13 * sc, 0, Math.PI * 2); ctx.fill();
      } else if (o.type === 'magnet' || o.type === 'shield') {
        ctx.font = `${Math.floor(26 * sc)}px serif`;
        ctx.textAlign = 'center';
        ctx.fillText(o.type === 'magnet' ? '🧲' : '🛡️', x, y - 16 * sc);
      }

      // Collision check near player Z (0.86 to 0.98)
      if (o.z >= 0.86 && o.z <= 0.98 && Math.abs(o.lane - visualLane) < 0.42) {
        if (o.type === 'coin') { coins++; return false; }
        if (o.type === 'magnet') { magnetTimer = 360; return false; }
        if (o.type === 'shield') { shieldActive = true; return false; }
        if (o.type === 'train' && jumpY < 48) {
          if (shieldActive) { shieldActive = false; return false; }
          crashed = true;
        }
        if (o.type === 'laser' && slideTimer <= 0 && jumpY < 62) {
          if (shieldActive) { shieldActive = false; return false; }
          crashed = true;
        }
      }
      return true;
    });

    // Draw Player Runner Avatar
    const px = laneX(visualLane, 0.92);
    const py = 540 - jumpY;
    const pH = slideTimer > 0 ? 28 : 56;
    ctx.fillStyle = shieldActive ? '#00f5d4' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(px - 20, py - pH, 40, pH, 10);
    ctx.fill();
    ctx.font = '24px serif'; ctx.textAlign = 'center';
    ctx.fillText(shieldActive ? '🛡️' : '🏃', px, py - pH - 4);

    // Update HUD
    document.getElementById('srScoreTxt').textContent = Math.floor(score);
    document.getElementById('srCoinsTxt').textContent = coins;
    document.getElementById('srBuffTxt').textContent =
      (shieldActive ? '🛡️ SHIELD ' : '') + (magnetTimer > 0 ? '🧲 MAGNET' : '');

    if (crashed) {
      running = false;
      const finalScore = Math.floor(score);
      submitSrScore(finalScore, coins);
      document.getElementById('srFinalMsg').innerHTML = `💥 <b>CRASHED!</b> You ran <b>${finalScore}m</b> & collected <b>🪙 ${coins}</b>!`;
      document.getElementById('srStartBtn').textContent = '🔄 RUN AGAIN';
      document.getElementById('srOverlay').style.display = 'flex';
      return;
    }
    rafId = requestAnimationFrame(loopRunner);
  }

  // 5. Inject Launch Card right below SammuVerse Banner
  function injectRunnerLauncher() {
    if (document.getElementById('srLobbyCard')) return;
    const svBanner = Array.from(document.querySelectorAll('div, button')).find(el =>
      (el.textContent || '').includes('SAMMUVERSE PVP') && el.offsetHeight > 30 && el.offsetHeight < 140
    );
    if (!svBanner || !svBanner.parentElement) return;
    const card = document.createElement('div');
    card.id = 'srLobbyCard';
    card.style.cssText = 'display:flex;align-items:center;justify-content:space-between;background:linear-gradient(90deg,#09192f,#132a4a);border:1.5px solid #00f5d4;border-radius:12px;padding:8px 12px;margin:6px 0;cursor:pointer;box-shadow:0 4px 14px rgba(0,245,212,0.2);';
    card.innerHTML =
      '<div><div style="font-size:13px;font-weight:900;color:#00f5d4;">🚄 SAMMU RUNNER 3D</div><div style="font-size:11px;color:#cbd5e1;">Endless 3-Lane Dash · Top 10 Leaderboard</div></div>' +
      '<button style="width:auto!important;background:#00f5d4!important;color:#04131c!important;font-weight:900!important;padding:7px 14px!important;border-radius:9px!important;border:none!important;">RUN ▶</button>';
    card.onclick = openSammuRunner;
    svBanner.parentElement.insertBefore(card, svBanner.nextSibling);
  }
  setInterval(injectRunnerLauncher, 1000);
})();

  // === V2 MULTIPLAYER GLOBAL TOP 10 + OVERDRIVE MODE ===
  (function upgradeRunnerGlobalTop10() {
    const _origSubmit = window.submitSrScore;
    window.submitSrScore = function(score, coins) {
      const uname = (document.getElementById('usernameInput')?.value || window.myUsername || 'Runner').trim() || 'Runner';
      if (typeof socket !== 'undefined') {
        socket.emit('submitRunnerScore', { name: uname, score, coins });
      }
      if (_origSubmit) _origSubmit(score, coins);
    };

    const bindSock = setInterval(() => {
      if (typeof socket === 'undefined' || window._srSockBound) return;
      window._srSockBound = true;
      clearInterval(bindSock);
      socket.emit('getRunnerTop10');
      socket.on('runnerTop10Sync', (top10) => {
        if (Array.isArray(top10) && top10.length) {
          localStorage.setItem('sammu_runner_top10_v1', JSON.stringify(top10));
          if (window.renderSrTop10) window.renderSrTop10();
        }
      });
    }, 600);
  })();

  // === V3 CLIENT 1V1 LIVE RACE MODE ===
  (function initRunner1v1Client() {
    let in1v1Race = false;

    // 1. Add Live 1v1 Rival Progress Bar inside Runner Header & 1v1 Button on Overlay
    const header = document.getElementById('srHeader');
    const overlay = document.getElementById('srOverlay');
    const startBtn = document.getElementById('srStartBtn');

    if (header && !document.getElementById('srRaceBar')) {
      const rBar = document.createElement('div');
      rBar.id = 'srRaceBar';
      rBar.style.cssText = 'display:none;background:#1e1b4b;border:1px solid #a855f7;border-radius:8px;padding:3px 8px;font-size:11px;font-weight:900;color:#facc15;';
      rBar.innerHTML = '⚔️ You: <b id="srYouM">0</b>m vs <span id="srRivalName">Rival</span>: <b id="srRivalM">0</b>m';
      header.insertBefore(rBar, header.lastElementChild);
    }

    if (overlay && startBtn && !document.getElementById('sr1v1Btn')) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:4px;';
      startBtn.parentNode.insertBefore(row, startBtn);
      row.appendChild(startBtn);

      const btn1v1 = document.createElement('button');
      btn1v1.id = 'sr1v1Btn';
      btn1v1.textContent = '⚔️ 1V1 LIVE RACE (+300🪙)';
      btn1v1.style.cssText = 'width:auto!important;padding:11px 16px!important;font-size:13px!important;font-weight:900!important;background:linear-gradient(90deg,#a855f7,#ec4899)!important;color:#fff!important;border:none!important;border-radius:12px!important;cursor:pointer;';
      btn1v1.onclick = () => {
        if (typeof socket === 'undefined') return;
        btn1v1.textContent = '⏳ Finding Rival...';
        socket.emit('joinRunner1v1');
      };
      row.appendChild(btn1v1);
    }

    // 2. Sync live score every 400ms during 1v1 Race + notify server on crash
    setInterval(() => {
      if (in1v1Race && typeof socket !== 'undefined') {
        const curM = parseInt(document.getElementById('srScoreTxt')?.textContent || '0', 10);
        socket.emit('runnerRaceProgress', curM);
      }
    }, 400);

    const _origSubmit = window.submitSrScore;
    window.submitSrScore = function(score, coins) {
      if (in1v1Race && typeof socket !== 'undefined') {
        in1v1Race = false;
        socket.emit('runnerRaceCrashed', score);
      }
      if (_origSubmit) _origSubmit(score, coins);
    };

    // 3. Socket listeners for 1v1 matchmaking & live rival distance
    const bindRaceSock = setInterval(() => {
      if (typeof socket === 'undefined' || window._srRaceSockBound) return;
      window._srRaceSockBound = true;
      clearInterval(bindRaceSock);

      socket.on('runnerRaceWaiting', () => {
        const msg = document.getElementById('srFinalMsg');
        if (msg) msg.innerHTML = '⏳ <b>Waiting for an opponent...</b> Tell anyone in chat to tap <b>⚔️ 1V1 LIVE RACE</b>!';
      });

      socket.on('runnerRaceStart', (data) => {
        in1v1Race = true;
        const btn1v1 = document.getElementById('sr1v1Btn');
        if (btn1v1) btn1v1.textContent = '⚔️ 1V1 LIVE RACE (+300🪙)';
        const rBar = document.getElementById('srRaceBar');
        if (rBar) rBar.style.display = 'block';
        const rName = document.getElementById('srRivalName');
        if (rName) rName.textContent = data.rival || 'Rival';
        if (window.openSammuRunner) window.openSammuRunner();
        if (window.startSammuRunner) window.startSammuRunner();
      });

      socket.on('runnerRaceSync', (d) => {
        const yEl = document.getElementById('srYouM');
        const rEl = document.getElementById('srRivalM');
        if (yEl) yEl.textContent = d.youDist || 0;
        if (rEl) rEl.textContent = d.rivalDist || 0;
      });

      socket.on('runnerRaceResult', (res) => {
        in1v1Race = false;
        const rBar = document.getElementById('srRaceBar');
        if (rBar) rBar.style.display = 'none';
        if (res && res.won && window.launchSammuFireworks) {
          window.launchSammuFireworks(4);
          if (window.spawnFloatingEmoji) window.spawnFloatingEmoji('🏆', 8);
        }
        const msg = document.getElementById('srFinalMsg');
        if (msg) {
          msg.innerHTML = res.won
            ? `🏆 <b>YOU WON THE 1V1 RACE (+300🪙)!</b> ${res.loser} crashed first!`
            : `💀 <b>${res.winner} won the 1v1 Race!</b> Hit <b>⚔️ 1V1 LIVE RACE</b> for a rematch!`;
        }
        const ov = document.getElementById('srOverlay');
        if (ov) ov.style.display = 'flex';
      });
    }, 600);
  })();
