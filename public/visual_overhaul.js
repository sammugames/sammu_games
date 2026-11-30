(function() {
  if (window._sammuVisualMegaLoaded) return;
  window._sammuVisualMegaLoaded = true;

  // 1. Cyber-Glass & Neon Glow Styles + Theme Variables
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

    /* Animated Shimmer Title */
    h1 {
      background: linear-gradient(90deg, var(--sv-accent), #fff, var(--sv-accent2), var(--sv-accent));
      background-size: 250% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      animation: svTitleShine 4s linear infinite;
      filter: drop-shadow(0 0 12px var(--sv-glow));
    }
    @keyframes svTitleShine {
      0% { background-position: 0% center; }
      100% { background-position: 250% center; }
    }

    /* Tactile Neon Button Press & Glow */
    button {
      transition: transform 0.12s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.2s ease !important;
    }
    button:active {
      transform: scale(0.95) !important;
      box-shadow: 0 0 18px var(--sv-glow) !important;
    }

    /* Floating Visual Dock */
    #svVisualDock {
      position: fixed; bottom: 12px; left: 12px; z-index: 999985;
      display: flex; align-items: center; gap: 5px;
      background: rgba(9, 13, 24, 0.88); border: 1.5px solid var(--sv-accent);
      border-radius: 999px; padding: 4px 8px;
      box-shadow: 0 4px 20px var(--sv-glow);
    }
    .sv-vdot {
      width: 16px; height: 16px; border-radius: 50%; border: 1.5px solid #fff;
      cursor: pointer; padding: 0 !important; min-width: 16px !important;
    }
    .sv-emoji-float {
      position: fixed; bottom: 60px; font-size: 28px; pointer-events: none;
      z-index: 9999991; animation: svFloatUp 2.1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      filter: drop-shadow(0 4px 10px rgba(0,0,0,0.6));
    }
    @keyframes svFloatUp {
      0%   { transform: translateY(0) scale(0.5) rotate(-12deg); opacity: 0; }
      18%  { opacity: 1; transform: translateY(-40px) scale(1.25) rotate(8deg); }
      100% { transform: translateY(-340px) scale(0.9) rotate(-10deg); opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  // 2. Live 60FPS Cosmic Starfield & Shooting Stars Canvas
  const bgC = document.createElement('canvas');
  bgC.id = 'sammuCosmicBgCanvas';
  document.body.prepend(bgC);
  const bgCtx = bgC.getContext('2d');

  function resizeBg() {
    bgC.width = window.innerWidth;
    bgC.height = window.innerHeight;
  }
  resizeBg();
  window.addEventListener('resize', resizeBg);

  const stars = Array.from({ length: 55 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: Math.random() * 1.8 + 0.5,
    vx: (Math.random() - 0.5) * 0.25,
    vy: (Math.random() - 0.5) * 0.25,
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

  // 3. Fireworks & Victory Confetti Cannon
  const fxC = document.createElement('canvas');
  fxC.id = 'sammuFxCanvas';
  document.body.appendChild(fxC);
  const fxCtx = fxC.getContext('2d');
  let particles = [];

  function resizeFx() {
    fxC.width = window.innerWidth;
    fxC.height = window.innerHeight;
  }
  resizeFx();
  window.addEventListener('resize', resizeFx);

  window.launchSammuFireworks = function(bursts = 3) {
    const colors = ['#38bdf8', '#facc15', '#ec4899', '#4ade80', '#a855f7', '#fb923c'];
    for (let b = 0; b < bursts; b++) {
      setTimeout(() => {
        const cx = fxC.width * (0.2 + Math.random() * 0.6);
        const cy = fxC.height * (0.2 + Math.random() * 0.4);
        for (let i = 0; i < 42; i++) {
          const ang = (Math.PI * 2 * i) / 42 + (Math.random() * 0.2);
          const spd = Math.random() * 5.5 + 2;
          particles.push({
            x: cx, y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: colors[i % colors.length],
            alpha: 1,
            size: Math.random() * 3.5 + 2
          });
        }
      }, b * 280);
    }
  };

  function tickFx() {
    if (particles.length > 0) {
      fxCtx.clearRect(0, 0, fxC.width, fxC.height);
      particles = particles.filter(p => p.alpha > 0.02);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.alpha -= 0.018;
        fxCtx.globalAlpha = p.alpha;
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        fxCtx.fill();
      });
      fxCtx.globalAlpha = 1;
    }
    requestAnimationFrame(tickFx);
  }
  tickFx();

  // 4. Floating Emoji Storm on Reactions & Wins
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
    if (['🔥', '😂', '💀', '👑', '❤️', '❤'].includes(t)) {
      window.spawnFloatingEmoji(t, 6);
    }
  }, true);

  // 5. Floating Theme Switcher + Fireworks Trigger Pill
  const dock = document.createElement('div');
  dock.id = 'svVisualDock';
  dock.innerHTML =
    '<button class="sv-vdot" style="background:#38bdf8;" title="Cyber Neon" onclick="document.body.className=\'\'"></button>' +
    '<button class="sv-vdot" style="background:#facc15;" title="Royal Gold" onclick="document.body.className=\'theme-gold\'"></button>' +
    '<button class="sv-vdot" style="background:#4ade80;" title="Emerald Matrix" onclick="document.body.className=\'theme-matrix\'"></button>' +
    '<button class="sv-vdot" style="background:#f43f5e;" title="Crimson Dragon" onclick="document.body.className=\'theme-crimson\'"></button>' +
    '<button class="sv-vdot" style="background:#f472b6;" title="Sakura Anime" onclick="document.body.className=\'theme-sakura\'"></button>' +
    '<button onclick="launchSammuFireworks(3);spawnFloatingEmoji(\'🔥\',7)" style="background:none;border:none;color:#fde047;font-size:12px;font-weight:900;padding:0 4px !important;cursor:pointer;">🎆 Hype</button>';
  document.body.appendChild(dock);

  // Auto-trigger fireworks on any match win!
  const hookWinFx = setInterval(() => {
    if (typeof socket === 'undefined' || window._winFxBound) return;
    window._winFxBound = true;
    clearInterval(hookWinFx);
    socket.on('announceWinner', () => {
      window.launchSammuFireworks(4);
      window.spawnFloatingEmoji('🏆', 8);
    });
    socket.on('svBattleEnd', (res) => {
      if (res && res.won) {
        window.launchSammuFireworks(4);
        window.spawnFloatingEmoji('👑', 8);
      }
    });
  }, 600);
})();
