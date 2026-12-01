import os, shutil

BASE = os.path.expanduser('~/sammu_games')
MULTI_PATH = os.path.join(BASE, 'multi_servers.js')

shutil.copy2(MULTI_PATH, MULTI_PATH + '.pre_sf2_bak')

with open(MULTI_PATH, 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Upgrade Server Showcase to support Upvotes + Coin Rewards + Frame SFX
old_server_hook = "    socket.on('postStudioAnimation', (data) => {"
new_server_hook = """    socket.on('upvoteAnimeShowcase', (itemId) => {
        const srvId = socket.activeServerId;
        if (!srvId || !itemId) return;
        const sc = getServerShowcase(srvId);
        const item = sc.items.find(x => x.id === itemId);
        if (!item) return;
        if (!Array.isArray(item.voters)) item.voters = [];
        const voterKey = (socket.username || socket.id).toLowerCase();
        if (item.voters.includes(voterKey)) return;
        item.voters.push(voterKey);
        item.likes = (item.likes || 0) + 1;
        if (item.likes === 5 && typeof addCoins === 'function') {
            addCoins(item.creator, 500);
            io.to(srvId).emit('message', {
                username: "Sammu's Bot",
                text: `🎬🔥 **VIRAL ANIME!** **"${item.title}"** by **${item.creator}** hit **5 Likes** and won **+500🪙**!`,
                _serverId: srvId
            });
        }
        saveServerShowcaseDB();
        io.to(srvId).emit('animeShowcaseSync', { ...sc, _serverId: srvId });
    });

    socket.on('postStudioAnimation', (data) => {"""

if 'upvoteAnimeShowcase' not in code and old_server_hook in code:
    code = code.replace(old_server_hook, new_server_hook, 1)

# 2. Inject SammuFlip V2 Audio FX, Canvas Nudge/Move, Manga Stamps & Showcase Likes
sf2_addon = """
<script id="sammuFlipV2Addon">
(function() {
  if (window._sfV2Loaded) return;
  window._sfV2Loaded = true;

  // WebAudio Anime SFX Synth for Frames
  window.playSfAnimeSfx = function(type) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = window._singletonAC || new AC();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      if (type === 'boom') {
        o.type = 'sawtooth'; o.frequency.setValueAtTime(140, now); o.frequency.exponentialRampToValueAtTime(28, now + 0.45);
        g.gain.setValueAtTime(0.45, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.5);
      } else if (type === 'zap') {
        o.type = 'square'; o.frequency.setValueAtTime(1200, now); o.frequency.exponentialRampToValueAtTime(180, now + 0.18);
        g.gain.setValueAtTime(0.25, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.21);
      } else if (type === 'slash') {
        o.type = 'triangle'; o.frequency.setValueAtTime(950, now); o.frequency.exponentialRampToValueAtTime(120, now + 0.14);
        g.gain.setValueAtTime(0.3, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.16);
      } else if (type === 'boing') {
        o.type = 'sine'; o.frequency.setValueAtTime(220, now); o.frequency.exponentialRampToValueAtTime(680, now + 0.22);
        g.gain.setValueAtTime(0.3, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.25);
      }
    } catch (e) {}
  };

  // Shift/Move current frame drawing for instant walk/run cycles
  window.sfShiftFrame = function(dx, dy) {
    const mainC = document.getElementById('sfMainCanvas');
    const bgSel = document.getElementById('sfBgPreset');
    if (!mainC) return;
    const ctx = mainC.getContext('2d');
    const tmp = document.createElement('canvas');
    tmp.width = mainC.width; tmp.height = mainC.height;
    tmp.getContext('2d').drawImage(mainC, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = bgSel ? bgSel.value : '#ffffff';
    ctx.fillRect(0, 0, mainC.width, mainC.height);
    ctx.drawImage(tmp, dx, dy);
  };

  // Stamp Manga VFX & Speech Bubbles onto center of frame
  window.sfStampVfx = function(txt) {
    const mainC = document.getElementById('sfMainCanvas');
    if (!mainC) return;
    const ctx = mainC.getContext('2d');
    ctx.save();
    ctx.font = txt.length > 2 ? '900 22px Impact, sans-serif' : '42px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (txt.length > 2) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.strokeText(txt, 240, 52);
      ctx.fillText(txt, 240, 52);
    } else {
      ctx.fillText(txt, 240, 135);
    }
    ctx.restore();
  };

  function injectV2StudioBar() {
    const modal = document.getElementById('sfArenaModal');
    const stage = modal && modal.querySelector('.sf-stage');
    if (!modal || !stage || document.getElementById('sfV2ProBar')) return;

    const bar = document.createElement('div');
    bar.id = 'sfV2ProBar';
    bar.className = 'sf-bar';
    bar.style.borderTop = '1px solid #26324d';
    bar.innerHTML =
      '<span style="font-size:10px;color:#38bdf8;font-weight:900;">MOVE:</span>' +
      '<button class="sf-btn" onclick="sfShiftFrame(-12,0)">⬅</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(0,-12)">⬆</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(0,12)">⬇</button>' +
      '<button class="sf-btn" onclick="sfShiftFrame(12,0)">➡</button>' +
      '<span style="font-size:10px;color:#facc15;font-weight:900;margin-left:4px;">VFX:</span>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'💥\\')">💥</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'⚡\\')">⚡</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'🔥\\')">🔥</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'⚔️\\')">⚔️</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'NANI?!\\')">💬 NANI?!</button>' +
      '<button class="sf-btn" onclick="sfStampVfx(\\'BANKAI!\\')">💬 BANKAI!</button>' +
      '<span style="font-size:10px;color:#e879f9;font-weight:900;margin-left:4px;">SFX:</span>' +
      '<button class="sf-btn" onclick="playSfAnimeSfx(\\'boom\\')">💣 Boom</button>' +
      '<button class="sf-btn" onclick="playSfAnimeSfx(\\'zap\\')">⚡ Zap</button>' +
      '<button class="sf-btn" onclick="playSfAnimeSfx(\\'slash\\')">🗡 Slash</button>' +
      '<button class="sf-btn" onclick="playSfAnimeSfx(\\'boing\\')">😂 Boing</button>';
    modal.insertBefore(bar, stage);
  }

  setInterval(injectV2StudioBar, 1200);
})();
</script>
"""

if 'sammuFlipV2Addon' not in code:
    code = code.replace("</body>', SAMMU_ANIMATOR_ARENA_UI", "</body>', SAMMU_ANIMATOR_ARENA_UI + " + repr(sf2_addon) + " + '")

with open(MULTI_PATH, 'w', encoding='utf-8') as f:
    f.write(code)

print("✅ SammuFlip PRO MAX upgraded to V2 (Move/Nudge, Manga Stamps, Anime SFX & Showcase Upvotes)!")
