import re, time

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

html = re.sub(r'<!-- SAMMU V2 UI PATCH -->[\s\S]*?</script>', '', html)
html = re.sub(r'<!-- INTERACTIVE TAP-BUTTON ARCADE POPUP -->[\s\S]*?</script>', '', html)

v = str(int(time.time()))
html_block = f"""
<!-- SAMMU V2 UI PATCH -->
<style>
  #sammuAfkToggleBtn, #sammuArcadeLauncherBtn {{
    position: fixed !important; bottom: 68px !important; width: auto !important;
    max-width: max-content !important; display: inline-flex !important; align-items: center !important;
    justify-content: center !important; z-index: 99999998 !important; border-radius: 999px !important;
    padding: 8px 13px !important; font-size: 12px !important; font-weight: 900 !important; cursor: pointer !important; margin: 0 !important;
  }}
  #sammuAfkToggleBtn {{ left: 12px !important; background: #064e3b !important; border: 2px solid #22c55e !important; color: #4ade80 !important; }}
  #sammuArcadeLauncherBtn {{ left: 112px !important; background: #4c1d95 !important; border: 2px solid #c084fc !important; color: #e9d5ff !important; }}
  #btnLaunchZombie, #btnLaunchRaid, #btnLaunchHeist, #btnLaunchBluff, #btnLaunchIsland, #btnLaunchCourt35, #cBtn30, #cBtn31, #cBtn32, #cBtn33 {{ display: none !important; }}
</style>

<button id="sammuAfkToggleBtn" onclick="if(typeof socket!=='undefined')socket.emit('toggleAfkMode')">⚔️ Ready</button>
<button id="sammuArcadeLauncherBtn" onclick="document.getElementById('sammuArcadeMenuModal').style.display='flex'">🎮 Arcade</button>

<div id="sammuArcadeMenuModal" style="display:none;position:fixed;inset:0;background:rgba(5,8,18,0.92);z-index:99999999;align-items:center;justify-content:center;padding:12px;">
  <div style="background:#0f172a;border:2px solid #a855f7;border-radius:20px;padding:14px;width:100%;max-width:380px;max-height:85vh;overflow-y:auto;color:#fff;text-align:center;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <span style="font-weight:900;font-size:15px;color:#e879f9;">🎮 SAMMU ARCADE</span>
      <button onclick="document.getElementById('sammuArcadeMenuModal').style.display='none'" style="width:auto!important;background:#ef4444;border:none;color:#fff;border-radius:8px;padding:4px 10px;font-weight:bold;">✕</button>
    </div>
    <div id="sammuArcadeMenuGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:7px;"></div>
  </div>
</div>

<div id="pyArcadeModal" style="display:none;position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99999999;width:92%;max-width:370px;background:#0f172a;border:2px solid #38bdf8;border-radius:18px;padding:12px;color:#fff;text-align:center;">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
    <span id="pyArcTitle" style="font-weight:900;font-size:13px;color:#38bdf8;">🎮 ARCADE</span>
    <button onclick="document.getElementById('pyArcadeModal').style.display='none'" style="width:auto!important;background:#ef4444;border:none;color:#fff;border-radius:8px;padding:3px 9px;font-size:11px;font-weight:bold;">✕ Hide</button>
  </div>
  <div id="pyArcBody"></div>
</div>
<script src="/sammu_arcade_ui.js?v={v}"></script>
"""

html = html.replace('</body>', html_block + '\n</body>')
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print('✅ Piece 2B Done!')
