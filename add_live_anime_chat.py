import time

# 1. Add Live-Playing Flipbook Player + 10,000 Frame Support to public/sf_mobile.js
sf_code = r"""
// === LIVE PLAYING ANIME IN CHAT + 10,000 FRAMES ===
(function() {
  if (window._liveAnimeChatInit) return;
  window._liveAnimeChatInit = true;
  window.SF_MAX_FRAMES = 10000;

  function addLivePostBtn() {
    const top = document.querySelector('#sfArenaModal .sf-top');
    if (!top || document.getElementById('sfLiveChatPostBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'sfLiveChatPostBtn';
    btn.className = 'sf-btn';
    btn.style.cssText = 'background:linear-gradient(90deg,#ec4899,#8b5cf6)!important;color:#fff!important;font-weight:900!important;';
    btn.textContent = '🎬 Post Playing Anime';
    btn.onclick = function() {
      if (typeof socket === 'undefined') return;
      const thumbs = Array.from(document.querySelectorAll('#sfArenaModal .sf-thumb img, #sfArenaModal img[src^="data"]'));
      const mainC = document.getElementById('sfMainCanvas');
      let frames = thumbs.map(img => img.src).filter(Boolean);
      if (!frames.length && mainC) frames = [mainC.toDataURL('image/webp', 0.75)];
      if (!frames.length) return alert('Draw at least 1 frame first!');
      const title = prompt('Anime Title:', 'My Anime Clip') || 'SammuFlip Anime';
      const fps = parseInt(document.getElementById('sfFpsSel')?.value || '8', 10) || 8;
      socket.emit('postLivePlayingAnime', { title, fps, frames: frames.slice(0, 10000) });
      btn.textContent = '✅ Posted!';
      setTimeout(() => { btn.textContent = '🎬 Post Playing Anime'; }, 1500);
    };
    top.appendChild(btn);
  }
  setInterval(addLivePostBtn, 800);

  function mountChatAnimePlayer(data) {
    const chatBox = document.getElementById('messages') || document.getElementById('chatBox') || document.querySelector('.chat-messages');
    if (!chatBox || !data || !Array.isArray(data.frames) || !data.frames.length) return;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'background:#0b1120;border:2px solid #a855f7;border-radius:14px;padding:8px;margin:6px 0;max-width:310px;';
    const uid = 'sfPlay_' + Date.now() + '_' + Math.floor(Math.random() * 999);
    wrap.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;font-size:12px;color:#f0abfc;font-weight:900;">' +
        '<span>🎬 ' + (data.user || 'Creator') + ': ' + (data.title || 'Anime') + ' (' + data.frames.length + 'f)</span>' +
        '<button id="' + uid + '_btn" style="width:auto!important;padding:3px 8px!important;background:#7c3aed!important;color:#fff!important;border-radius:6px!important;font-size:11px!important;">⏸ Pause</button>' +
      '</div>' +
      '<img id="' + uid + '_img" src="' + data.frames[0] + '" style="width:100%;aspect-ratio:16/9;object-fit:contain;background:#000;border-radius:8px;display:block;" />';
    chatBox.appendChild(wrap);
    chatBox.scrollTop = chatBox.scrollHeight;

    let idx = 0, playing = true;
    const imgEl = document.getElementById(uid + '_img');
    const pBtn = document.getElementById(uid + '_btn');
    pBtn.onclick = () => { playing = !playing; pBtn.textContent = playing ? '⏸ Pause' : '▶ Play'; };
    setInterval(() => {
      if (!playing || !document.body.contains(imgEl) || data.frames.length < 2) return;
      idx = (idx + 1) % data.frames.length;
      imgEl.src = data.frames[idx];
    }, Math.max(40, Math.floor(1000 / (data.fps || 8))));
  }

  const waitS = setInterval(() => {
    if (typeof socket === 'undefined' || window._liveAnimeChatBound) return;
    window._liveAnimeChatBound = true;
    clearInterval(waitS);
    socket.on('playLiveAnimeInChat', mountChatAnimePlayer);
  }, 500);
})();
"""

with open('public/sf_mobile.js', 'a', encoding='utf-8') as f:
    f.write(sf_code)

# 2. Add Server Relay Handler to server.js
srv = open('server.js', encoding='utf-8').read()
srv_hook = """
// === LIVE PLAYING ANIME IN CHAT RELAY ===
io.on('connection', (sock) => {
    sock.on('postLivePlayingAnime', (d) => {
        if (!d || !Array.isArray(d.frames)) return;
        const srvId = sock.activeServerId || 'main';
        io.to(srvId).emit('playLiveAnimeInChat', {
            user: sock.username || 'Creator',
            title: String(d.title || 'Anime').slice(0, 40),
            fps: Math.min(30, Math.max(1, Number(d.fps) || 8)),
            frames: d.frames.slice(0, 10000)
        });
    });
});
"""
if 'postLivePlayingAnime' not in srv:
    open('server.js', 'a', encoding='utf-8').write(srv_hook)

# 3. Cache-bust sf_mobile.js in index.html
v = str(int(time.time()))
h = open('index.html', encoding='utf-8').read()
h = h.replace('/sf_mobile.js', '/sf_mobile.js?v=' + v)
open('index.html', 'w', encoding='utf-8').write(h)
print('✅ Piece 2/2 Done: Live Playing Anime in Chat + 10,000 Frames active!')
