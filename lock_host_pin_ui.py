import re, time

# 1. Add default CSS lock in index.html so the Host Panel never even flashes on load
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

pin_css = """<style id="strictPinHostLockCss">
  body:not(.pin-host-unlocked) #hostPanel,
  body:not(.pin-host-unlocked) #hostAdminPanel,
  body:not(.pin-host-unlocked) #hostControls,
  body:not(.pin-host-unlocked) .host-panel,
  body:not(.pin-host-unlocked) [id*="hostPanel"],
  body:not(.pin-host-unlocked) [id*="HostPanel"] {
    display: none !important;
  }
</style>"""

if 'strictPinHostLockCss' not in html and '</head>' in html:
    html = html.replace('</head>', pin_css + '\n</head>')

v = str(int(time.time()))
html = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', html)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

# 2. Update public/sammu_arcade_ui.js to enforce PIN-only unlock & hide any element titled "HOST ADMIN PANEL"
with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

pin_ui_addon = """
// === STRICT PIN-ONLY HOST ADMIN PANEL VISIBILITY ===
(function() {
  if (window._strictPinHostLoaded) return;
  window._strictPinHostLoaded = true;

  function applyPinHostLock() {
    const unlocked = Boolean(window._pinHostUnlocked);
    if (unlocked) document.body.classList.add('pin-host-unlocked');
    else document.body.classList.remove('pin-host-unlocked');

    // Find any card/box containing "HOST ADMIN PANEL" and lock it unless PIN was typed
    document.querySelectorAll('div, section, details').forEach(function(box) {
      const h = box.firstElementChild;
      if (h && /HOST ADMIN PANEL/i.test(h.textContent || '') && box.id !== 'pyArcadeModal') {
        if (unlocked) box.style.removeProperty('display');
        else box.style.setProperty('display', 'none', 'important');
      }
    });
  }

  setInterval(applyPinHostLock, 400);
  window.addEventListener('DOMContentLoaded', applyPinHostLock);

  const waitPinSock = setInterval(function() {
    if (typeof socket === 'undefined' || window._pinSockBound) return;
    window._pinSockBound = true;
    clearInterval(waitPinSock);

    // Override any automatic initRole { isHost: true } unless PIN was typed
    socket.on('initRole', function(d) {
      if (!window._pinHostUnlocked) {
        applyPinHostLock();
      }
    });

    socket.on('pinHostUnlocked', function(ok) {
      window._pinHostUnlocked = Boolean(ok);
      applyPinHostLock();
    });
  }, 300);
})();
"""

if '_strictPinHostLoaded' not in js:
    js = js.rstrip() + '\n\n' + pin_ui_addon
    with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
        f.write(js)

print(f"✅ Piece 2 Done: Host Admin Panel hidden for everyone until #universalbrother is typed (v={v})!")
