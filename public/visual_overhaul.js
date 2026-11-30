(function() {
  if (window._sammuVisualMegaLoaded) return;
  window._sammuVisualMegaLoaded = true;

  const style = document.createElement('style');
  style.id = 'sammuVisualOverhaulCSS';
  style.textContent = `
    :root {
      --sv-accent: #38bdf8;
      --sv-accent2: #a855f7;
      --sv-glow: rgba(56, 189, 248, 0.45);
    }
    body.theme-gold   { --sv-accent: #facc15; --sv-accent2: #f97316; --sv-glow: rgba(250, 204, 21, 0.45); }
    body.theme-matrix { --sv-accent: #4ade80; --sv-accent2: #10b981; --sv-glow: rgba(74, 222, 128, 0.45); }
    body.theme-crimson{ --sv-accent: #f43f5e; --sv-accent2: #ec4899; --sv-glow: rgba(244, 63, 94, 0.45); }
    body.theme-sakura { --sv-accent: #f472b6; --sv-accent2: #c084fc; --sv-glow: rgba(244, 114, 182, 0.5); }

    #sammuCosmicBgCanvas {
      position: fixed; inset: 0; width: 100vw; height: 100vh;
      pointer-events: none; z-index: 0; opacity: 0.72;
    }
    #sammuFxCanvas {
      position: fixed; inset: 0; width: 100vw; height: 100vh;
      pointer-events: none; z-index: 9999990;
    }

    /* Clean 2x2 Grid for Animate / Phonk DJ / GIFs / !task */
    .sammu-2x2-action-grid {
      display: grid !important;
      grid-template-columns: repeat(2, 1fr) !important;
      gap: 7px !important;
      width: 100% !important;
      overflow: visible !important;
      padding: 4px 0 !important;
      margin: 4px 0 !important;
    }
    .sammu-2x2-action-grid > button,
    .sammu-2x2-action-grid > div {
      width: 100% !important;
      min-width: 0 !important;
      margin: 0 !important;
      padding: 9px 8px !important;
      border-radius: 12px !important;
      font-size: 12.5px !important;
      font-weight: 800 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 5px !important;
      box-shadow: 0 3px 12px rgba(0,0,0,0.35) !important;
      border: 1px solid rgba(56, 189, 248, 0.35) !important;
    }

    /* Animated Shimmer Title */
    h1 {
      background: linear-gradient(90deg, var(--sv-accent), #fff, var(--sv-accent2), var(--sv-accent));
      background-size: 250% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      animation: svTitleShine 4s linear infinite;
    }
    @keyframes svTitleShine {
      0% { background-position: 0% center; }
      100% { background-position: 250% center; }
    }

    button { transition: transform 0.12s ease, box-shadow 0.2s ease !important; }
    button:active { transform: scale(0.95) !important; }

    /* Compact Top-Right Theme & Fireworks Pill (never blocks bottom chat/HK bar) */
    #svVisualDock {
      position: fixed; top: 6px; right: 6px; z-index: 999985;
      display: flex; align-items: center; gap: 4px;
      background: rgba(9, 13, 24, 0.9); border: 1px solid var(--sv-accent);
      border-radius: 999px; padding: 3px 7px;
      box-shadow: 0 2px 12px var(--sv-glow);
    }
    .sv-vdot {
      width: 13px !important; height: 13px !important; min-width: 13px !important;
      border-radius: 50%; border: 1px solid #fff; cursor: pointer; padding: 0 !important;
    }
    .sv-emoji-float {
      position: fixed; bottom: 70px; font-size: 28px; pointer-events: none;
      z-index: 9999991; animation: svFloatUp 2.1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    @keyframes svFloatUp {
      0%   { transform: translateY(0) scale(0.5); opacity: 0; }
      18%  { opacity: 1; transform: translateY(-40px) scale(1.25); }
      100% { transform: translateY(-340px) scale(0.9); opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  // Automatically convert the cramped horizontal pill row into a clean 2x2 grid
  function upgradeActionRowTo2x2() {
    document.querySelectorAll('button').forEach(btn => {
      const txt = (btn.textContent || '').trim();
      if (txt.includes('Phonk DJ') || txt.includes('GIFs (')) {
        const row = btn.parentElement;
        if (row && !row.classList.contains('sammu-2x2-action-grid')) {
          row.classList.add('sammu-2x2-action-grid');
        }
      }
    });
  }
  upgradeActionRowTo2x2();
  setInterval(upgradeActionRowTo2x2, 1000);

  const bgC = document.createElement('canvas');
  bgC.id = 'sammuCosmicBgCanvas';
  document.body.prepend(bgC);
  const bgCtx = bgC.getContext('2d');
  function resizeBg() { bgC.width = window.innerWidth; bgC.height = window.innerHeight; }
  resizeBg();
  window.addEventListener('resize', resizeBg);

  const stars = Array.from({ length: 50 }, () => ({
    x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight,
    r: Math.random() * 1.8 + 0.5, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
    phase: Math.random() * Math.PI * 2
  }));

  function renderCosmicBg() {
    if (!document.hidden) {
      bgCtx.clearRect(0, 0, bgC.width, bgC.height);
      const accent = getComputedStyle(document.body).getPropertyValue('--sv-accent').trim() || '#38bdf8';
      stars.forEach(s => {
        s.x = (s.x + s.vx + bgC.width) % bgC.width;
        s.y = (s.y + s.vy + bgC.height) % bgC.height;
        s.phase += 0.03;
        bgCtx.globalAlpha = 0.35 + Math.sin(s.phase) * 0.35;
        bgCtx.fillStyle = accent;
        bgCtx.beginPath();
        bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        bgCtx.fill();
      });
      bgCtx.globalAlpha = 1;
    }
    requestAnimationFrame(renderCosmicBg);
  }
  renderCosmicBg();

  const fxC = document.createElement('canvas');
  fxC.id = 'sammuFxCanvas';
  document.body.appendChild(fxC);
  const fxCtx = fxC.getContext('2d');
  let particles = [];
  function resizeFx() { fxC.width = window.innerWidth; fxC.height = window.innerHeight; }
  resizeFx();
  window.addEventListener('resize', resizeFx);

  window.launchSammuFireworks = function(bursts = 3) {
    const colors = ['#38bdf8', '#facc15', '#ec4899', '#4ade80', '#a855f7', '#fb923c'];
    for (let b = 0; b < bursts; b++) {
      setTimeout(() => {
        const cx = fxC.width * (0.2 + Math.random() * 0.6);
        const cy = fxC.height * (0.2 + Math.random() * 0.4);
        for (let i = 0; i < 40; i++) {
          const ang = (Math.PI * 2 * i) / 40 + (Math.random() * 0.2);
          const spd = Math.random() * 5.5 + 2;
          particles.push({
            x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            color: colors[i % colors.length], alpha: 1, size: Math.random() * 3.5 + 2
          });
        }
      }, b * 260);
    }
  };

  function tickFx() {
    if (particles.length > 0) {
      fxCtx.clearRect(0, 0, fxC.width, fxC.height);
      particles = particles.filter(p => p.alpha > 0.02);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.alpha -= 0.018;
        fxCtx.globalAlpha = p.alpha; fxCtx.fillStyle = p.color;
        fxCtx.beginPath(); fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2); fxCtx.fill();
      });
      fxCtx.globalAlpha = 1;
    }
    requestAnimationFrame(tickFx);
  }
  tickFx();

  window.spawnFloatingEmoji = function(emoji, count = 5) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'sv-emoji-float';
        el.textContent = emoji;
        el.style.left = (15 + Math.random() * 70) + 'vw';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 2150);
      }, i * 110);
    }
  };

  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    const t = (btn.textContent || '').trim();
    if (['🔥', '😂', '💀', '👑', '❤️', '❤'].includes(t)) window.spawnFloatingEmoji(t, 6);
  }, true);

  const dock = document.createElement('div');
  dock.id = 'svVisualDock';
  dock.innerHTML =
    '<button class="sv-vdot" style="background:#38bdf8;" onclick="document.body.className=\'\'"></button>' +
    '<button class="sv-vdot" style="background:#facc15;" onclick="document.body.className=\'theme-gold\'"></button>' +
    '<button class="sv-vdot" style="background:#4ade80;" onclick="document.body.className=\'theme-matrix\'"></button>' +
    '<button class="sv-vdot" style="background:#f43f5e;" onclick="document.body.className=\'theme-crimson\'"></button>' +
    '<button class="sv-vdot" style="background:#f472b6;" onclick="document.body.className=\'theme-sakura\'"></button>' +
    '<button onclick="launchSammuFireworks(3);spawnFloatingEmoji(\'🔥\',7)" style="background:none;border:none;color:#fde047;font-size:11px;font-weight:900;padding:0 3px !important;cursor:pointer;">🎆</button>';
  document.body.appendChild(dock);

  const hookWinFx = setInterval(() => {
    if (typeof socket === 'undefined' || window._winFxBound) return;
    window._winFxBound = true;
    clearInterval(hookWinFx);
    socket.on('announceWinner', () => { window.launchSammuFireworks(4); window.spawnFloatingEmoji('🏆', 8); });
    socket.on('svBattleEnd', (res) => { if (res && res.won) { window.launchSammuFireworks(4); window.spawnFloatingEmoji('👑', 8); } });
  }, 600);
})();

  // Fix duplicate Castaway Island (and Raid/Heist/Bluff) UI bars appearing twice!
  (function fixDuplicatePartyBars() {
    const st = document.createElement('style');
    st.id = 'fixDupPartyBarsCSS';
    st.textContent = `
      /* Hide legacy baked-in duplicate bars when clean bars are active */
      body:has(#cleanIslandBar[style*="block"]), body:has(#cleanIslandBar[style*="flex"]) #islandBar {
        display: none !important;
      }
      body:has(#cleanRaidBar[style*="block"]), body:has(#cleanRaidBar[style*="flex"]) #raidBar {
        display: none !important;
      }
      body:has(#cleanHeistBar[style*="block"]), body:has(#cleanHeistBar[style*="flex"]) #heistBar {
        display: none !important;
      }
      body:has(#cleanBluffBar[style*="block"]), body:has(#cleanBluffBar[style*="flex"]) #bluffBar {
        display: none !important;
      }
    `;
    document.head.appendChild(st);

    function enforceSinglePartyBar() {
      const pairs = [
        ['cleanIslandBar', 'islandBar'],
        ['cleanRaidBar', 'raidBar'],
        ['cleanHeistBar', 'heistBar'],
        ['cleanBluffBar', 'bluffBar']
      ];
      pairs.forEach(([cleanId, oldId]) => {
        // Remove any extra duplicate nodes with the exact same ID
        const cleanNodes = document.querySelectorAll('#' + cleanId);
        for (let i = 1; i < cleanNodes.length; i++) cleanNodes[i].remove();
        const oldNodes = document.querySelectorAll('#' + oldId);
        for (let i = 1; i < oldNodes.length; i++) oldNodes[i].remove();

        const cleanEl = document.getElementById(cleanId);
        const oldEl = document.getElementById(oldId);
        if (cleanEl && oldEl) {
          const isCleanVisible = cleanEl.style.display && cleanEl.style.display !== 'none';
          if (isCleanVisible) {
            oldEl.style.setProperty('display', 'none', 'important');
          }
        }
      });
    }

    enforceSinglePartyBar();
    setInterval(enforceSinglePartyBar, 350);
  })();

// Instant MutationObserver killer so duplicate Castaway Island never flashes or re-renders
(function killDuplicateIslandForever() {
  function purge() {
    const clean = document.getElementById('cleanIslandBar');
    document.querySelectorAll('#islandBar').forEach(el => {
      if (clean) el.remove();
    });
    const cleans = document.querySelectorAll('#cleanIslandBar');
    for (let i = 1; i < cleans.length; i++) cleans[i].remove();
  }
  purge();
  new MutationObserver(purge).observe(document.body, { childList: true, subtree: true });
})();

// Permanently hide & remove any leftover Food/Campfire/Castaway Island DOM bars
(function nukeCastawayIslandCompletely() {
  const st = document.createElement('style');
  st.textContent = '#islandBar, #cleanIslandBar { display: none !important; visibility: hidden !important; height: 0 !important; }';
  document.head.appendChild(st);

  function wipe() {
    document.querySelectorAll('#islandBar, #cleanIslandBar').forEach(el => el.remove());
    document.querySelectorAll('div').forEach(el => {
      if (el.children.length <= 4 && /Campfire:\s*\d+%/.test(el.textContent || '') && /Food:\s*\d+%/.test(el.textContent || '')) {
        el.remove();
      }
    });
  }
  wipe();
  setInterval(wipe, 800);
})();

// Remove AI Console button & turn huge HK bar into a tiny compact circular badge (🔘)
(function compactHkAndRemoveAiConsole() {
  const st = document.createElement('style');
  st.id = 'compactHkAiFix';
  st.textContent = `
    #hkFloatingBtn, .hk-floating-btn, button[id*="hk" i] {
      width: 40px !important;
      height: 40px !important;
      min-width: 40px !important;
      max-width: 40px !important;
      border-radius: 50% !important;
      padding: 0 !important;
      font-size: 16px !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      position: fixed !important;
      bottom: 68px !important;
      right: 10px !important;
      left: auto !important;
      z-index: 999980 !important;
      box-shadow: 0 3px 12px rgba(245, 158, 11, 0.55) !important;
      overflow: hidden !important;
    }
  `;
  document.head.appendChild(st);

  function cleanButtons() {
    document.querySelectorAll('button, div').forEach(el => {
      const txt = (el.textContent || '').trim();
      // Remove AI Console button completely
      if (txt === '🤖 AI Console' || txt === 'AI Console') {
        el.remove();
      }
      // Shrink HK button into a clean 🔘 crown circle
      if (txt === '👑 HK' || txt === 'HK') {
        if (el.tagName === 'BUTTON') {
          el.textContent = '👑';
          el.title = 'Host Console (HK)';
          el.style.cssText = 'width:40px!important;height:40px!important;min-width:40px!important;max-width:40px!important;border-radius:50%!important;padding:0!important;font-size:17px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;position:fixed!important;bottom:68px!important;right:10px!important;left:auto!important;z-index:999980!important;background:linear-gradient(135deg,#f59e0b,#9333ea)!important;border:2px solid #fde047!important;box-shadow:0 3px 12px rgba(0,0,0,0.6)!important;';
        }
      }
    });
  }

  cleanButtons();
  setInterval(cleanButtons, 800);
})();

// Strictly hide/remove AI Console for everyone, and lock HK button (🔘) to Samaksh ONLY!
(function strictHostHkAndNoAiConsole() {
  const st = document.createElement('style');
  st.id = 'strictHkAndAiRemovalCSS';
  st.textContent = `
    #aiConsoleBtn, #aiConsoleModal, [id*="aiConsole" i], [class*="ai-console" i] {
      display: none !important; visibility: hidden !important; pointer-events: none !important;
    }
  `;
  document.head.appendChild(st);

  function enforce() {
    const curUser = (document.getElementById('usernameInput')?.value || window.myUsername || '').trim().toLowerCase();
    const isSamaksh = (curUser === 'samaksh');

    document.querySelectorAll('button, div, a, span').forEach(el => {
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();

      // 1. Completely remove AI Console button/pill for everyone
      if (txt === '🤖 AI Console' || txt === 'AI Console') {
        const targetBtn = el.closest('button') || el;
        targetBtn.remove();
        return;
      }

      // 2. Lock HK button strictly to Samaksh ONLY + keep it tiny 🔘 size
      if (txt === '👑 HK' || txt === 'HK' || el.id === 'hkCreatorBtn' || el.title === 'Host Console (HK)') {
        const btn = el.closest('button') || el;
        if (!isSamaksh) {
          btn.style.setProperty('display', 'none', 'important');
        } else {
          btn.textContent = '👑';
          btn.title = 'Host Console (HK)';
          btn.style.cssText = 'width:38px!important;height:38px!important;min-width:38px!important;max-width:38px!important;border-radius:50%!important;padding:0!important;font-size:16px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;position:fixed!important;bottom:68px!important;right:10px!important;left:auto!important;z-index:999980!important;background:linear-gradient(135deg,#f59e0b,#9333ea)!important;border:2px solid #fde047!important;box-shadow:0 3px 12px rgba(0,0,0,0.6)!important;';
        }
      }
    });
  }

  enforce();
  setInterval(enforce, 600);
})();
