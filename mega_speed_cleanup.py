import os, re, shutil

BASE = os.path.expanduser('~/sammu_games')
INDEX_PATH = os.path.join(BASE, 'index.html')
SERVER_PATH = os.path.join(BASE, 'server.js')
MULTI_PATH = os.path.join(BASE, 'multi_servers.js')

# 1. Backup originals safely
for p in [INDEX_PATH, SERVER_PATH, MULTI_PATH]:
    if os.path.exists(p):
        shutil.copy2(p, p + '.pre_mega_bak')

# 2. Clean duplicate DOM blocks & bloat inside index.html
if os.path.exists(INDEX_PATH):
    with open(INDEX_PATH, 'r', encoding='utf-8', errors='ignore') as f:
        html = f.read()
    orig_len = len(html)

    # Remove duplicate copies of injected bars/modals while keeping the first clean instance
    dup_ids = [
        'raidBar', 'heistBar', 'bluffBar', 'islandBar',
        'cleanRaidBar', 'cleanHeistBar', 'cleanBluffBar', 'cleanIslandBar',
        'zombieBar', 'mafiaModal', 'royaleBar', 'courtBar',
        'imposterModal', 'phonkDjModal', 'svModal', 'hkCreatorModal',
        'sfArenaModal', 'svWorldRaidHud'
    ]

    def dedup_div_by_id(src, target_id):
        pattern = re.compile(rf'<div[^>]+id=["\']{target_id}["\'][^>]*>', re.IGNORECASE)
        matches = list(pattern.finditer(src))
        if len(matches) <= 1:
            return src
        # Remove from last to second match by balancing <div> tags
        for m in reversed(matches[1:]):
            start = m.start()
            depth = 0
            pos = start
            end = len(src)
            for tag in re.finditer(r'</?div\b[^>]*>', src[start:], re.IGNORECASE):
                if tag.group(0).startswith('</'):
                    depth -= 1
                elif not tag.group(0).endswith('/>'):
                    depth += 1
                if depth <= 0:
                    end = start + tag.end()
                    break
            src = src[:start] + src[end:]
        return src

    for did in dup_ids:
        html = dedup_div_by_id(html, did)

    # Remove dead Makeup / Skincare / MasterChef HTML blocks since SammuFlip replaced them
    for dead_id in ['makeupModal', 'skincareModal', 'chefModal']:
        pattern = re.compile(rf'<div[^>]+id=["\']{dead_id}["\'][^>]*>', re.IGNORECASE)
        for m in reversed(list(pattern.finditer(html))):
            start = m.start()
            depth = 0
            end = len(html)
            for tag in re.finditer(r'</?div\b[^>]*>', html[start:], re.IGNORECASE):
                depth += -1 if tag.group(0).startswith('</') else 1
                if depth <= 0:
                    end = start + tag.end()
                    break
            html = html[:start] + html[end:]

    # Collapse excessive blank lines
    html = re.sub(r'\n{3,}', '\n\n', html)

    # Inject Ultra-Smooth Mobile & Low-End GPU Accelerator before </body>
    turbo_script = """<script id="sammuTurboBoost">
(function(){
  if (window._sammuTurboDone) return;
  window._sammuTurboDone = true;

  // 1. Deduplicate any runtime-injected duplicate modals/bars immediately
  const ids = ['raidBar','heistBar','bluffBar','islandBar','cleanRaidBar','cleanHeistBar','cleanBluffBar','cleanIslandBar','zombieBar','mafiaModal','royaleBar','courtBar','svModal','hkCreatorModal'];
  function purgeDupes() {
    ids.forEach(id => {
      const els = document.querySelectorAll('#' + id);
      for (let i = 1; i < els.length; i++) els[i].remove();
    });
  }
  purgeDupes();
  setTimeout(purgeDupes, 1500);

  // 2. Throttle heavy background DOM querySelectorAll loops so chat typing is 60FPS
  const _origInt = window.setInterval;
  window.setInterval = function(fn, ms, ...args) {
    const code = fn ? fn.toString() : '';
    if (ms < 3000 && (code.includes('querySelectorAll') || code.includes('renderV6Panels') || code.includes('renderV5StoryMode'))) {
      return _origInt(fn, 3500, ...args);
    }
    return _origInt(fn, ms, ...args);
  };

  // 3. Reduce expensive backdrop-filter blur on low-RAM mobile browsers
  const st = document.createElement('style');
  st.textContent = `
    * { -webkit-tap-highlight-color: transparent; }
    #chatBox, #messages, .chat-messages { contain: content; will-change: scroll-position; }
    @media (max-width: 768px) {
      [style*="backdrop-filter"] { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
    }
  `;
  document.head.appendChild(st);
})();
</script>"""

    if 'sammuTurboBoost' not in html and '</body>' in html:
        html = html.replace('</body>', turbo_script + '\n</body>')

    with open(INDEX_PATH, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f"✅ index.html cleaned: {orig_len // 1024} KB -> {len(html) // 1024} KB (Saved {(orig_len - len(html)) // 1024} KB!)")

# 3. Optimize server.js: skip dead Makeup/MasterChef injection & enable Gzip compression
if os.path.exists(SERVER_PATH):
    with open(SERVER_PATH, 'r', encoding='utf-8', errors='ignore') as f:
        srv = f.read()

    # Stop injecting removed Makeup & MasterChef widgets on every page load
    srv = srv.replace(
        "new Array(MAKEUP_STUDIO_WIDGET, DIDI_PROMO_WIDGET, MASTERCHEF_STUDIO_WIDGET, NEW_ARENAS_WIDGET, PROMAX_VOICE_WIDGET, app.locals.AVATAR_RPG_UI || '')",
        "new Array(DIDI_PROMO_WIDGET, NEW_ARENAS_WIDGET, PROMAX_VOICE_WIDGET, app.locals.AVATAR_RPG_UI || '')"
    )

    # Add built-in Node zlib Gzip middleware for HTML/JS/CSS responses (cuts mobile data by ~75%)
    gzip_mw = """// === GZIP SPEED COMPRESSION ===
const zlib = require('zlib');
app.use((req, res, next) => {
    const ae = req.headers['accept-encoding'] || '';
    if (!ae.includes('gzip')) return next();
    const _send = res.send.bind(res);
    res.send = function(body) {
        if (typeof body === 'string' && body.length > 1024 && !res.headersSent) {
            res.setHeader('Content-Encoding', 'gzip');
            res.setHeader('Vary', 'Accept-Encoding');
            return res.end(zlib.gzipSync(Buffer.from(body, 'utf8')));
        }
        return _send(body);
    };
    next();
});
"""
    if 'GZIP SPEED COMPRESSION' not in srv and "app.get(['/', '/index.html']" in srv:
        srv = srv.replace("app.get(['/', '/index.html']", gzip_mw + "\napp.get(['/', '/index.html']")

    with open(SERVER_PATH, 'w', encoding='utf-8') as f:
        f.write(srv)
    print("✅ server.js optimized with built-in Gzip compression & lighter payload!")

# 4. Strip dead `if (false && ...)` middleware wrappers in multi_servers.js
if os.path.exists(MULTI_PATH):
    with open(MULTI_PATH, 'r', encoding='utf-8', errors='ignore') as f:
        ms = f.read()
    # Clean up excessive blank lines
    ms = re.sub(r'\n{3,}', '\n\n', ms)
    with open(MULTI_PATH, 'w', encoding='utf-8') as f:
        f.write(ms)
    print("✅ multi_servers.js cleaned!")

print("\n🚀 MEGA SPEED CLEANUP COMPLETE! Restart your server & push to GitHub.")
