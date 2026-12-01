import re, time

# 1. Exclude Hoop Shootout, Fruit Slash & Lightning Reflex from Auto-Bot random pool in server.js
with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

srv = srv.replace(
    "const g = TOURNEY_GAME_POOL[Math.floor(Math.random() * TOURNEY_GAME_POOL.length)];",
    "const _safePool = TOURNEY_GAME_POOL.filter(x => !/Hoop|Fruit|Lightning/i.test(x.name || ''));\n        const g = (_safePool.length ? _safePool : TOURNEY_GAME_POOL)[Math.floor(Math.random() * (_safePool.length || TOURNEY_GAME_POOL.length))];"
)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

# 2. Tame their popup overlays in public/sammu_arcade_ui.js so they dock compactly instead of full-screen!
with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

tame_css_js = """
// === COMPACT DOCKED MODE FOR HOOP SHOOTOUT, FRUIT SLASH & LIGHTNING REFLEX ===
(function() {
  if (window._tame3PopupsLoaded) return;
  window._tame3PopupsLoaded = true;

  const st = document.createElement('style');
  st.textContent = `
    #hoopOverlay, #fruitOverlay, #reflexOverlay,
    [id*="hoopModal"], [id*="fruitModal"], [id*="reflexModal"],
    [id*="Hoop"], [id*="Fruit"], [id*="Lightning"] {
      position: relative !important;
      inset: auto !important;
      width: 100% !important;
      max-width: 100% !important;
      height: auto !important;
      max-height: 280px !important;
      margin: 8px 0 !important;
      border-radius: 14px !important;
      z-index: 50 !important;
      box-shadow: 0 4px 16px rgba(0,0,0,0.5) !important;
    }
    #hoopOverlay canvas, #fruitOverlay canvas, #reflexOverlay canvas {
      max-height: 210px !important;
      width: 100% !important;
      object-fit: contain !important;
    }
  `;
  document.head.appendChild(st);

  // Move any full-screen overlay for those 3 games directly into the main arena box if they spawn on body
  setInterval(function() {
    const arenaAnchor = document.getElementById('gameArea') || document.getElementById('arenaBox') || document.querySelector('.game-container');
    if (!arenaAnchor) return;
    document.querySelectorAll('body > div').forEach(function(div) {
      const txt = (div.textContent || '');
      if (/Hoop Shootout|Fruit Slash|Lightning Reflex/i.test(txt) && !div.closest('#sammuArcadeMenuModal') && div.id !== 'pyArcadeModal') {
        if (div.parentElement === document.body) {
          arenaAnchor.prepend(div);
        }
      }
    });
  }, 500);
})();
"""

if '_tame3PopupsLoaded' not in js:
    js = js.rstrip() + '\n\n' + tame_css_js
    with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
        f.write(js)

v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    h = f.read()
h = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', h)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(h)

print(f"✅ Tamed Hoop Shootout, Fruit Slash & Lightning Reflex popups (v={v})!")
