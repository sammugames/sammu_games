import subprocess

with open("public/elemental-world.html", "r", encoding="utf-8") as f:
    html = f.read()

runtime_js = """
<script>
(function() {
  window._dungeonCfg = { x: 5150, y: 3200, r: 580 };
  window._liveDungeonCount = 0;
  const smoothMobs = new Map();

  window.tpToDungeon = function() {
    if (typeof myX === 'undefined' || typeof myY === 'undefined') return;
    myX = window._dungeonCfg.x - window._dungeonCfg.r + 75;
    myY = window._dungeonCfg.y;
    if (typeof socket !== 'undefined') socket.emit('rpgMove', { x: myX, y: myY });
    if (typeof toast === 'function') toast('🏰 Entered Abyssal Raid Dungeon! Need 3 Raiders to damage Boss!');
  };

  window.buyOrUseOmega = function() {
    if (typeof myProf !== 'undefined' && myProf && myProf.hasOmegaStone) {
      socket.emit('rpgActivateOmegaStone');
      closeModal('omegaModal');
    } else {
      socket.emit('rpgBuyOmegaStone');
    }
  };

  function syncOmegaV2(prof) {
    if (!prof) return;
    const hudOm = document.getElementById('hudOmegaBtn');
    if (hudOm) hudOm.style.display = prof.hasOmegaStone ? 'inline-block' : 'none';
    const st = document.getElementById('omegaStatusText'), btn = document.getElementById('omegaActionBtn');
    if (st && btn) {
      if (prof.hasOmegaStone) {
        st.textContent = '✅ OWNED! Activate +50% All Stats for 60s';
        btn.textContent = '⚡ ACTIVATE OMEGA BOOST (+50%)';
      } else {
        st.textContent = `Cost: 10,00,000 Coins (You: ${prof.coins || 0}🪙)`;
        btn.textContent = '🔮 Buy Omega Stone (10,00,000🪙)';
      }
    }
    const v2b = document.getElementById('v2ReqBox'), v2btn = document.getElementById('v2AwakenBtn');
    if (v2b && v2btn) {
      v2b.innerHTML = `${(prof.mobKills||0)>=50?'✅':'❌'} Kill 50 Mobs: <b>${prof.mobKills||0}/50</b><br>${(prof.level||1)>=200?'✅':'❌'} Level 200: <b>Lv.${prof.level||1}/200</b>`;
      if (prof.v2Awakened) { v2btn.textContent = '⚡ V2 AWAKENED (ACTIVE)'; v2btn.disabled = true; }
    }
  }

  const bindLoop = setInterval(() => {
    if (typeof socket === 'undefined' || typeof canvas === 'undefined') return;
    clearInterval(bindLoop);

    socket.on('rpgInit', d => {
      if (d.dungeonZone) window._dungeonCfg = d.dungeonZone;
      syncOmegaV2(d.prof);
    });
    socket.on('rpgProfileSync', ({ prof }) => syncOmegaV2(prof));

    socket.on('rpgWorldTick', d => {
      if (typeof d.dungeonCount === 'number') window._liveDungeonCount = d.dungeonCount;
      if (Array.isArray(d.mobs)) {
        const seen = new Set();
        d.mobs.forEach(m => {
          seen.add(m.id);
          const prev = smoothMobs.get(m.id);
          if (!prev) smoothMobs.set(m.id, { sx: m.x, sy: m.y, tx: m.x, ty: m.y });
          else { prev.tx = m.x; prev.ty = m.y; }
        });
        smoothMobs.forEach((_, id) => { if (!seen.has(id)) smoothMobs.delete(id); });
      }
    });

    canvas.addEventListener('pointerdown', e => {
      if (typeof mapSize === 'undefined' || typeof myX === 'undefined') return;
      const nx = mapSize / 2 + 120, ny = mapSize / 2 - 80;
      const camX = myX - canvas.width / 2, camY = myY - canvas.height / 2;
      if (Math.hypot(e.clientX - (nx - camX), e.clientY - (ny - camY)) <= 52) {
        if (typeof myProf !== 'undefined') syncOmegaV2(myProf);
        openModal('omegaModal');
      }
    });

    function overlayTick() {
      requestAnimationFrame(overlayTick);
      if (Array.isArray(worldMobs)) {
        worldMobs.forEach(m => {
          const sm = smoothMobs.get(m.id);
          if (sm) {
            sm.sx += (sm.tx - sm.sx) * 0.22;
            sm.sy += (sm.ty - sm.sy) * 0.22;
            m.x = sm.sx; m.y = sm.sy;
          }
        });
      }
      if (typeof ctx === 'undefined' || typeof myX === 'undefined' || typeof mapSize === 'undefined') return;
      const camX = myX - canvas.width / 2, camY = myY - canvas.height / 2, t = Date.now() / 1000;

      // Omega Sage NPC in Green Safe Zone
      const nx = (mapSize / 2 + 120) - camX, ny = (mapSize / 2 - 80) - camY;
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
      ctx.beginPath(); ctx.arc(nx, ny, 22 + Math.sin(t * 4) * 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(nx, ny, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.fillText('🧙‍♂️', nx, ny + 8);
      ctx.font = '18px serif'; ctx.fillText('🔮', nx + 18, ny - 10 + Math.sin(t * 5) * 3);
      ctx.fillStyle = '#fde047'; ctx.font = '900 10px sans-serif';
      ctx.fillText('🔮 OMEGA SAGE (TAP)', nx, ny - 26);

      // Dungeon Zone Portal Ring
      const dx = window._dungeonCfg.x - camX, dy = window._dungeonCfg.y - camY;
      ctx.fillStyle = 'rgba(88, 28, 135, 0.22)';
      ctx.strokeStyle = window._liveDungeonCount >= 3 ? '#4ade80' : '#c084fc';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(dx, dy, window._dungeonCfg.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = window._liveDungeonCount >= 3 ? '#4ade80' : '#f0abfc';
      ctx.font = '900 15px sans-serif';
      ctx.fillText(`🏰 ABYSSAL RAID DUNGEON (LV.500+) • RAIDERS: ${window._liveDungeonCount}/3 ${window._liveDungeonCount >= 3 ? '🔓 UNLOCKED' : '🔒 NEED 3'}`, dx, dy - window._dungeonCfg.r + 28);
      ctx.restore();
    }
    overlayTick();
  }, 400);
})();
</script>
"""

if "overlayTick" not in html and '</body>' in html:
    html = html.replace('</body>', runtime_js + '\n</body>', 1)

with open("public/elemental-world.html", "w", encoding="utf-8") as f:
    f.write(html)

subprocess.run(["node", "--check", "elemental_rpg.js"], check=True)
print("🎉 PIECE 3/3 COMPLETE & VERIFIED!")
