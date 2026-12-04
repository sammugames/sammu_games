const SPEED_PROMPTS = [
  "🐱 A Cat riding a Rocket to Mars",
  "🍛 Goku eating a giant plate of Biryani",
  "🗿 Sigma Gigachad drinking Masala Chai",
  "🦖 A T-Rex trying to use a smartphone",
  "👽 An Alien stuck in Indian traffic",
  "🥷 A Ninja slipping on a banana peel",
  "🦈 A Shark wearing sunglasses at a party",
  "👑 A Potato crowned King of the World",
  "👻 A Ghost scared of a tiny cockroach",
  "🐉 A Dragon breathing ice cream instead of fire",
  "🤖 A Robot failing a math exam",
  "🐧 A Penguin surfing on a pizza slice",
  "🐸 A Frog lifting heavy gym weights",
  "🦄 A Unicorn driving a sports car",
  "🤡 A Clown defusing a ticking bomb"
];

module.exports = function initSpeedDrawRoyale(app, io, helpers) {
  const { getFullRoomPlayers, addCoins } = helpers;
  const activeSpeedDraws = new Map();

  function finishSpeedDraw(srvId) {
    const st = activeSpeedDraws.get(srvId);
    if (!st) return;
    if (st.timer) clearInterval(st.timer);
    activeSpeedDraws.delete(srvId);

    io.to(srvId).emit('speedDrawEnd', { _serverId: srvId });

    const tally = {};
    for (const targetId of st.votes.values()) {
      tally[targetId] = (tally[targetId] || 0) + 1;
    }

    const entries = Array.from(st.drawings.entries()).map(([id, obj]) => ({
      id,
      name: obj.username,
      image: obj.image,
      votes: tally[id] || 0
    })).sort((a, b) => b.votes - a.votes);

    if (entries.length === 0) {
      return io.to(srvId).emit('message', {
        username: "Sammu's Bot",
        text: `⚡🎨 **SPEED-DRAW ROYALE ENDED!** Nobody submitted a drawing in time!`,
        _serverId: srvId
      });
    }

    const winner = entries[0];
    if (typeof addCoins === 'function') addCoins(winner.name, 200);

    io.to(srvId).emit('message', {
      senderId: winner.id,
      username: "Sammu's Bot",
      text: `🏆⚡ **SPEED-DRAW CHAMPION:** **${winner.name}** won with **${winner.votes} vote(s)** and earned **+200🪙**!\nPrompt: *${st.prompt}*`,
      imageUrl: winner.image,
      _serverId: srvId
    });
  }

  function startVotingPhase(srvId) {
    const st = activeSpeedDraws.get(srvId);
    if (!st) return;

    if (st.drawings.size <= 1) {
      return finishSpeedDraw(srvId);
    }

    st.phase = 'vote';
    st.timeLeft = 15;
    const gallery = Array.from(st.drawings.entries()).map(([id, obj]) => ({
      id,
      username: obj.username,
      image: obj.image
    }));

    io.to(srvId).emit('speedDrawVotePhase', {
      prompt: st.prompt,
      timeLeft: 15,
      gallery,
      _serverId: srvId
    });

    io.to(srvId).emit('message', {
      username: "Sammu's Bot",
      text: `🗳️🎨 **TIME'S UP! VOTE FOR THE FUNNIEST/BEST DRAWING!** (${gallery.length} masterpieces submitted — 15s to vote!)`,
      _serverId: srvId
    });
  }

  function launchSpeedDraw(srvId, isAuto = false) {
    if (!srvId || activeSpeedDraws.has(srvId)) return false;
    const players = getFullRoomPlayers(srvId);
    if (players.length < 2) {
      if (!isAuto) {
        io.to(srvId).emit('message', {
          username: "Sammu's Bot",
          text: '⚠️ Need at least **2 players in this server** to start **⚡ Speed-Draw Royale**!',
          _serverId: srvId
        });
      }
      return false;
    }

    const prompt = SPEED_PROMPTS[Math.floor(Math.random() * SPEED_PROMPTS.length)];
    const st = {
      prompt,
      phase: 'draw',
      timeLeft: 20,
      players,
      drawings: new Map(),
      votes: new Map(),
      timer: null
    };
    activeSpeedDraws.set(srvId, st);

    io.to(srvId).emit('speedDrawStart', {
      prompt,
      timeLeft: 20,
      _serverId: srvId
    });

    io.to(srvId).emit('message', {
      username: "Sammu's Bot",
      text: `${isAuto ? '⏰🤖 **30-MIN AUTO EVENT!** ' : ''}⚡🎨 **SPEED-DRAW ROYALE STARTED!**\nPrompt: **${prompt}**\n*(Everyone has **20 seconds** to draw at the same time — winner gets **+200🪙**!)*`,
      _serverId: srvId
    });

    st.timer = setInterval(() => {
      const cur = activeSpeedDraws.get(srvId);
      if (!cur) return;
      cur.timeLeft--;
      io.to(srvId).emit('speedDrawTick', { phase: cur.phase, timeLeft: cur.timeLeft, _serverId: srvId });

      if (cur.timeLeft <= 0) {
        if (cur.phase === 'draw') startVotingPhase(srvId);
        else finishSpeedDraw(srvId);
      }
    }, 1000);

    return true;
  }

  // Auto-launch every 30 minutes on active rooms with 2+ players
  if (!global._speedDrawAutoScheduler) {
    global._speedDrawAutoScheduler = true;
    setInterval(() => {
      for (const [srvId] of io.sockets.adapter.rooms.entries()) {
        if (!srvId || (!srvId.startsWith('srv_') && !srvId.startsWith('custom_'))) continue;
        launchSpeedDraw(srvId, true);
      }
    }, 30 * 60 * 1000);
  }

  io.on('connection', (socket) => {
    socket.on('chatMessage', (payload) => {
      const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
      if (typeof raw === 'string' && raw.trim().toLowerCase() === '!speeddraw' && socket.activeServerId) {
        launchSpeedDraw(socket.activeServerId, false);
      }
    });

    socket.on('speedDrawSubmit', (dataUrl) => {
      const srvId = socket.activeServerId;
      const st = srvId ? activeSpeedDraws.get(srvId) : null;
      if (!st || st.phase !== 'draw' || typeof dataUrl !== 'string') return;
      if (!dataUrl.startsWith('data:image/')) return;

      st.drawings.set(socket.id, {
        username: socket.username || 'Artist',
        image: dataUrl.slice(0, 120000)
      });

      if (st.drawings.size >= st.players.length) startVotingPhase(srvId);
    });

    socket.on('speedDrawVote', (targetId) => {
      const srvId = socket.activeServerId;
      const st = srvId ? activeSpeedDraws.get(srvId) : null;
      if (!st || st.phase !== 'vote' || st.votes.has(socket.id)) return;
      if (targetId === socket.id) return;

      st.votes.set(socket.id, targetId);
      if (st.votes.size >= st.players.length) finishSpeedDraw(srvId);
    });
  });

  // UI HOOK (Part 2 appends right below this line)

  const SPEED_DRAW_UI = `
  <div id="speedDrawModal" style="display:none;position:fixed;inset:0;background:rgba(5,8,20,0.94);z-index:999999;align-items:center;justify-content:center;padding:10px;backdrop-filter:blur(8px);">
    <div style="background:linear-gradient(155deg,#0f172a,#1e1b4b);border:2px solid #facc15;border-radius:20px;padding:12px;width:100%;max-width:390px;max-height:92vh;overflow-y:auto;color:#fff;text-align:center;box-shadow:0 0 35px rgba(250,204,21,0.5);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span style="font-weight:900;font-size:13px;color:#fde047;">⚡🎨 SPEED-DRAW ROYALE</span>
        <span id="sdTimer" style="background:#dc2626;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:900;">⏳ 20s</span>
      </div>
      <div id="sdPrompt" style="background:rgba(250,204,21,0.16);border:1px solid #facc15;border-radius:10px;padding:6px 8px;font-size:13px;font-weight:900;color:#fef08a;margin-bottom:8px;">Prompt loading...</div>

      <div id="sdDrawStage">
        <canvas id="sdCanvas" width="320" height="210" style="background:#ffffff;border-radius:12px;border:2px solid #38bdf8;width:100%;height:auto;touch-action:none;cursor:crosshair;"></canvas>
        <div style="display:flex;gap:6px;justify-content:center;align-items:center;margin:7px 0;flex-wrap:wrap;">
          <button type="button" onclick="window._sdCol='#000000'" style="width:22px;height:22px;border-radius:50%;background:#000;border:2px solid #fff;"></button>
          <button type="button" onclick="window._sdCol='#ef4444'" style="width:22px;height:22px;border-radius:50%;background:#ef4444;border:2px solid #fff;"></button>
          <button type="button" onclick="window._sdCol='#3b82f6'" style="width:22px;height:22px;border-radius:50%;background:#3b82f6;border:2px solid #fff;"></button>
          <button type="button" onclick="window._sdCol='#22c55e'" style="width:22px;height:22px;border-radius:50%;background:#22c55e;border:2px solid #fff;"></button>
          <button type="button" onclick="window._sdCol='#eab308'" style="width:22px;height:22px;border-radius:50%;background:#eab308;border:2px solid #fff;"></button>
          <button type="button" onclick="window._sdCol='#a855f7'" style="width:22px;height:22px;border-radius:50%;background:#a855f7;border:2px solid #fff;"></button>
          <button type="button" onclick="window._sdCol='#ffffff'" style="background:#334155;color:#fff;border:1px solid #fff;border-radius:8px;padding:3px 7px;font-size:10px;">🧽</button>
          <button type="button" onclick="clearSdCanvas()" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:3px 8px;font-size:10px;font-weight:bold;">🗑</button>
        </div>
        <button id="sdSubmitBtn" type="button" onclick="submitSdNow()" style="width:100%;padding:9px;border:none;border-radius:12px;background:linear-gradient(90deg,#10b981,#059669);color:#fff;font-weight:900;font-size:13px;cursor:pointer;">✅ Submit Drawing Early!</button>
      </div>

      <div id="sdVoteStage" style="display:none;">
        <div style="font-size:11px;color:#38bdf8;font-weight:bold;margin-bottom:6px;">👇 Tap your favorite drawing to vote!</div>
        <div id="sdGalleryGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;max-height:290px;overflow-y:auto;"></div>
      </div>
    </div>
  </div>
  <script id="speedDrawClientScript">
  (function() {
    window._sdCol = '#000000';
    let sdDrawing = false, sdLx = 0, sdLy = 0, sdSubmitted = false;

    window.clearSdCanvas = function() {
      const c = document.getElementById('sdCanvas');
      if (!c) return;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
    };

    window.submitSdNow = function() {
      if (sdSubmitted || typeof socket === 'undefined') return;
      const c = document.getElementById('sdCanvas');
      if (!c) return;
      sdSubmitted = true;
      const btn = document.getElementById('sdSubmitBtn');
      if (btn) { btn.textContent = '⏳ Submitted! Waiting for others...'; btn.disabled = true; }
      socket.emit('speedDrawSubmit', c.toDataURL('image/jpeg', 0.72));
    };

    const waitSd = setInterval(() => {
      const c = document.getElementById('sdCanvas');
      if (!c || typeof socket === 'undefined' || window._sdBound) return;
      window._sdBound = true;
      clearInterval(waitSd);

      const getPos = (e) => {
        const r = c.getBoundingClientRect();
        const t = e.touches ? e.touches[0] : e;
        return { x: (t.clientX - r.left) * (c.width / r.width), y: (t.clientY - r.top) * (c.height / r.height) };
      };

      const down = (e) => { if (sdSubmitted) return; sdDrawing = true; const p = getPos(e); sdLx = p.x; sdLy = p.y; };
      const move = (e) => {
        if (!sdDrawing || sdSubmitted) return;
        e.preventDefault();
        const p = getPos(e);
        const ctx = c.getContext('2d');
        ctx.strokeStyle = window._sdCol;
        ctx.lineWidth = window._sdCol === '#ffffff' ? 16 : 5;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sdLx, sdLy); ctx.lineTo(p.x, p.y); ctx.stroke();
        sdLx = p.x; sdLy = p.y;
      };
      const up = () => { sdDrawing = false; };

      c.addEventListener('mousedown', down); c.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
      c.addEventListener('touchstart', down, { passive: false }); c.addEventListener('touchmove', move, { passive: false }); window.addEventListener('touchend', up);

      socket.on('speedDrawStart', (d) => {
        if (d._serverId && window.selectedServerId && d._serverId !== window.selectedServerId) return;
        sdSubmitted = false;
        window.clearSdCanvas();
        const btn = document.getElementById('sdSubmitBtn');
        if (btn) { btn.textContent = '✅ Submit Drawing Early!'; btn.disabled = false; }
        document.getElementById('sdPrompt').textContent = d.prompt;
        document.getElementById('sdTimer').textContent = '⏳ ' + d.timeLeft + 's';
        document.getElementById('sdDrawStage').style.display = 'block';
        document.getElementById('sdVoteStage').style.display = 'none';
        document.getElementById('speedDrawModal').style.display = 'flex';
      });

      socket.on('speedDrawTick', (d) => {
        if (d._serverId && window.selectedServerId && d._serverId !== window.selectedServerId) return;
        const el = document.getElementById('sdTimer');
        if (el) el.textContent = '⏳ ' + d.timeLeft + 's';
        if (d.phase === 'draw' && d.timeLeft <= 1 && !sdSubmitted) {
          window.submitSdNow();
        }
      });

      socket.on('speedDrawVotePhase', (d) => {
        if (d._serverId && window.selectedServerId && d._serverId !== window.selectedServerId) return;
        if (!sdSubmitted) window.submitSdNow();
        document.getElementById('sdDrawStage').style.display = 'none';
        document.getElementById('sdVoteStage').style.display = 'block';
        document.getElementById('sdTimer').textContent = '🗳️ ' + d.timeLeft + 's';

        const grid = document.getElementById('sdGalleryGrid');
        grid.innerHTML = '';
        (d.gallery || []).forEach((item) => {
          const isMe = (item.id === socket.id);
          const card = document.createElement('div');
          card.style.cssText = 'background:#1e293b;border:1.5px solid ' + (isMe ? '#64748b' : '#38bdf8') + ';border-radius:12px;padding:6px;display:flex;flex-direction:column;gap:4px;';
          card.innerHTML = '<img src="' + item.image + '" style="width:100%;border-radius:8px;background:#fff;">' +
            '<div style="font-size:11px;font-weight:bold;color:#fde047;">' + item.username + (isMe ? ' (You)' : '') + '</div>';
          if (!isMe) {
            const vBtn = document.createElement('button');
            vBtn.type = 'button';
            vBtn.style.cssText = 'background:#16a34a;border:none;color:#fff;border-radius:8px;padding:5px;font-size:11px;font-weight:900;cursor:pointer;';
            vBtn.textContent = '👍 Vote';
            vBtn.onclick = () => {
              socket.emit('speedDrawVote', item.id);
              Array.from(grid.querySelectorAll('button')).forEach(b => { b.disabled = true; b.style.opacity = '0.5'; });
              vBtn.textContent = '✅ Voted!';
              vBtn.style.opacity = '1';
            };
            card.appendChild(vBtn);
          }
          grid.appendChild(card);
        });
      });

      socket.on('speedDrawEnd', (d) => {
        if (d._serverId && window.selectedServerId && d._serverId !== window.selectedServerId) return;
        document.getElementById('speedDrawModal').style.display = 'none';
      });
    }, 600);
  })();
  </script>`;

  app.use((req, res, next) => {
    const origSend = res.send;
    res.send = function(body) {
      if (typeof body === 'string' && body.includes('</body>') && !body.includes('speedDrawModal')) {
        body = body.replace('</body>', SPEED_DRAW_UI + '\n</body>');
      }
      return origSend.call(this, body);
    };
    next();
  });
};
