import os, re, shutil

BASE = os.path.expanduser("~/sammu_games")
os.chdir(BASE)

for fname in ("index.html", "server.js", "multi_servers.js"):
    if os.path.exists(fname):
        shutil.copy2(fname, fname + ".pre_anim_bak")
        print("Backed up:", fname)

if os.path.exists("index.html"):
    with open("index.html", "r", encoding="utf-8") as f:
        html = f.read()

    html = re.sub(
        r'<button[^>]*?(?:Makeup|Cook|MasterChef|Skincare|Doll|openChef|openMakeup)[^>]*?>.*?</button>',
        '', html, flags=re.IGNORECASE | re.DOTALL
    )
    hide_css = "\n<style>#makeupModal,#chefModal,#cookModal,#skincareModal,#dollModal{display:none!important;}</style>\n"
    if "</head>" in html and "#makeupModal" not in html:
        html = html.replace("</head>", hide_css + "</head>", 1)

    with open("index.html", "w", encoding="utf-8") as f:
        f.write(html)
    print("Cleaned Makeup & Cook UI from index.html")

if os.path.exists("server.js"):
    with open("server.js", "r", encoding="utf-8") as f:
        srv = f.read()

    for ev in ("openMakeup", "openChef", "openCook", "uploadMakeup", "uploadDish", "skincareStepComplete", "openSkincareClinic"):
        srv = re.sub(
            rf"socket\.on\(\s*['\"]{ev}['\"][\s\S]*?\n\s*\}}\);\s*",
            "", srv
        )
    with open("server.js", "w", encoding="utf-8") as f:
        f.write(srv)
    print("Cleaned Makeup & Cook backend logic from server.js")
ANIMATOR_BACKEND = r'''
// ============================================================================
// 🎬 SAMMUFLIP PRO MAX — IN-ARENA ANIMATOR, POST TO CHAT & ANIME SHOWCASE
// ============================================================================
const SHOWCASE_DB_FILE = path.join(__dirname, 'anime_showcase.json');
let serverShowcaseDB = new Map();

if (fs.existsSync(SHOWCASE_DB_FILE)) {
    try {
        const rawObj = JSON.parse(fs.readFileSync(SHOWCASE_DB_FILE, 'utf8')) || {};
        Object.entries(rawObj).forEach(([k, v]) => serverShowcaseDB.set(k, v));
    } catch (e) {}
}

function saveServerShowcaseDB() {
    try {
        fs.writeFileSync(SHOWCASE_DB_FILE, JSON.stringify(Object.fromEntries(serverShowcaseDB), null, 2));
    } catch (e) {}
}

function getServerShowcase(srvId) {
    if (!serverShowcaseDB.has(srvId)) {
        serverShowcaseDB.set(srvId, { items: new Array(), featuredId: null });
    }
    return serverShowcaseDB.get(srvId);
}

io.on('connection', (socket) => {
    socket.on('postStudioAnimation', (data) => {
        const srvId = socket.activeServerId;
        if (!srvId || !data || !Array.isArray(data.frames) || data.frames.length === 0) return;
        const senderName = socket.username || 'Animator';
        const senderAvatar = socket.avatar || '🎬';
        const safeFrames = data.frames.slice(0, 24);
        const safeFps = Math.max(2, Math.min(24, Number(data.fps) || 10));
        const animId = 'anim_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

        io.to(srvId).emit('message', {
            senderId: socket.id,
            username: senderName,
            avatar: senderAvatar,
            text: `🎬✨ **${senderName}** posted a **${safeFrames.length}-frame animation**!`,
            imageUrl: safeFrames.at(0),
            _serverId: srvId
        });

        io.to(srvId).emit('liveChatAnimation', {
            animId,
            creator: senderName,
            frames: safeFrames,
            fps: safeFps,
            _serverId: srvId
        });
    });

    socket.on('getAnimeShowcase', () => {
        const srvId = socket.activeServerId;
        if (!srvId) return;
        socket.emit('animeShowcaseSync', { ...getServerShowcase(srvId), _serverId: srvId });
    });

    socket.on('publishAnimeShowcase', (entry) => {
        const srvId = socket.activeServerId;
        if (!srvId || !entry || !entry.title || !entry.creator) return;
        const sc = getServerShowcase(srvId);
        const newItem = {
            id: Date.now(),
            creator: String(entry.creator).slice(0, 24),
            title: String(entry.title).slice(0, 32),
            media: entry.media || '',
            animFrames: Array.isArray(entry.animFrames) ? entry.animFrames.slice(0, 24) : null,
            fps: Math.max(2, Math.min(24, Number(entry.fps) || 10)),
            isVideo: Boolean(entry.isVideo)
        };
        sc.items.unshift(newItem);
        if (sc.items.length > 25) sc.items.pop();
        if (!sc.featuredId) sc.featuredId = newItem.id;
        saveServerShowcaseDB();
        io.to(srvId).emit('animeShowcaseSync', { ...sc, _serverId: srvId });
        io.to(srvId).emit('message', {
            username: "Sammu's Bot",
            text: `🏆🎬 **NEW ANIME UPLOAD!** **${newItem.creator}** published **"${newItem.title}"** to the **Anime Showcase**!`,
            _serverId: srvId
        });
    });

    socket.on('hostFeatureAnime', ({ pin, itemId }) => {
        const srvId = socket.activeServerId;
        if (!srvId || pin !== 'motupatlukijodi') return;
        const sc = getServerShowcase(srvId);
        sc.featuredId = itemId;
        saveServerShowcaseDB();
        io.to(srvId).emit('animeShowcaseSync', { ...sc, _serverId: srvId });
        const picked = sc.items.find(x => x.id === itemId);
        if (picked) {
            io.to(srvId).emit('message', {
                username: "Sammu's Bot",
                text: `👑🌟 **HOST'S #1 FEATURED ANIME!** **"${picked.title}"** by **${picked.creator}** is now pinned at the top!`,
                _serverId: srvId
            });
        }
    });

    socket.on('hostDeleteAnime', ({ pin, itemId }) => {
        const srvId = socket.activeServerId;
        if (!srvId || pin !== 'motupatlukijodi') return;
        const sc = getServerShowcase(srvId);
        sc.items = sc.items.filter(x => x.id !== itemId);
        if (sc.featuredId === itemId) sc.featuredId = sc.items.length ? sc.items.at(0).id : null;
        saveServerShowcaseDB();
        io.to(srvId).emit('animeShowcaseSync', { ...sc, _serverId: srvId });
    });
});
'''
ANIMATOR_UI_HTML = r'''
const SAMMU_ANIMATOR_ARENA_UI = `
<style>
  #sfArenaModal { display:none; position:fixed; inset:0; background:#080c16; z-index:9999995; flex-direction:column; color:#f8fafc; font-family:inherit; overflow:hidden; }
  .sf-top { background:#0b101d; border-bottom:1px solid #26324d; padding:6px 8px; display:flex; align-items:center; justify-content:space-between; gap:4px; flex-wrap:wrap; flex-shrink:0; }
  .sf-bar { background:#131b2e; border-bottom:1px solid #26324d; padding:5px 8px; display:flex; align-items:center; gap:6px; overflow-x:auto; flex-shrink:0; scrollbar-width:none; }
  .sf-bar::-webkit-scrollbar { display:none; }
  .sf-btn, .sf-sel { background:#1e293b; color:#fff; border:1px solid #334155; border-radius:7px; padding:5px 8px; font-size:11px; font-weight:700; cursor:pointer; white-space:nowrap; }
  .sf-btn.active { background:#ff1e56; border-color:#ff1e56; }
  .sf-swatch { width:20px; height:20px; border-radius:50%; border:2px solid rgba(255,255,255,0.8); cursor:pointer; flex-shrink:0; }
  .sf-swatch.selected { transform:scale(1.22); border-color:#00f5d4; box-shadow:0 0 8px #00f5d4; }
  .sf-stage { flex:1 1 auto; min-height:160px; display:flex; align-items:center; justify-content:center; padding:8px; background:radial-gradient(circle,#182238 0%,#060911 100%); position:relative; overflow:hidden; touch-action:none; }
  #sfCanvasBox { position:relative; width:100%; max-width:660px; aspect-ratio:16/9; max-height:100%; background:#ffffff; border:2px solid #00f5d4; border-radius:10px; overflow:hidden; touch-action:none; cursor:crosshair; }
  #sfCanvasBox canvas { position:absolute; inset:0; width:100%; height:100%; display:block; pointer-events:none; touch-action:none; }
  .sf-toast { position:absolute; top:10px; left:50%; transform:translateX(-50%); background:rgba(11,16,29,0.95); border:1px solid #00f5d4; color:#00f5d4; padding:5px 12px; border-radius:20px; font-size:11px; font-weight:800; z-index:30; display:none; white-space:nowrap; }
  .sf-dock { background:#0b101d; border-top:1px solid #26324d; padding:6px 8px; display:flex; flex-direction:column; gap:5px; flex-shrink:0; }
  .sf-strip { display:flex; align-items:center; gap:6px; overflow-x:auto; padding-bottom:2px; }
  .sf-thumb { width:58px; height:36px; background:#fff; border:2px solid #334155; border-radius:6px; flex-shrink:0; position:relative; cursor:pointer; overflow:hidden; }
  .sf-thumb.active { border-color:#00f5d4; box-shadow:0 0 8px #00f5d4; }
  .sf-thumb img { width:100%; height:100%; object-fit:contain; display:block; }
  .sf-num { position:absolute; bottom:1px; right:3px; background:rgba(11,16,29,0.85); color:#fff; font-size:9px; font-weight:800; padding:1px 3px; border-radius:3px; }
</style>

<div id="sfArenaModal">
  <div class="sf-top">
    <span style="font-weight:900;font-size:13px;color:#00f5d4;">🎬 SammuFlip <span style="background:#facc15;color:#090d16;padding:1px 5px;border-radius:4px;font-size:10px;">PRO MAX</span></span>
    <div style="display:flex;gap:4px;flex-wrap:wrap;">
      <button class="sf-btn" id="sfTutBtn" style="background:#0284c7;border-color:#38bdf8;">❓ Tutorial</button>
      <button class="sf-btn" id="sfUndoBtn">↩ Undo</button>
      <button class="sf-btn" id="sfRedoBtn">↪ Redo</button>
      <button class="sf-btn active" id="sfOnionBtn">🧅 Onion</button>
      <button class="sf-btn" id="sfGridBtn">📐 Grid</button>
      <button class="sf-btn" id="sfSaveCharBtn" style="background:#7c3aed;border-color:#a855f7;">➕ Save Char</button>
      <button class="sf-btn" id="sfOpenCharsBtn" style="background:#7c3aed;border-color:#a855f7;">🧍 Chars</button>
      <button class="sf-btn" id="sfShowcaseBtn" style="background:#f59e0b;color:#090d16;border-color:#facc15;font-weight:900;">🏆 Anime Showcase</button>
      <select class="sf-sel" id="sfBgPreset">
        <option value="#ffffff">⬜ White</option>
        <option value="#0b101d">🌌 Dark</option>
        <option value="#fef3c7">📜 Sketch</option>
        <option value="#e0f2fe">🩵 Sky</option>
      </select>
      <button class="sf-btn" id="sfPngBtn">💾 PNG</button>
      <button class="sf-btn" id="sfVideoBtn" style="background:#dc2626;border-color:#ef4444;">🎥 Video</button>
      <button class="sf-btn" id="sfPlayBtn" style="background:#10b981;color:#052e16;border-color:#10b981;font-weight:900;">▶ Play</button>
      <button class="sf-btn" id="sfPostChatBtn" style="background:linear-gradient(90deg,#ec4899,#8b5cf6);border:none;font-weight:900;">📤 Post to Chat</button>
      <button class="sf-btn" onclick="document.getElementById('sfArenaModal').style.display='none'" style="background:#ef4444;border-color:#ef4444;">✕</button>
    </div>
  </div>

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
    <span style="font-size:11px;color:#94a3b8;">Size: <b id="sfSizeVal" style="color:#fff;">6</b></span>
    <input type="range" id="sfSizeSlider" min="1" max="42" value="6" style="width:55px;accent-color:#00f5d4;">
    <span style="font-size:11px;color:#94a3b8;">Opacity: <b id="sfAlphaVal" style="color:#fff;">100%</b></span>
    <input type="range" id="sfAlphaSlider" min="10" max="100" value="100" style="width:55px;accent-color:#00f5d4;">
  </div>

  <div class="sf-bar">
    <input type="color" id="sfColorPicker" value="#0f172a" style="width:24px;height:22px;border:none;background:none;">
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
  </div>
'''
ANIMATOR_MODALS_HTML = r'''
  <div class="sf-stage">
    <div class="sf-toast" id="sfToast">Ready!</div>

    <div id="sfCharDrawer" style="display:none;position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:rgba(11,16,29,0.96);border:1px solid #a855f7;border-radius:12px;padding:8px;z-index:20;width:92%;max-width:480px;">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;margin-bottom:6px;">
        <span><b>🧍 Custom Characters</b> (Tap one, then tap canvas!)</span>
        <div style="display:flex;align-items:center;gap:5px;">
          <span>Scale:</span>
          <input type="range" id="sfCharScale" min="20" max="150" value="65" style="width:50px;">
          <button class="sf-btn" onclick="document.getElementById('sfCharDrawer').style.display='none'">✕</button>
        </div>
      </div>
      <div id="sfCharList" style="display:flex;gap:8px;overflow-x:auto;"></div>
    </div>

    <div id="sfCanvasBox">
      <canvas id="sfMainCanvas" width="480" height="270" style="z-index:1;"></canvas>
      <canvas id="sfPrevCanvas" width="480" height="270" style="z-index:2;"></canvas>
      <canvas id="sfOnionCanvas" width="480" height="270" style="z-index:3;opacity:0.28;"></canvas>
      <canvas id="sfGridCanvas" width="480" height="270" style="z-index:4;"></canvas>
    </div>
  </div>

  <div class="sf-dock">
    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#94a3b8;flex-wrap:wrap;gap:6px;">
      <div style="display:flex;gap:4px;">
        <button class="sf-btn" id="sfAddFrameBtn">+ Blank</button>
        <button class="sf-btn" id="sfDupFrameBtn">📋 Duplicate</button>
        <button class="sf-btn" id="sfDelFrameBtn">❌ Delete</button>
        <button class="sf-btn" id="sfNewProjBtn">🆕 New</button>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <span>FPS: <b id="sfFpsVal" style="color:#fff;">10</b></span>
        <input type="range" id="sfFpsSlider" min="2" max="20" value="10" style="width:55px;accent-color:#00f5d4;">
        <span id="sfFrameCount" style="color:#00f5d4;font-weight:900;">1 / 1</span>
      </div>
    </div>
    <div class="sf-strip" id="sfFramesStrip"></div>
  </div>
</div>

<div id="sfTutorialModal" style="display:none;position:fixed;inset:0;background:rgba(5,8,15,0.94);z-index:9999999;overflow-y:auto;padding:16px;color:#fff;font-family:inherit;">
  <div style="max-width:560px;margin:20px auto;background:#111827;border:1.5px solid #38bdf8;border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:12px;">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <h3 style="font-size:16px;color:#38bdf8;margin:0;">🎬 How to Animate in SammuFlip PRO MAX</h3>
      <button class="sf-btn" onclick="document.getElementById('sfTutorialModal').style.display='none'" style="background:#ef4444;border-color:#ef4444;">✕ Got It!</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;font-size:12px;line-height:1.5;color:#e2e8f0;">
      <div style="background:#1e293b;padding:9px 11px;border-radius:10px;border-left:4px solid #00f5d4;"><b>1. Draw Frame 1 🖊</b><br>Use <b>Pen</b>, <b>✨ Neon</b>, <b>🖍 Marker</b>, <b>💨 Spray</b>, <b>⭕ Circle</b>, or <b>🪣 Fill</b> to draw your starting pose.</div>
      <div style="background:#1e293b;padding:9px 11px;border-radius:10px;border-left:4px solid #ff1e56;"><b>2. Add Frames & Onion Skin 🧅</b><br>Tap <b>+ Blank</b> or <b>📋 Duplicate</b>. With <b>🧅 Onion</b> ON, you see a faint ghost of your previous frame for smooth motion!</div>
      <div style="background:#1e293b;padding:9px 11px;border-radius:10px;border-left:4px solid #a855f7;"><b>3. Save & Stamp Custom Characters 🧍</b><br>Draw your hero once, tap <b>➕ Save Char</b>, then open <b>🧍 Chars</b> and tap anywhere on new frames to stamp them!</div>
      <div style="background:#1e293b;padding:9px 11px;border-radius:10px;border-left:4px solid #10b981;"><b>4. Post to Live Chat & Anime Showcase 🏆</b><br>Tap <b>📤 Post to Chat</b> to drop your moving cartoon right into the server chat, or open <b>🏆 Anime Showcase</b> to compete for #1 Host Featured Anime!</div>
    </div>
  </div>
</div>

<div id="sfShowcaseModal" style="display:none;position:fixed;inset:0;background:rgba(5,8,15,0.96);z-index:9999998;overflow-y:auto;padding:14px;color:#fff;font-family:inherit;">
  <div style="max-width:680px;margin:0 auto;background:#111827;border:1.5px solid #facc15;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:12px;">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
      <h3 style="font-size:16px;color:#facc15;margin:0;">🏆 Server Anime Showcase & Hall of Fame</h3>
      <div style="display:flex;gap:6px;">
        <button class="sf-btn" id="sfHostPinBtn" style="background:#312e81;border-color:#6366f1;">👑 Host: OFF</button>
        <button class="sf-btn" id="sfCloseShowcaseBtn" style="background:#ef4444;border-color:#ef4444;">✕ Close</button>
      </div>
    </div>

    <div style="background:linear-gradient(135deg,rgba(250,204,21,0.15),rgba(168,85,247,0.18));border:2px solid #facc15;border-radius:12px;padding:10px;">
      <div style="font-size:11px;font-weight:900;color:#facc15;margin-bottom:6px;">👑 HOST'S #1 FEATURED ANIME OF THE SERVER</div>
      <div id="sfFeaturedSlot" style="font-size:12px;color:#cbd5e1;">No featured anime pinned yet!</div>
    </div>

    <div style="background:#0b101d;border:1px solid #26324d;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;">
      <div style="font-size:12px;font-weight:900;color:#00f5d4;">📤 Publish Your Anime to Showcase</div>
      <input id="sfAnimeTitleInput" placeholder="Enter Anime Title (e.g. Zoro vs Gojo)..." maxlength="32" style="background:#131b2e;border:1px solid #334155;color:#fff;padding:8px;border-radius:8px;font-size:12px;">
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <button class="sf-btn" id="sfPublishAnimBtn" style="background:#10b981;color:#052e16;border:none;padding:8px 12px;font-weight:900;">🎬 Publish Current Studio Animation</button>
        <span style="font-size:11px;color:#94a3b8;">OR upload GIF/Video:</span>
        <input type="file" id="sfAnimeFileInput" accept="video/*,image/*" style="font-size:11px;color:#cbd5e1;">
      </div>
    </div>

    <div id="sfShowcaseGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;"></div>
  </div>
</div>
'''
ANIMATOR_JS_PART1 = r'''
<script>
(function() {
  function cleanUiAndInjectAnimate() {
    document.querySelectorAll('button, a, div[onclick]').forEach(el => {
      if (el.children.length === 0) {
        const txt = (el.textContent || '').trim();
        const oc = el.getAttribute('onclick') || '';
        if (/makeup|cook|masterchef|skincare|doll/i.test(txt) || /Makeup|Cook|Chef|Skincare/i.test(oc)) {
          el.remove();
        }
      }
    });

    const memeBtn = Array.from(document.querySelectorAll('button')).find(b => b.dataset && b.dataset.memeUpgraded);
    if (memeBtn && memeBtn.parentElement && !document.getElementById('btnOpenSammuFlip')) {
      const animBtn = memeBtn.cloneNode(true);
      animBtn.id = 'btnOpenSammuFlip';
      animBtn.removeAttribute('onclick');
      animBtn.innerHTML = '🎬 Animate';
      animBtn.style.background = 'linear-gradient(90deg, #00f5d4, #0284c7)';
      animBtn.style.color = '#052e16';
      animBtn.onclick = function(e) {
        e.preventDefault();
        e.stopPropagation();
        document.getElementById('sfArenaModal').style.display = 'flex';
        sfLoadFrame(sfCur);
      };
      memeBtn.parentElement.insertBefore(animBtn, memeBtn.nextSibling);
    }
  }
  setInterval(cleanUiAndInjectAnimate, 1000);

  const box = document.getElementById('sfCanvasBox');
  const mainC = document.getElementById('sfMainCanvas');
  const ctx = mainC.getContext('2d', { willReadFrequently: true });
  const prevC = document.getElementById('sfPrevCanvas');
  const pCtx = prevC.getContext('2d');
  const onionC = document.getElementById('sfOnionCanvas');
  const oCtx = onionC.getContext('2d');
  const gridC = document.getElementById('sfGridCanvas');
  const gCtx = gridC.getContext('2d');
  const toastEl = document.getElementById('sfToast');

  let sfFrames = new Array();
  let sfChars = new Array();
  let sfSelectedChar = null;
  let sfCur = 0, sfUndo = new Array(), sfRedo = new Array();
  let sfTool = 'pen', sfColor = '#0f172a', sfSize = 6, sfAlpha = 1, sfBg = '#ffffff';
  let sfOnion = true, sfGrid = false, sfDrawing = false, sfPlaying = false, sfRecording = false;
  let sfTimer = null, sfFps = 10, sx = 0, sy = 0;

  function getAt(arr, i) { return arr.slice(i, i + 1).pop(); }

  function sfToast(txt, ms = 2000) {
    toastEl.textContent = txt;
    toastEl.style.display = 'block';
    if (ms > 0) setTimeout(() => { toastEl.style.display = 'none'; }, ms);
  }

  function sfDrawGrid() {
    gCtx.clearRect(0, 0, gridC.width, gridC.height);
    if (!sfGrid) return;
    gCtx.strokeStyle = 'rgba(100,116,139,0.28)';
    gCtx.lineWidth = 1;
    for (let x = 0; x <= gridC.width; x += 32) { gCtx.beginPath(); gCtx.moveTo(x, 0); gCtx.lineTo(x, gridC.height); gCtx.stroke(); }
    for (let y = 0; y <= gridC.height; y += 32) { gCtx.beginPath(); gCtx.moveTo(0, y); gCtx.lineTo(gridC.width, y); gCtx.stroke(); }
  }

  function blankFrame(col = sfBg) {
    const t = document.createElement('canvas');
    t.width = mainC.width; t.height = mainC.height;
    const tc = t.getContext('2d');
    tc.fillStyle = col;
    tc.fillRect(0, 0, t.width, t.height);
    return t.toDataURL('image/jpeg', 0.82);
  }

  sfFrames.push(blankFrame('#ffffff'));

  function sfSaveCur() {
    sfFrames.splice(sfCur, 1, mainC.toDataURL('image/jpeg', 0.82));
  }

  function sfRenderStrip() {
    const strip = document.getElementById('sfFramesStrip');
    strip.innerHTML = '';
    sfFrames.forEach((src, i) => {
      const d = document.createElement('div');
      d.className = 'sf-thumb' + (i === sfCur ? ' active' : '');
      const im = document.createElement('img');
      im.src = src;
      const num = document.createElement('span');
      num.className = 'sf-num';
      num.textContent = i + 1;
      d.appendChild(im);
      d.appendChild(num);
      d.onclick = () => { if (!sfPlaying && !sfRecording) { sfSaveCur(); sfLoadFrame(i); } };
      strip.appendChild(d);
    });
    document.getElementById('sfFrameCount').textContent = (sfCur + 1) + ' / ' + sfFrames.length;
  }

  function sfUpdateOnion() {
    oCtx.clearRect(0, 0, onionC.width, onionC.height);
    if (!sfOnion || sfPlaying || sfRecording || sfCur === 0) return;
    const im = new Image();
    im.onload = () => oCtx.drawImage(im, 0, 0);
    im.src = getAt(sfFrames, sfCur - 1);
  }

  window.sfLoadFrame = function(idx, clearHist = true) {
    sfCur = idx;
    if (clearHist) { sfUndo = new Array(); sfRedo = new Array(); }
    const im = new Image();
    im.onload = () => {
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      ctx.clearRect(0, 0, mainC.width, mainC.height);
      ctx.drawImage(im, 0, 0);
      sfUpdateOnion();
      sfRenderStrip();
    };
    im.src = getAt(sfFrames, sfCur);
  };

  function getPt(e) {
    const r = box.getBoundingClientRect();
    let t = null;
    if (e.touches && e.touches.length > 0) t = e.touches.item(0);
    else if (e.changedTouches && e.changedTouches.length > 0) t = e.changedTouches.item(0);
    const cx = t ? t.clientX : e.clientX;
    const cy = t ? t.clientY : e.clientY;
    return {
      x: ((cx - r.left) / r.width) * mainC.width,
      y: ((cy - r.top) / r.height) * mainC.height
    };
  }
'''
ANIMATOR_JS_PART2 = r'''
  function sfFloodFill(startX, startY, hex) {
    startX = Math.floor(startX); startY = Math.floor(startY);
    if (startX < 0 || startX >= mainC.width || startY < 0 || startY >= mainC.height) return;
    const imgD = ctx.getImageData(0, 0, mainC.width, mainC.height);
    const d = imgD.data;
    const w = mainC.width, h = mainC.height;
    const rF = parseInt(hex.slice(1, 3), 16), gF = parseInt(hex.slice(3, 5), 16), bF = parseInt(hex.slice(5, 7), 16);
    const sIdx = (startY * w + startX) * 4;
    const rT = d.at(sIdx), gT = d.at(sIdx + 1), bT = d.at(sIdx + 2);
    if (rT === rF && gT === gF && bT === bF) return;

    const stX = new Array(), stY = new Array();
    stX.push(startX); stY.push(startY);
    const vis = new Uint8Array(w * h);
    const oneByte = Uint8Array.of(1);
    const fillBytes = Uint8Array.of(rF, gF, bF, 255);

    while (stX.length > 0) {
      const x = stX.pop(), y = stY.pop();
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const pos = y * w + x;
      if (vis.at(pos)) continue;
      const idx = pos * 4;
      if (Math.abs(d.at(idx) - rT) < 30 && Math.abs(d.at(idx + 1) - gT) < 30 && Math.abs(d.at(idx + 2) - bT) < 30) {
        vis.set(oneByte, pos);
        d.set(fillBytes, idx);
        stX.push(x + 1, x - 1, x, x);
        stY.push(y, y, y + 1, y - 1);
      }
    }
    ctx.putImageData(imgD, 0, 0);
  }

  function setupPen(c) {
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = sfSize; c.globalAlpha = sfAlpha; c.shadowBlur = 0;
    if (sfTool === 'eraser') { c.strokeStyle = sfBg; c.globalAlpha = 1; }
    else if (sfTool === 'neon') { c.strokeStyle = '#ffffff'; c.shadowBlur = sfSize * 2.2; c.shadowColor = sfColor; }
    else if (sfTool === 'marker') { c.strokeStyle = sfColor; c.globalAlpha = Math.min(sfAlpha, 0.45); }
    else c.strokeStyle = sfColor;
  }

  function sprayAt(x, y) {
    ctx.fillStyle = sfColor; ctx.globalAlpha = sfAlpha; ctx.shadowBlur = 0;
    const count = sfSize * 2;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * sfSize * 1.5;
      ctx.fillRect(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad, 1.5, 1.5);
    }
  }

  function onDown(e) {
    if (sfPlaying || sfRecording) return;
    if (e.cancelable) e.preventDefault();
    const pt = getPt(e);
    if (isNaN(pt.x) || isNaN(pt.y)) return;
    sfUndo.push(mainC.toDataURL('image/jpeg', 0.82));
    if (sfUndo.length > 20) sfUndo.shift();
    sfRedo = new Array();

    if (sfTool === 'stamp' && sfSelectedChar) {
      const sc = parseInt(document.getElementById('sfCharScale').value, 10) / 100;
      const w = sfSelectedChar.width * sc, h = sfSelectedChar.height * sc;
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
      ctx.drawImage(sfSelectedChar, pt.x - w / 2, pt.y - h / 2, w, h);
      sfSaveCur(); sfRenderStrip(); return;
    }
    if (sfTool === 'fill') {
      sfFloodFill(pt.x, pt.y, sfColor);
      sfSaveCur(); sfRenderStrip(); return;
    }
    sfDrawing = true; sx = pt.x; sy = pt.y;
    if (sfTool === 'line' || sfTool === 'circle' || sfTool === 'rect') return;
    setupPen(ctx);
    if (sfTool === 'spray') sprayAt(pt.x, pt.y);
    else { ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x + 0.1, pt.y + 0.1); ctx.stroke(); }
  }

  function onMove(e) {
    if (!sfDrawing || sfPlaying || sfRecording) return;
    if (e.cancelable) e.preventDefault();
    const pt = getPt(e);
    if (isNaN(pt.x) || isNaN(pt.y)) return;
    if (sfTool === 'line' || sfTool === 'circle' || sfTool === 'rect') {
      pCtx.clearRect(0, 0, prevC.width, prevC.height);
      setupPen(pCtx); pCtx.beginPath();
      if (sfTool === 'line') { pCtx.moveTo(sx, sy); pCtx.lineTo(pt.x, pt.y); }
      else if (sfTool === 'rect') pCtx.strokeRect(sx, sy, pt.x - sx, pt.y - sy);
      else if (sfTool === 'circle') pCtx.arc(sx, sy, Math.hypot(pt.x - sx, pt.y - sy), 0, Math.PI * 2);
      pCtx.stroke(); return;
    }
    if (sfTool === 'spray') sprayAt(pt.x, pt.y);
    else { ctx.lineTo(pt.x, pt.y); ctx.stroke(); }
  }

  function onUp() {
    if (!sfDrawing) return;
    sfDrawing = false;
    if (sfTool === 'line' || sfTool === 'circle' || sfTool === 'rect') {
      ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.drawImage(prevC, 0, 0);
      pCtx.clearRect(0, 0, prevC.width, prevC.height);
    } else ctx.closePath();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0; sfSaveCur(); sfRenderStrip();
  }

  box.addEventListener('touchstart', onDown, { passive: false });
  box.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);
  box.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
'''
ANIMATOR_JS_PART3 = r'''
  document.querySelectorAll('.sf-tool').forEach(b => {
    b.onclick = () => {
      sfTool = b.dataset.tool;
      document.querySelectorAll('.sf-tool').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      document.getElementById('sfCharDrawer').style.display = 'none';
    };
  });

  document.querySelectorAll('.sf-swatch').forEach(s => {
    s.onclick = () => {
      sfColor = s.dataset.color;
      document.getElementById('sfColorPicker').value = sfColor;
      document.querySelectorAll('.sf-swatch').forEach(x => x.classList.remove('selected'));
      s.classList.add('selected');
      if (sfTool === 'eraser' || sfTool === 'stamp') document.getElementById('sfPenDefaultBtn').click();
    };
  });

  document.getElementById('sfColorPicker').oninput = (e) => { sfColor = e.target.value; };
  document.getElementById('sfSizeSlider').oninput = (e) => { sfSize = parseInt(e.target.value, 10); document.getElementById('sfSizeVal').textContent = sfSize; };
  document.getElementById('sfAlphaSlider').oninput = (e) => { const v = parseInt(e.target.value, 10); sfAlpha = v / 100; document.getElementById('sfAlphaVal').textContent = v + '%'; };
  document.getElementById('sfClearBtn').onclick = () => { ctx.globalAlpha = 1; ctx.fillStyle = sfBg; ctx.fillRect(0, 0, mainC.width, mainC.height); sfSaveCur(); sfRenderStrip(); };
  document.getElementById('sfTutBtn').onclick = () => { document.getElementById('sfTutorialModal').style.display = 'block'; };
  document.getElementById('sfGridBtn').onclick = function() { sfGrid = !sfGrid; this.classList.toggle('active', sfGrid); sfDrawGrid(); };
  document.getElementById('sfOnionBtn').onclick = function() { sfOnion = !sfOnion; this.classList.toggle('active', sfOnion); sfUpdateOnion(); };

  document.getElementById('sfBgPreset').onchange = function() {
    sfBg = this.value;
    ctx.globalAlpha = 1; ctx.fillStyle = sfBg; ctx.fillRect(0, 0, mainC.width, mainC.height);
    sfSaveCur(); sfRenderStrip();
  };

  document.getElementById('sfUndoBtn').onclick = () => {
    if (!sfUndo.length) return;
    sfRedo.push(mainC.toDataURL('image/jpeg', 0.82));
    const im = new Image(); im.onload = () => { ctx.clearRect(0, 0, mainC.width, mainC.height); ctx.drawImage(im, 0, 0); sfSaveCur(); sfRenderStrip(); };
    im.src = sfUndo.pop();
  };

  document.getElementById('sfRedoBtn').onclick = () => {
    if (!sfRedo.length) return;
    sfUndo.push(mainC.toDataURL('image/jpeg', 0.82));
    const im = new Image(); im.onload = () => { ctx.clearRect(0, 0, mainC.width, mainC.height); ctx.drawImage(im, 0, 0); sfSaveCur(); sfRenderStrip(); };
    im.src = sfRedo.pop();
  };

  document.getElementById('sfSaveCharBtn').onclick = () => {
    const imgD = ctx.getImageData(0, 0, mainC.width, mainC.height);
    const d = imgD.data;
    const bgR = parseInt(sfBg.slice(1, 3), 16), bgG = parseInt(sfBg.slice(3, 5), 16), bgB = parseInt(sfBg.slice(5, 7), 16);
    const zeroAlpha = Uint8Array.of(0);
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d.at(i) - bgR) < 25 && Math.abs(d.at(i + 1) - bgG) < 25 && Math.abs(d.at(i + 2) - bgB) < 25) d.set(zeroAlpha, i + 3);
    }
    const tmp = document.createElement('canvas'); tmp.width = mainC.width; tmp.height = mainC.height;
    tmp.getContext('2d').putImageData(imgD, 0, 0);
    sfChars.unshift(tmp.toDataURL('image/png'));
    sfToast('✅ Character Saved! Tap 🧍 Chars to stamp!');
  };

  document.getElementById('sfOpenCharsBtn').onclick = () => {
    const drawer = document.getElementById('sfCharDrawer');
    const list = document.getElementById('sfCharList');
    list.innerHTML = sfChars.length ? '' : '<span style="font-size:11px;color:#94a3b8;">Draw a character & tap ➕ Save Char first!</span>';
    sfChars.forEach(src => {
      const im = document.createElement('img');
      im.src = src; im.style.cssText = 'width:50px;height:50px;background:#fff;border-radius:8px;cursor:pointer;border:2px solid #00f5d4;';
      im.onclick = () => {
        const cImg = new Image();
        cImg.onload = () => { sfSelectedChar = cImg; sfTool = 'stamp'; drawer.style.display = 'none'; sfToast('🧍 Tap canvas to stamp character!'); };
        cImg.src = src;
      };
      list.appendChild(im);
    });
    drawer.style.display = drawer.style.display === 'block' ? 'none' : 'block';
  };

  document.getElementById('sfAddFrameBtn').onclick = () => { if (!sfPlaying && sfFrames.length < 24) { sfSaveCur(); sfFrames.splice(sfCur + 1, 0, blankFrame()); sfLoadFrame(sfCur + 1); } };
  document.getElementById('sfDupFrameBtn').onclick = () => { if (!sfPlaying && sfFrames.length < 24) { sfSaveCur(); sfFrames.splice(sfCur + 1, 0, getAt(sfFrames, sfCur)); sfLoadFrame(sfCur + 1); } };
  document.getElementById('sfDelFrameBtn').onclick = () => {
    if (sfPlaying) return;
    if (sfFrames.length === 1) { document.getElementById('sfClearBtn').click(); return; }
    sfFrames.splice(sfCur, 1); sfLoadFrame(Math.min(sfCur, sfFrames.length - 1));
  };
  document.getElementById('sfNewProjBtn').onclick = () => {
    if (confirm('Start a brand new animation?')) { sfFrames = new Array(); sfFrames.push(blankFrame('#ffffff')); sfBg = '#ffffff'; sfLoadFrame(0); }
  };
  document.getElementById('sfFpsSlider').oninput = (e) => { sfFps = parseInt(e.target.value, 10); document.getElementById('sfFpsVal').textContent = sfFps; };

  function stopStudioPlay() {
    sfPlaying = false; clearInterval(sfTimer);
    document.getElementById('sfPlayBtn').textContent = '▶ Play';
    sfUpdateOnion(); sfRenderStrip();
  }

  document.getElementById('sfPlayBtn').onclick = function() {
    if (sfPlaying) { stopStudioPlay(); return; }
    sfSaveCur(); sfPlaying = true; oCtx.clearRect(0, 0, onionC.width, onionC.height);
    this.textContent = '⏸ Stop';
    let idx = sfCur;
    sfTimer = setInterval(() => {
      idx = (idx + 1) % sfFrames.length; sfCur = idx;
      const im = new Image(); im.onload = () => { ctx.clearRect(0, 0, mainC.width, mainC.height); ctx.drawImage(im, 0, 0); };
      im.src = getAt(sfFrames, idx);
    }, 1000 / sfFps);
  };

  document.getElementById('sfPngBtn').onclick = () => {
    sfSaveCur();
    const a = document.createElement('a'); a.download = 'sammuflip-frame-' + (sfCur + 1) + '.png'; a.href = getAt(sfFrames, sfCur); a.click();
    sfToast('✅ Frame Saved as PNG!');
  };

  document.getElementById('sfVideoBtn').onclick = async () => {
    if (sfPlaying) stopStudioPlay();
    if (sfRecording || !window.MediaRecorder) return alert('Video export requires Chrome or Edge!');
    sfSaveCur(); sfRecording = true; oCtx.clearRect(0, 0, onionC.width, onionC.height);
    sfToast('🎥 Recording Video...', 0);
    const imgs = await Promise.all(sfFrames.map(src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; })));
    const stream = mainC.captureStream(sfFps);
    const rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
    const chunks = new Array();
    rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    rec.onstop = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })); a.download = 'sammuflip-' + Date.now() + '.webm'; a.click();
      sfRecording = false; sfLoadFrame(sfCur, false); sfToast('🎉 Video Downloaded!');
    };
    rec.start();
    let step = 0, total = imgs.length * (imgs.length <= 4 ? 3 : 2);
    const rt = setInterval(() => {
      ctx.clearRect(0, 0, mainC.width, mainC.height); ctx.drawImage(getAt(imgs, step % imgs.length), 0, 0);
      step++; if (step >= total) { clearInterval(rt); setTimeout(() => rec.stop(), 200); }
    }, 1000 / sfFps);
  };
'''
ANIMATOR_JS_PART4A = r'''
  document.getElementById('sfPostChatBtn').onclick = () => {
    if (sfPlaying) stopStudioPlay();
    sfSaveCur();
    if (typeof socket !== 'undefined') {
      socket.emit('postStudioAnimation', { frames: sfFrames, fps: sfFps });
      document.getElementById('sfArenaModal').style.display = 'none';
    }
  };

  let sfHostPin = null;
  let showcaseTimers = new Array();

  function renderServerShowcase(data) {
    while (showcaseTimers.length > 0) clearInterval(showcaseTimers.pop());
    const featSlot = document.getElementById('sfFeaturedSlot');
    const grid = document.getElementById('sfShowcaseGrid');
    featSlot.innerHTML = ''; grid.innerHTML = '';
    const items = (data && data.items) || new Array();
    const featId = data ? data.featuredId : null;

    function buildCardMedia(item, h) {
      const b = document.createElement('div');
      b.style.cssText = 'position:relative;width:100%;height:' + h + 'px;background:#000;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;';
      if (item.isVideo) {
        const v = document.createElement('video'); v.src = item.media; v.controls = true; v.loop = true; v.playsInline = true; v.style.cssText = 'width:100%;height:100%;object-fit:contain;';
        b.appendChild(v); return b;
      }
      const im = document.createElement('img');
      im.src = (item.animFrames && item.animFrames.length) ? getAt(item.animFrames, 0) : item.media;
      im.style.cssText = 'width:100%;height:100%;object-fit:contain;background:#fff;';
      b.appendChild(im);

      if (item.animFrames && item.animFrames.length > 1) {
        const btn = document.createElement('button'); btn.textContent = '▶ Play';
        btn.style.cssText = 'position:absolute;bottom:6px;right:6px;background:#10b981;color:#052e16;border:none;border-radius:14px;padding:4px 9px;font-size:10px;font-weight:900;cursor:pointer;';
        let on = false, t = null, fi = 0;
        btn.onclick = () => {
          if (on) { on = false; clearInterval(t); btn.textContent = '▶ Play'; }
          else { on = true; btn.textContent = '⏸ Pause'; t = setInterval(() => { fi = (fi + 1) % item.animFrames.length; im.src = getAt(item.animFrames, fi); }, 1000 / (item.fps || 10)); showcaseTimers.push(t); }
        };
        b.appendChild(btn);
      }
      return b;
    }

    const feat = items.find(x => x.id === featId);
    if (feat) {
      featSlot.appendChild(buildCardMedia(feat, 140));
      const info = document.createElement('div'); info.style.marginTop = '6px';
      info.innerHTML = '<b>' + feat.title + '</b> — 🎨 By <span style="color:#00f5d4;">' + feat.creator + '</span>';
      featSlot.appendChild(info);
    } else featSlot.textContent = 'No featured anime pinned yet! Host can tap ⭐ Feature on Top below.';

    items.forEach(item => {
      const c = document.createElement('div'); c.style.cssText = 'background:#1e293b;border:1px solid #334155;border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:5px;';
      c.appendChild(buildCardMedia(item, 115));
      const meta = document.createElement('div'); meta.innerHTML = '<div style="font-weight:800;font-size:12px;">' + item.title + '</div><div style="font-size:10px;color:#00f5d4;">By: ' + item.creator + '</div>';
      c.appendChild(meta);

      if (sfHostPin) {
        const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:4px;';
        const pBtn = document.createElement('button'); pBtn.textContent = item.id === featId ? '👑 Featured' : '⭐ Feature on Top';
        pBtn.style.cssText = 'background:#facc15;color:#090d16;border:none;border-radius:6px;padding:4px 7px;font-size:10px;font-weight:900;cursor:pointer;';
        pBtn.onclick = () => socket.emit('hostFeatureAnime', { pin: sfHostPin, itemId: item.id });
        const dBtn = document.createElement('button'); dBtn.textContent = '🗑';
        dBtn.style.cssText = 'background:#ef4444;color:#fff;border:none;border-radius:6px;padding:4px 7px;font-size:10px;cursor:pointer;';
        dBtn.onclick = () => socket.emit('hostDeleteAnime', { pin: sfHostPin, itemId: item.id });
        bar.appendChild(pBtn); bar.appendChild(dBtn); c.appendChild(bar);
      }
      grid.appendChild(c);
    });
  }
'''
ANIMATOR_JS_PART4B = r'''
  document.getElementById('sfShowcaseBtn').onclick = () => { document.getElementById('sfShowcaseModal').style.display = 'block'; if (typeof socket !== 'undefined') socket.emit('getAnimeShowcase'); };
  document.getElementById('sfCloseShowcaseBtn').onclick = () => { while (showcaseTimers.length > 0) clearInterval(showcaseTimers.pop()); document.getElementById('sfShowcaseModal').style.display = 'none'; };
  document.getElementById('sfHostPinBtn').onclick = function() {
    if (sfHostPin) { sfHostPin = null; this.textContent = '👑 Host: OFF'; socket.emit('getAnimeShowcase'); return; }
    const p = prompt('Enter Host Secret PIN:');
    if (p === 'motupatlukijodi') { sfHostPin = p; this.textContent = '👑 Host: ON'; socket.emit('getAnimeShowcase'); }
    else if (p !== null) alert('Wrong Host PIN!');
  };

  document.getElementById('sfPublishAnimBtn').onclick = () => {
    const title = (document.getElementById('sfAnimeTitleInput').value || '').trim();
    if (!title) return alert('Enter an Anime Title first!');
    if (sfPlaying) stopStudioPlay();
    sfSaveCur();
    const creator = window._savedUname || localStorage.getItem('sammu_username') || 'Animator';
    socket.emit('publishAnimeShowcase', { creator, title, media: getAt(sfFrames, 0), animFrames: sfFrames, fps: sfFps, isVideo: false });
    document.getElementById('sfAnimeTitleInput').value = '';
  };

  document.getElementById('sfAnimeFileInput').onchange = function(e) {
    const f = e.target.files.item(0);
    if (!f) return;
    const title = (document.getElementById('sfAnimeTitleInput').value || '').trim();
    if (!title) { alert('Enter an Anime Title before picking a file!'); this.value = ''; return; }
    if (f.size > 2500000) { alert('Keep file under 2.5 MB!'); this.value = ''; return; }
    const creator = window._savedUname || localStorage.getItem('sammu_username') || 'Animator';
    const r = new FileReader();
    r.onload = () => { socket.emit('publishAnimeShowcase', { creator, title, media: r.result, isVideo: f.type.startsWith('video/') }); document.getElementById('sfAnimeTitleInput').value = ''; };
    r.readAsDataURL(f);
  };

  function bindAnimatorSockets() {
    if (typeof socket === 'undefined' || window._sfSockBound) return;
    window._sfSockBound = true;
    socket.on('animeShowcaseSync', (data) => { if (!data._serverId || data._serverId === window.selectedServerId) renderServerShowcase(data); });
    socket.on('liveChatAnimation', (data) => {
      if (data._serverId && data._serverId !== window.selectedServerId) return;
      if (!data.frames || data.frames.length < 2) return;
      setTimeout(() => {
        const imgs = Array.from(document.querySelectorAll('img')).filter(im => im.src === getAt(data.frames, 0) && !im.dataset.animBound);
        const targetImg = imgs.at(-1);
        if (!targetImg) return;
        targetImg.dataset.animBound = '1';
        let fIdx = 0;
        setInterval(() => { fIdx = (fIdx + 1) % data.frames.length; targetImg.src = getAt(data.frames, fIdx); }, 1000 / (data.fps || 10));
      }, 250);
    });
  }
  setInterval(bindAnimatorSockets, 1000);
})();
</script>
`;

app.use((req, res, next) => {
    const origSend = res.send;
    res.send = function(body) {
        if (typeof body === 'string' && body.includes('</body>') && !body.includes('sfArenaModal')) {
            body = body.replace('</body>', SAMMU_ANIMATOR_ARENA_UI + '\n</body>');
        }
        return origSend.call(this, body);
    };
    next();
});
'''

if os.path.exists("multi_servers.js"):
    with open("multi_servers.js", "r", encoding="utf-8") as f:
        ms = f.read()

    if "SAMMU_ANIMATOR_ARENA_UI" not in ms:
        full_block = "\n".join((ANIMATOR_BACKEND, ANIMATOR_UI_HTML, ANIMATOR_MODALS_HTML, ANIMATOR_JS_PART1, ANIMATOR_JS_PART2, ANIMATOR_JS_PART3, ANIMATOR_JS_PART4A, ANIMATOR_JS_PART4B))
        ms = ms.rsplit("return OG_HOSTS;", 1)[0] + full_block + "\n    return OG_HOSTS;" + ms.rsplit("return OG_HOSTS;", 1)[1]
        with open("multi_servers.js", "w", encoding="utf-8") as f:
            f.write(ms)
        print("Injected full SammuFlip PRO MAX + Live Chat Player + Anime Showcase into multi_servers.js")
    else:
        print("Animator already present in multi_servers.js")

print("ALL DONE! Run: node --check multi_servers.js && bash start_all.sh")
