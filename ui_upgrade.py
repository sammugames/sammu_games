import os, re, shutil, subprocess

BASE = os.path.expanduser("~/sammu_games")
os.chdir(BASE)

shutil.copy2("multi_servers.js", "multi_servers.js.pre_ui_bak")

with open("multi_servers.js", "r", encoding="utf-8") as f:
    ms = f.read()

NEW_UI_TOP = r'''<style>
  #sfArenaModal { display:none; position:fixed; inset:0; background:#080c16; z-index:9999995; flex-direction:column; color:#f8fafc; font-family:inherit; overflow-y:auto; overflow-x:hidden; -webkit-overflow-scrolling:touch; }
  .sf-top { background:#0b101d; border-bottom:1px solid #26324d; padding:6px 8px; display:flex; align-items:center; justify-content:space-between; gap:5px; flex-shrink:0; }
  .sf-bar { background:#131b2e; border-bottom:1px solid #26324d; padding:6px 8px; display:flex; align-items:center; gap:6px; overflow-x:auto; flex-shrink:0; -webkit-overflow-scrolling:touch; touch-action:pan-x; }
  .sf-bar::-webkit-scrollbar { height:3px; }
  .sf-bar::-webkit-scrollbar-thumb { background:#334155; border-radius:4px; }
  .sf-btn, .sf-sel { background:#1e293b; color:#fff; border:1px solid #334155; border-radius:8px; padding:6px 9px; font-size:11px; font-weight:700; cursor:pointer; white-space:nowrap; flex-shrink:0; touch-action:manipulation; }
  .sf-btn:active { transform:scale(0.95); }
  .sf-btn.active { background:#ff1e56; border-color:#ff1e56; box-shadow:0 0 8px rgba(255,30,86,0.5); }
  .sf-swatch { width:24px; height:24px; border-radius:50%; border:2px solid rgba(255,255,255,0.8); cursor:pointer; flex-shrink:0; touch-action:manipulation; }
  .sf-swatch.selected { transform:scale(1.2); border-color:#00f5d4; box-shadow:0 0 8px #00f5d4; }
  .sf-stage { flex:1 1 auto; min-height:215px; display:flex; align-items:center; justify-content:center; padding:8px; background:radial-gradient(circle,#182238 0%,#060911 100%); position:relative; overflow:hidden; touch-action:none; }
  #sfCanvasBox { position:relative; width:100%; max-width:660px; aspect-ratio:16/9; max-height:100%; background:#ffffff; border:2px solid #00f5d4; border-radius:10px; overflow:hidden; touch-action:none; cursor:crosshair; box-shadow:0 8px 28px rgba(0,0,0,0.7); }
  #sfCanvasBox canvas { position:absolute; inset:0; width:100%; height:100%; display:block; pointer-events:none; touch-action:none; }
  .sf-toast { position:absolute; top:10px; left:50%; transform:translateX(-50%); background:rgba(11,16,29,0.95); border:1px solid #00f5d4; color:#00f5d4; padding:5px 12px; border-radius:20px; font-size:11px; font-weight:800; z-index:30; display:none; white-space:nowrap; }
  .sf-dock { background:#0b101d; border-top:1px solid #26324d; padding:6px 8px; display:flex; flex-direction:column; gap:6px; flex-shrink:0; }
  .sf-strip { display:flex; align-items:center; gap:6px; overflow-x:auto; padding-bottom:2px; -webkit-overflow-scrolling:touch; touch-action:pan-x; }
  .sf-thumb { width:62px; height:38px; background:#fff; border:2px solid #334155; border-radius:6px; flex-shrink:0; position:relative; cursor:pointer; overflow:hidden; }
  .sf-thumb.active { border-color:#00f5d4; box-shadow:0 0 8px #00f5d4; }
  .sf-thumb img { width:100%; height:100%; object-fit:contain; display:block; }
  .sf-num { position:absolute; bottom:1px; right:3px; background:rgba(11,16,29,0.85); color:#fff; font-size:9px; font-weight:800; padding:1px 3px; border-radius:3px; }
</style>

<div id="sfArenaModal">
  <!-- ROW 1: COMPACT PRIMARY HEADER -->
  <div class="sf-top">
    <span style="font-weight:900;font-size:13px;color:#00f5d4;white-space:nowrap;">🎬 SammuFlip <span style="background:#facc15;color:#090d16;padding:1px 5px;border-radius:4px;font-size:9px;">PRO</span></span>
    <div style="display:flex;gap:4px;align-items:center;overflow-x:auto;-webkit-overflow-scrolling:touch;">
      <button class="sf-btn" id="sfPlayBtn" style="background:#10b981;color:#052e16;border-color:#10b981;font-weight:900;">▶ Play</button>
      <button class="sf-btn" id="sfPostChatBtn" style="background:linear-gradient(90deg,#ec4899,#8b5cf6);border:none;font-weight:900;">📤 Post</button>
      <button class="sf-btn" id="sfShowcaseBtn" style="background:#f59e0b;color:#090d16;border-color:#facc15;font-weight:900;">🏆 Showcase</button>
      <button class="sf-btn" id="sfTutBtn" style="background:#0284c7;border-color:#38bdf8;">❓</button>
      <button class="sf-btn" onclick="document.getElementById('sfArenaModal').style.display='none'" style="background:#ef4444;border-color:#ef4444;">✕</button>
    </div>
  </div>

  <!-- ROW 2: SCROLLABLE STUDIO ACTIONS (UNDO, ONION, CHARACTERS, EXPORT) -->
  <div class="sf-bar">
    <button class="sf-btn" id="sfUndoBtn">↩ Undo</button>
    <button class="sf-btn" id="sfRedoBtn">↪ Redo</button>
    <button class="sf-btn active" id="sfOnionBtn">🧅 Onion</button>
    <button class="sf-btn" id="sfGridBtn">📐 Grid</button>
    <button class="sf-btn" id="sfSaveCharBtn" style="background:#7c3aed;border-color:#a855f7;">➕ Save Char</button>
    <button class="sf-btn" id="sfOpenCharsBtn" style="background:#7c3aed;border-color:#a855f7;">🧍 Chars</button>
    <select class="sf-sel" id="sfBgPreset">
      <option value="#ffffff">⬜ White Paper</option>
      <option value="#0b101d">🌌 Dark Studio</option>
      <option value="#fef3c7">📜 Sketchbook</option>
      <option value="#e0f2fe">🩵 Sky Canvas</option>
    </select>
    <button class="sf-btn" id="sfPngBtn">💾 PNG</button>
    <button class="sf-btn" id="sfVideoBtn" style="background:#dc2626;border-color:#ef4444;">🎥 Video</button>
  </div>
'''
NEW_UI_TOOLS = r'''
  <!-- ROW 3: SCROLLABLE BRUSHES & SLIDERS -->
  <div class="sf-bar">
    <button class="sf-btn sf-tool active" id="sfPenDefaultBtn" data-tool="pen">🖊 Pen</button>
    <button class="sf-btn sf-tool" data-tool="neon">✨ Neon</button>
    <button class="sf-btn sf-tool" data-tool="marker">🖍 Marker</button>
    <button class="sf-btn sf-tool" data-tool="spray">💨 Spray</button>
    <button class="sf-btn sf-tool" data-tool="line">📏 Line</button>
    <button class="sf-btn sf-tool" data-tool="circle">⭕ Circle</button>
    <button class="sf-btn sf-tool" data-tool="rect">⬜ Box</button>
    <button class="sf-btn sf-tool" data-tool="fill">🪣 Fill</button>
    <button class="sf-btn sf-tool" data-tool="eraser">🧽 Eraser</button>
    <button class="sf-btn" id="sfClearBtn">🗑 Clear</button>
    <span style="font-size:11px;color:#94a3b8;white-space:nowrap;">Size: <b id="sfSizeVal" style="color:#fff;">6</b></span>
    <input type="range" id="sfSizeSlider" min="1" max="42" value="6" style="width:65px;accent-color:#00f5d4;flex-shrink:0;">
    <span style="font-size:11px;color:#94a3b8;white-space:nowrap;">Opacity: <b id="sfAlphaVal" style="color:#fff;">100%</b></span>
    <input type="range" id="sfAlphaSlider" min="10" max="100" value="100" style="width:65px;accent-color:#00f5d4;flex-shrink:0;">
  </div>

  <!-- ROW 4: SCROLLABLE 20-COLOR PALETTE -->
  <div class="sf-bar">
    <input type="color" id="sfColorPicker" value="#0f172a" style="width:26px;height:24px;border:none;background:none;flex-shrink:0;">
    <div class="sf-swatch selected" style="background:#0f172a;" data-color="#0f172a"></div>
    <div class="sf-swatch" style="background:#ffffff;" data-color="#ffffff"></div>
    <div class="sf-swatch" style="background:#64748b;" data-color="#64748b"></div>
    <div class="sf-swatch" style="background:#ef4444;" data-color="#ef4444"></div>
    <div class="sf-swatch" style="background:#ff1e56;" data-color="#ff1e56"></div>
    <div class="sf-swatch" style="background:#f97316;" data-color="#f97316"></div>
    <div class="sf-swatch" style="background:#facc15;" data-color="#facc15"></div>
    <div class="sf-swatch" style="background:#84cc16;" data-color="#84cc16"></div>
    <div class="sf-swatch" style="background:#10b981;" data-color="#10b981"></div>
    <div class="sf-swatch" style="background:#00f5d4;" data-color="#00f5d4"></div>
    <div class="sf-swatch" style="background:#06b6d4;" data-color="#06b6d4"></div>
    <div class="sf-swatch" style="background:#3b82f6;" data-color="#3b82f6"></div>
    <div class="sf-swatch" style="background:#6366f1;" data-color="#6366f1"></div>
    <div class="sf-swatch" style="background:#a855f7;" data-color="#a855f7"></div>
    <div class="sf-swatch" style="background:#ec4899;" data-color="#ec4899"></div>
    <div class="sf-swatch" style="background:#f43f5e;" data-color="#f43f5e"></div>
    <div class="sf-swatch" style="background:#92400e;" data-color="#92400e"></div>
    <div class="sf-swatch" style="background:#d97706;" data-color="#d97706"></div>
    <div class="sf-swatch" style="background:#fde68a;" data-color="#fde68a"></div>
    <div class="sf-swatch" style="background:#fbcfe8;" data-color="#fbcfe8"></div>
  </div>'''

pattern = re.compile(r'<style>\s*#sfArenaModal[\s\S]*?<div class="sf-stage">')
if pattern.search(ms):
    ms_new = pattern.sub(NEW_UI_TOP + "\n" + NEW_UI_TOOLS + '\n\n  <div class="sf-stage">', ms, count=1)
    with open("multi_servers.js", "w", encoding="utf-8") as f:
        f.write(ms_new)
    res = subprocess.run(["node", "--check", "multi_servers.js"], capture_output=True, text=True)
    if res.returncode == 0:
        print("✅ UI Upgraded & SYNTAX OK! Your watch_bot.py will auto-reload the server!")
    else:
        print("❌ Syntax error, restoring backup:", res.stderr)
        shutil.copy2("multi_servers.js.pre_ui_bak", "multi_servers.js")
else:
    print("⚠️ Could not find #sfArenaModal block in multi_servers.js")
