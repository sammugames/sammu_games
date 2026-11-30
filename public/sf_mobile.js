(function() {
  if (window._sfMobileFixApplied) return;
  window._sfMobileFixApplied = true;

  const st = document.createElement('style');
  st.id = 'sfMobileAccurateFix';
  st.textContent = `
    #sfArenaModal {
      position: fixed !important; inset: 0 !important;
      height: 100dvh !important; max-height: 100dvh !important; width: 100vw !important;
      background: #060913 !important;
      flex-direction: column !important; justify-content: space-between !important;
      overflow: hidden !important; z-index: 9999995 !important;
    }
    #sfArenaModal .sf-top {
      display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important;
      align-items: center !important; justify-content: flex-start !important;
      overflow-x: auto !important; -webkit-overflow-scrolling: touch !important;
      padding: 5px 6px !important; gap: 5px !important; flex-shrink: 0 !important;
      scrollbar-width: none !important;
    }
    #sfArenaModal .sf-top::-webkit-scrollbar { display: none; }
    #sfArenaModal .sf-top > span:first-child { display: none !important; }
    #sfArenaModal .sf-top > div {
      display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important;
      align-items: center !important; gap: 5px !important; width: auto !important;
    }
    #sfArenaModal button, #sfArenaModal select, #sfArenaModal .sf-btn, #sfArenaModal .sf-sel {
      width: auto !important; min-width: max-content !important; flex-shrink: 0 !important;
      padding: 6px 9px !important; font-size: 11px !important; margin: 0 !important;
      border-radius: 8px !important; display: inline-flex !important; align-items: center !important;
    }
    #sfMobileTabs {
      display: grid !important; grid-template-columns: repeat(4, 1fr) !important;
      background: #090e1a !important; border-bottom: 1px solid #1e293b !important;
      padding: 4px 6px !important; gap: 4px !important; flex-shrink: 0 !important;
    }
    #sfMobileTabs .sf-mtab {
      width: 100% !important; min-width: 0 !important; justify-content: center !important;
      background: #151f33; color: #94a3b8; border: 1px solid #26324d;
      border-radius: 8px; padding: 6px 2px !important; font-size: 11px; font-weight: 800;
    }
    #sfMobileTabs .sf-mtab.active {
      background: linear-gradient(90deg, #00f5d4, #0284c7) !important;
      color: #04131c !important; border-color: #00f5d4 !important;
    }
    #sfArenaModal .sf-bar {
      display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important;
      align-items: center !important; overflow-x: auto !important;
      -webkit-overflow-scrolling: touch !important; padding: 5px 6px !important; gap: 5px !important;
      min-height: 36px !important; flex-shrink: 0 !important; scrollbar-width: none !important;
    }
    #sfArenaModal .sf-bar::-webkit-scrollbar { display: none; }
    #sfArenaModal .sf-swatch { width: 24px !important; height: 24px !important; flex-shrink: 0 !important; }
    #sfArenaModal .sf-stage {
      flex: 1 1 auto !important; min-height: 0 !important; padding: 6px !important;
      display: flex !important; align-items: center !important; justify-content: center !important;
    }
    #sfCanvasBox {
      width: 100% !important; max-width: min(96vw, calc((100dvh - 205px) * 1.77)) !important;
      aspect-ratio: 16 / 9 !important; height: auto !important; max-height: 100% !important;
    }
    #sfArenaModal .sf-dock {
      padding: 5px 6px calc(6px + env(safe-area-inset-bottom)) 6px !important;
      flex-shrink: 0 !important; gap: 4px !important;
    }
    #sfArenaModal .sf-dock > div:first-child {
      display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important;
      overflow-x: auto !important; gap: 5px !important; align-items: center !important;
    }
    #sfArenaModal .sf-thumb { width: 52px !important; height: 32px !important; }
  `;
  document.head.appendChild(st);

  window.playSfAnimeSfx = function(type) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = window._singletonAC || new AC();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      const cfg = {
        boom:  { t: 'sawtooth', f1: 140, f2: 28,  d: 0.45, v: 0.45 },
        zap:   { t: 'square',   f1: 1200,f2: 180, d: 0.18, v: 0.25 },
        slash: { t: 'triangle', f1: 950, f2: 120, d: 0.14, v: 0.30 },
        boing: { t: 'sine',     f1: 220, f2: 680, d: 0.22, v: 0.30 }
      }[type] || { t: 'sine', f1: 500, f2: 800, d: 0.15, v: 0.25 };
      o.type = cfg.t; o.frequency.setValueAtTime(cfg.f1, now);
      o.frequency.exponentialRampToValueAtTime(cfg.f2, now + cfg.d);
      g.gain.setValueAtTime(cfg.v, now); g.gain.exponentialRampToValueAtTime(0.001, now + cfg.d + 0.02);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + cfg.d + 0.03);
    } catch (e) {}
  };

  window.sfShiftFrame = function(dx, dy) {
    const mainC = document.getElementById('sfMainCanvas'), bgSel = document.getElementById('sfBgPreset');
    if (!mainC) return;
    const ctx = mainC.getContext('2d'), tmp = document.createElement('canvas');
    tmp.width = mainC.width; tmp.height = mainC.height;
    tmp.getContext('2d').drawImage(mainC, 0, 0);
    ctx.globalAlpha = 1; ctx.fillStyle = bgSel ? bgSel.value : '#ffffff';
    ctx.fillRect(0, 0, mainC.width, mainC.height); ctx.drawImage(tmp, dx, dy);
  };

  window.sfStampVfx = function(txt) {
    const mainC = document.getElementById('sfMainCanvas');
    if (!mainC) return;
    const ctx = mainC.getContext('2d');
    ctx.save();
    ctx.font = txt.length > 2 ? '900 24px Impact, sans-serif' : '44px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (txt.length > 2) {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
      ctx.strokeText(txt, 240, 48); ctx.fillText(txt, 240, 48);
    } else {
      ctx.fillText(txt, 240, 135);
    }
    ctx.restore();
  };

  window.switchSfMobileTab = function(tabName) {
    const modal = document.getElementById('sfArenaModal');
    if (!modal) return;
    const bars = modal.querySelectorAll('.sf-bar');
    const toolsBar = bars, colorsBar = bars;
    const vfxBar = document.getElementById('sfMobileVfxBar');
    const moveBar = document.getElementById('sfMobileMoveBar');
    document.querySelectorAll('#sfMobileTabs .sf-mtab').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    if (toolsBar) toolsBar.style.setProperty('display', tabName === 'draw' ? 'flex' : 'none', 'important');
    if (colorsBar) colorsBar.style.setProperty('display', tabName === 'colors' ? 'flex' : 'none', 'important');
    if (vfxBar) vfxBar.style.setProperty('display', tabName === 'vfx' ? 'flex' : 'none', 'important');
    if (moveBar) moveBar.style.setProperty('display', tabName === 'move' ? 'flex' : 'none', 'important');
  };

  function setupMobileStudioTabs() {
    const modal = document.getElementById('sfArenaModal');
    if (!modal || document.getElementById('sfMobileTabs')) return;
    const bars = modal.querySelectorAll('.sf-bar'), toolsBar = bars, stage = modal.querySelector('.sf-stage');
    if (!toolsBar || !stage) return;

    const tabBar = document.createElement('div');
    tabBar.id = 'sfMobileTabs';
    tabBar.innerHTML =
      '<button class="sf-mtab active" data-tab="draw" onclick="switchSfMobileTab(\'draw\')">🖊 Brushes</button>' +
      '<button class="sf-mtab" data-tab="colors" onclick="switchSfMobileTab(\'colors\')">🎨 Colors</button>' +
      '<button class="sf-mtab" data-tab="vfx" onclick="switchSfMobileTab(\'vfx\')">💥 VFX & SFX</button>' +
      '<button class="sf-mtab" data-tab="move" onclick="switchSfMobileTab(\'move\')">🕹 Move</button>';
    modal.insertBefore(tabBar, toolsBar);

    const vfxBar = document.createElement('div');
    vfxBar.id = 'sfMobileVfxBar'; vfxBar.className = 'sf-bar';
    vfxBar.innerHTML =
      '<button class="sf-btn" onclick="sfStampVfx(\'💥\')">💥</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\'⚡\')">⚡</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\'🔥\')">🔥</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\'⚔️\')">⚔️</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\'NANI?!\')">💬 NANI?!</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\'BANKAI!\')">💬 BANKAI!</button>' +
      '<button class="sf-btn" style="background:#7c3aed;" onclick="playSfAnimeSfx(\'boom\')">🔊 Boom</button>' +
      '<button class="sf-btn" style="background:#7c3aed;" onclick="playSfAnimeSfx(\'zap\')">🔊 Zap</button>' +
      '<button class="sf-btn" style="background:#7c3aed;" onclick="playSfAnimeSfx(\'slash\')">🔊 Slash</button>' +
      '<button class="sf-btn" style="background:#7c3aed;" onclick="playSfAnimeSfx(\'boing\')">🔊 Boing</button>';
    modal.insertBefore(vfxBar, stage);

    const moveBar = document.createElement('div');
    moveBar.id = 'sfMobileMoveBar'; moveBar.className = 'sf-bar';
    moveBar.innerHTML =
      '<button class="sf-btn" onclick="sfShiftFrame(-14,0)">⬅ Left</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(0,-14)">⬆ Up</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(0,14)">⬇ Down</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(14,0)">➡ Right</button>';
    modal.insertBefore(moveBar, stage);

    switchSfMobileTab('draw');
  }

  setInterval(setupMobileStudioTabs, 800);
})();
