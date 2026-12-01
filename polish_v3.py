import re

# 1. Add manual launch triggers (!emoji1v1, !reverse1v1, !flag1v1, !square1v1, !odd1v1) in server.js
with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

manual_1v1_hook = r"""
// === MANUAL 1V1 LAUNCH COMMANDS FOR NEW GAMES ===
io.on('connection', (socket) => {
  socket.on('chatMessage', (payload) => {
    const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
    const srvId = socket.activeServerId;
    if (!srvId || typeof raw !== 'string') return;
    const low = raw.trim().toLowerCase();
    const mapIdx = { '!emoji1v1': 0, '!reverse1v1': 1, '!flag1v1': 2, '!square1v1': 3, '!odd1v1': 4 };
    if (!(low in mapIdx)) return;

    const candidates = typeof getActive1v1Candidates === 'function' ? getActive1v1Candidates(srvId) : [];
    if (candidates.length < 2) {
      return socket.emit('message', { username: "Sammu's Bot", text: '⚠️ Need at least **2 Ready players** in this server to start a 1v1!', _serverId: srvId });
    }
    const me = candidates.find(c => c.id === socket.id) || candidates.at(0);
    const opp = candidates.find(c => c.id !== me.id) || candidates.at(1);
    const q = NEW_1V1_CHALLENGES[mapIdx[low]].gen();

    if (activeChat1v1.has(srvId)) clearTimeout(activeChat1v1.get(srvId).timer);
    const timer = setTimeout(() => {
      if (activeChat1v1.has(srvId)) {
        activeChat1v1.delete(srvId);
        io.to(srvId).emit('message', { username: "Sammu's Bot", text: `⏰ **Time's up!** Answer was **${q.answer}**!`, _serverId: srvId });
      }
    }, 22000);

    activeChat1v1.set(srvId, { answer: q.answer.toLowerCase(), pA: me, pB: opp, timer });
    io.to(srvId).emit('message', {
      username: "Sammu's Bot",
      text: `⚔️ **1v1 DUEL STARTED:** 🔴 **${me.username}** vs 🔵 **${opp.username}**\n${q.prompt}`,
      _serverId: srvId
    });
  });
});
"""

if 'MANUAL 1V1 LAUNCH COMMANDS' not in srv:
    srv = srv.rstrip() + '\n\n' + manual_1v1_hook
    with open('server.js', 'w', encoding='utf-8') as f:
        f.write(srv)

# 2. Update index.html: compact HK-sized AFK pill, hide 29-35 permanently & add all 6 new 1v1 buttons!
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# Remove previous V2 patch block cleanly
html = re.sub(r'<!-- SAMMU V2 UI PATCH -->[\s\S]*?</script>', '', html)

# Also strip hardcoded 29-35 buttons from index.html if present
for num in ['29.', '30.', '31.', '32.', '33.', '35.']:
    html = re.sub(r'<button[^>]*>\s*' + re.escape(num) + r'[\s\S]*?</button>', '', html)

v3_ui_patch = """
<!-- SAMMU V2 UI PATCH -->
<style>
  #sammuAfkToggleBtn {
    position: fixed !important;
    bottom: 68px !important;
    left: 14px !important;
    width: auto !important;
    max-width: max-content !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    z-index: 99999999 !important;
    background: linear-gradient(135deg, #064e3b, #0f172a) !important;
    border: 2px solid #22c55e !important;
    color: #4ade80 !important;
    border-radius: 999px !important;
    padding: 9px 14px !important;
    font-size: 12px !important;
    font-weight: 900 !important;
    cursor: pointer !important;
    box-shadow: 0 0 18px rgba(34, 197, 94, 0.55) !important;
    margin: 0 !important;
  }
  #btnLaunchZombie, #btnLaunchRaid, #btnLaunchHeist, #btnLaunchBluff, #btnLaunchIsland, #btnLaunchCourt35,
  #cBtn30, #cBtn31, #cBtn32, #cBtn33 {
    display: none !important;
  }
</style>
<button id="sammuAfkToggleBtn" onclick="if(typeof socket!=='undefined')socket.emit('toggleAfkMode')">⚔️ Ready</button>
<script>
(function() {
  if (window._sammuV3UiApplied) return;
  window._sammuV3UiApplied = true;

  const NEW_1V1_BUTTONS = [
    { id: 'btnPyVault',    label: '🐍 🔐 Cyber Vault 1v1',   cmd: '!vault' },
    { id: 'btn1v1Emoji',   label: '⚡ Emoji Reflex 1v1',    cmd: '!emoji1v1' },
    { id: 'btn1v1Rev',     label: '🔄 Reverse Word 1v1',    cmd: '!reverse1v1' },
    { id: 'btn1v1Flag',    label: '🏳️ Country Flag 1v1',    cmd: '!flag1v1' },
    { id: 'btn1v1Sq',      label: '🧮 Speed Square 1v1',    cmd: '!square1v1' },
    { id: 'btn1v1Odd',     label: '👀 Odd Emoji Out 1v1',   cmd: '!odd1v1' }
  ];

  function syncMenuButtons() {
    // 1. Remove Zombie, Dragon Raid, Bank Heist, Bluff Master, Castaway Island, Courtroom Chaos
    document.querySelectorAll('button').forEach(function(btn) {
      const t = (btn.textContent || '');
      if (/Zombie Outbreak|Dragon Raid|Bank Heist|Bluff Master|Castaway Island|Courtroom Chaos/i.test(t)) {
        btn.remove();
      }
    });

    // 2. Inject Cyber Vault + 5 New 1v1 Game buttons right below Hoop Shootout / Bomb Royale
    const anchor = Array.from(document.querySelectorAll('button')).find(function(b) {
      return /Hoop Shootout|Bomb Royale|Mafia Party/i.test(b.textContent || '');
    });
    if (anchor && anchor.parentElement) {
      NEW_1V1_BUTTONS.forEach(function(g) {
        if (!document.getElementById(g.id)) {
          const nb = anchor.cloneNode(true);
          nb.id = g.id;
          nb.removeAttribute('onclick');
          nb.textContent = g.label;
          nb.onclick = function() {
            if (typeof socket !== 'undefined') socket.emit('chatMessage', g.cmd);
          };
          anchor.parentElement.appendChild(nb);
        }
      });
    }
  }

  setInterval(syncMenuButtons, 700);
  window.addEventListener('DOMContentLoaded', syncMenuButtons);

  const waitSock = setInterval(function() {
    if (typeof socket === 'undefined' || window._afkBoundV3) return;
    window._afkBoundV3 = true;
    clearInterval(waitSock);
    socket.on('afkStateSync', function(isAfk) {
      const btn = document.getElementById('sammuAfkToggleBtn');
      if (!btn) return;
      if (isAfk) {
        btn.textContent = '😴 AFK';
        btn.style.setProperty('background', 'linear-gradient(135deg, #78350f, #0f172a)', 'important');
        btn.style.setProperty('border-color', '#f59e0b', 'important');
        btn.style.setProperty('color', '#fde047', 'important');
        btn.style.setProperty('box-shadow', '0 0 18px rgba(245, 158, 11, 0.55)', 'important');
      } else {
        btn.textContent = '⚔️ Ready';
        btn.style.setProperty('background', 'linear-gradient(135deg, #064e3b, #0f172a)', 'important');
        btn.style.setProperty('border-color', '#22c55e', 'important');
        btn.style.setProperty('color', '#4ade80', 'important');
        btn.style.setProperty('box-shadow', '0 0 18px rgba(34, 197, 94, 0.55)', 'important');
      }
    });
  }, 400);
})();
</script>
"""

html = html.replace('</body>', v3_ui_patch + '\n</body>')
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print('✅ Fixed compact AFK pill, removed 29-35 buttons & added all 6 new 1v1 game buttons!')
