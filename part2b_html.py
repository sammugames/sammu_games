import re, time

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

html = re.sub(r'<!-- SAMMU V2 UI PATCH -->[\s\S]*?<script src="/sammu_arcade_ui\.js[^"]*"></script>', '', html)
html = re.sub(r'<style>\s*#sammuAfkToggleBtn[\s\S]*?<script src="/sammu_arcade_ui\.js[^"]*"></script>', '', html)

v = str(int(time.time()))
html_block = f"""
<style>
  #sammuAfkToggleBtn, #sammuVoteKickPillBtn {{
    position: fixed !important; bottom: 68px !important; width: auto !important;
    max-width: max-content !important; display: none; align-items: center !important;
    justify-content: center !important; z-index: 99999998 !important; border-radius: 999px !important;
    padding: 8px 13px !important; font-size: 12px !important; font-weight: 900 !important; cursor: pointer !important; margin: 0 !important;
  }}
  #sammuAfkToggleBtn {{ left: 12px !important; background: #064e3b !important; border: 2px solid #22c55e !important; color: #4ade80 !important; }}
  #sammuVoteKickPillBtn {{ left: 108px !important; background: #7f1d1d !important; border: 2px solid #f87171 !important; color: #fecaca !important; }}
  #btnLaunchZombie, #btnLaunchRaid, #btnLaunchHeist, #btnLaunchBluff, #btnLaunchIsland, #btnLaunchCourt35, #cBtn30, #cBtn31, #cBtn32, #cBtn33 {{ display: none !important; }}
</style>

<button id="sammuAfkToggleBtn" onclick="if(typeof socket!=='undefined')socket.emit('toggleAfkMode')">⚔️ Ready</button>
<button id="sammuVoteKickPillBtn" onclick="if(typeof socket!=='undefined')socket.emit('getRoomPlayersForKick')">🦵 Kick</button>

<div id="pyArcadeModal" style="display:none;position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99999999;width:92%;max-width:370px;background:#0f172a;border:2px solid #38bdf8;border-radius:18px;padding:12px;color:#fff;text-align:center;">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
    <span id="pyArcTitle" style="font-weight:900;font-size:13px;color:#38bdf8;">🎮 ARENA</span>
    <button onclick="document.getElementById('pyArcadeModal').style.display='none'" style="width:auto!important;background:#ef4444;border:none;color:#fff;border-radius:8px;padding:3px 9px;font-size:11px;font-weight:bold;">✕ Hide</button>
  </div>
  <div id="pyArcBody"></div>
</div>
<script src="/sammu_arcade_ui.js?v={v}"></script>
"""

html = html.replace('</body>', html_block + '\n</body>')
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print("✅ Part 2B Done!")
