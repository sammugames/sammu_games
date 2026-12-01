import os, glob, re

# 1. Remove old co-op game buttons from index.html and public/*.js
target_files = ['index.html'] + glob.glob('public/*.js')
for fpath in target_files:
    if not os.path.exists(fpath):
        continue
    with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
        txt = f.read()
    orig = txt

    # Remove <button>...</button> tags for the 6 removed co-op games in HTML
    for label in ['Dragon Raid', 'Bank Heist', 'Bluff Master', 'Castaway Island', 'Zombie Outbreak', 'Courtroom Chaos']:
        txt = re.sub(r'<button[^>]*>[^<]*' + re.escape(label) + r'[^<]*</button>', '', txt, flags=re.IGNORECASE)

    if txt != orig:
        with open(fpath, 'w', encoding='utf-8') as f:
            f.write(txt)
        print(f'🧹 Cleaned old co-op buttons from {fpath}')

# 2. Inject Vault button + AFK toggle + DOM cleaner directly into index.html
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

ui_patch = """
<!-- SAMMU V2 UI PATCH -->
<button id="sammuAfkToggleBtn" onclick="if(typeof socket!=='undefined')socket.emit('toggleAfkMode')"
  style="position:fixed;bottom:16px;left:14px;z-index:999996;background:#0f172a;border:2px solid #22c55e;color:#4ade80;border-radius:999px;padding:8px 13px;font-size:11px;font-weight:900;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,0.6);">
  ⚔️ 1v1 Ready
</button>
<script>
(function() {
  if (window._sammuV2UiApplied) return;
  window._sammuV2UiApplied = true;

  // Hide any dynamically injected co-op buttons & add Python Vault button
  setInterval(function() {
    document.querySelectorAll('button').forEach(function(btn) {
      const t = (btn.textContent || '');
      if (/Dragon Raid|Bank Heist|Bluff Master|Castaway Island|Zombie Outbreak|Courtroom Chaos/i.test(t)) {
        btn.remove();
      }
    });

    const anchor = Array.from(document.querySelectorAll('button')).find(function(b) {
      return /Hoop Shootout|Bomb Royale|Word Imposter/i.test(b.textContent || '');
    });
    if (anchor && anchor.parentElement && !document.getElementById('btnPythonVault')) {
      const vb = anchor.cloneNode(true);
      vb.id = 'btnPythonVault';
      vb.removeAttribute('onclick');
      vb.textContent = '🐍 🔐 Cyber Vault 1v1';
      vb.onclick = function() {
        if (typeof socket !== 'undefined') socket.emit('chatMessage', '!vault');
      };
      anchor.parentElement.appendChild(vb);
    }
  }, 1000);

  const waitSock = setInterval(function() {
    if (typeof socket === 'undefined' || window._afkBoundV2) return;
    window._afkBoundV2 = true;
    clearInterval(waitSock);
    socket.on('afkStateSync', function(isAfk) {
      const btn = document.getElementById('sammuAfkToggleBtn');
      if (!btn) return;
      btn.textContent = isAfk ? '😴 AFK (Chat Only)' : '⚔️ 1v1 Ready';
      btn.style.borderColor = isAfk ? '#f59e0b' : '#22c55e';
      btn.style.color = isAfk ? '#fde047' : '#4ade80';
    });
  }, 400);
})();
</script>
"""

if '<!-- SAMMU V2 UI PATCH -->' not in html and '</body>' in html:
    html = html.replace('</body>', ui_patch + '\n</body>')
    with open('index.html', 'w', encoding='utf-8') as f:
        f.write(html)
    print('✅ Added AFK Toggle + Python Vault Button to index.html!')
