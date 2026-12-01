import os

BASE = os.path.expanduser('~/sammu_games')
MULTI_PATH = os.path.join(BASE, 'multi_servers.js')

with open(MULTI_PATH, 'r', encoding='utf-8') as f:
    code = f.read()

PART2_JS = r"""
const SAMMU_ANIMATOR_MOBILE_JS = `
<script id="sfMobileProController">
(function() {
  if (window._sfMobileProInit) return;
  window._sfMobileProInit = true;

  window.playSfAnimeSfx = function(type) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = window._singletonAC || new AC();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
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
    const mainC = document.getElementById('sfMainCanvas');
    const bgSel = document.getElementById('sfBgPreset');
    if (!mainC) return;
    const ctx = mainC.getContext('2d');
    const tmp = document.createElement('canvas');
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
    const toolsBar = bars;
    const colorsBar = bars;
    const vfxBar = document.getElementById('sfMobileVfxBar');
    const moveBar = document.getElementById('sfMobileMoveBar');
    document.querySelectorAll('.sf-mtab').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    if (toolsBar) toolsBar.style.display = (tabName === 'draw') ? 'flex' : 'none';
    if (colorsBar) colorsBar.style.display = (tabName === 'colors') ? 'flex' : 'none';
    if (vfxBar) vfxBar.style.display = (tabName === 'vfx') ? 'flex' : 'none';
    if (moveBar) moveBar.style.display = (tabName === 'move') ? 'flex' : 'none';
  };

  function bootMobileStudio() {
    const modal = document.getElementById('sfArenaModal');
    if (!modal || document.getElementById('sfMobileTabs')) return;
    const bars = modal.querySelectorAll('.sf-bar');
    const toolsBar = bars;
    const stage = modal.querySelector('.sf-stage');
    if (!toolsBar || !stage) return;

    const tabBar = document.createElement('div');
    tabBar.id = 'sfMobileTabs';
    tabBar.innerHTML =
      '<button class="sf-mtab active" data-tab="draw" onclick="switchSfMobileTab(\\'draw\\')">🖊 Brushes</button>' +
      '<button class="sf-mtab" data-tab="colors" onclick="switchSfMobileTab(\\'colors\\')">🎨 Colors</button>' +
      '<button class="sf-mtab" data-tab="vfx" onclick="switchSfMobileTab(\\'vfx\\')">💥 VFX & SFX</button>' +
      '<button class="sf-mtab" data-tab="move" onclick="switchSfMobileTab(\\'move\\')">🕹 Move & Save</button>';
    modal.insertBefore(tabBar, toolsBar);

    const vfxBar = document.createElement('div');
    vfxBar.id = 'sfMobileVfxBar'; vfxBar.className = 'sf-bar'; vfxBar.style.display = 'none';
    vfxBar.innerHTML =
      '<button class="sf-btn" onclick="sfStampVfx(\\'💥\\')">💥</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'⚡\\')">⚡</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'🔥\\')">🔥</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'⚔️\\')">⚔️</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'NANI?!\\')">💬 NANI?!</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'BANKAI!\\')">💬 BANKAI!</button>' +
      '<button class="sf-btn" style="background:#7c3aed;" onclick="playSfAnimeSfx(\\'boom\\')">🔊 Boom</button>' +
      '<button class="sf-btn" style="background:#7c3aed;" onclick="playSfAnimeSfx(\\'zap\\')">🔊 Zap</button>' +
      '<button class="sf-btn" style="background:#7c3aed;" onclick="playSfAnimeSfx(\\'slash\\')">🔊 Slash</button>' +
      '<button class="sf-btn" style="background:#7c3aed;" onclick="playSfAnimeSfx(\\'boing\\')">🔊 Boing</button>';
    modal.insertBefore(vfxBar, stage);

    const moveBar = document.createElement('div');
    moveBar.id = 'sfMobileMoveBar'; moveBar.className = 'sf-bar'; moveBar.style.display = 'none';
    moveBar.innerHTML =
      '<button class="sf-btn" onclick="sfShiftFrame(-14,0)">⬅ Left</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(0,-14)">⬆ Up</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(0,14)">⬇ Down</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(14,0)">➡ Right</button>' +
      '<button class="sf-btn" onclick="document.getElementById(\\'sfPngBtn\\').click()">💾 PNG</button>' +
      '<button class="sf-btn" style="background:#dc2626;" onclick="document.getElementById(\\'sfVideoBtn\\').click()">🎥 Video</button>' +
      '<button class="sf-btn" style="background:#0284c7;" onclick="document.getElementById(\\'sfTutBtn\\').click()">❓ Guide</button>';
    modal.insertBefore(moveBar, stage);

    switchSfMobileTab('draw');
  }

  setInterval(bootMobileStudio, 800);
})();
</script>
`;
"""

target = "body = body.replace('</body>', SAMMU_ANIMATOR_ARENA_UI + SAMMU_ANIMATOR_MOBILE_CSS + '\\n</body>');"
if target in code and 'SAMMU_ANIMATOR_MOBILE_JS' not in code:
    code = code.replace(
        target,
        PART2_JS + "\n            body = body.replace('</body>', SAMMU_ANIMATOR_ARENA_UI + SAMMU_ANIMATOR_MOBILE_CSS + SAMMU_ANIMATOR_MOBILE_JS + '\\n</body>');"
    )

with open(MULTI_PATH, 'w', encoding='utf-8') as f:
    f.write(code)
print("✅ Part 2/2 Done: Controller injected!")
