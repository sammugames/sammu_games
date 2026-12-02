(function() {
  if (window._secretTermLoaded) return;
  window._secretTermLoaded = true;

  // 1. Build Hacker Matrix Mobile Terminal Modal
  const modal = document.createElement('div');
  modal.id = 'secretTermModal';
  modal.style.cssText = 'position:fixed;inset:0;height:100dvh;width:100vw;background:#030712;color:#4ade80;font-family:monospace;z-index:9999999;display:none;flex-direction:column;';
  modal.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#09111e;border-bottom:1px solid #22c55e;flex-shrink:0;">
      <span style="font-weight:900;font-size:13px;color:#4ade80;">💻 SAMMU TOP-SECRET TERMUX</span>
      <div style="display:flex;gap:6px;">
        <button onclick="document.getElementById('stOut').textContent=''" style="width:auto!important;padding:4px 8px!important;background:#1e293b!important;color:#94a3b8!important;border:1px solid #334155!important;border-radius:6px!important;font-size:11px!important;">Clear</button>
        <button onclick="document.getElementById('secretTermModal').style.display='none'" style="width:auto!important;padding:4px 10px!important;background:#ef4444!important;color:#fff!important;border:none!important;border-radius:6px!important;font-weight:900!important;font-size:11px!important;">✕</button>
      </div>
    </div>
    <div style="display:flex;gap:5px;padding:6px 8px;background:#060d18;border-bottom:1px solid #1e293b;overflow-x:auto;flex-shrink:0;">
      <button class="st-qbtn" onclick="sendSecretCmd('ls -la')">📂 ls</button>
      <button class="st-qbtn" onclick="sendSecretCmd('git status -s')">🌿 git status</button>
      <button class="st-qbtn" onclick="sendSecretCmd('git add . && git commit -m \"Live web term update\" && git push origin main')">🚀 git push</button>
      <button class="st-qbtn" onclick="sendSecretCmd('tail -n 20 server.log')">📜 logs</button>
      <button class="st-qbtn" onclick="sendSecretCmd('df -h ~ | tail -n 1')">💾 storage</button>
    </div>
    <pre id="stOut" style="flex:1;margin:0;padding:10px;overflow-y:auto;font-size:12px;line-height:1.45;white-space:pre-wrap;word-break:break-word;color:#4ade80;">🔒 Locked. Type !sammuterm &lt;PIN&gt; in Top Secret Server chat to unlock.</pre>
    <div style="display:flex;gap:6px;padding:8px 8px calc(8px + env(safe-area-inset-bottom)) 8px;background:#09111e;border-top:1px solid #22c55e;flex-shrink:0;">
      <input id="stCmdInput" type="text" placeholder="Enter Termux command (e.g. ls, cat server.js, git push)..." style="flex:1;background:#020617;color:#4ade80;border:1px solid #22c55e;border-radius:8px;padding:9px 10px;font-family:monospace;font-size:13px;outline:none;" onkeydown="if(event.key==='Enter')submitSecretCmd()" />
      <button onclick="submitSecretCmd()" style="width:auto!important;padding:9px 16px!important;background:#22c55e!important;color:#022c22!important;font-weight:900!important;border:none!important;border-radius:8px!important;">RUN ▶</button>
    </div>
  `;
  document.body.appendChild(modal);

  const st = document.createElement('style');
  st.textContent = `.st-qbtn { width:auto!important;padding:5px 9px!important;background:#0f172a!important;color:#38bdf8!important;border:1px solid #38bdf8!important;border-radius:6px!important;font-size:11px!important;font-weight:800!important;flex-shrink:0!important; }`;
  document.head.appendChild(st);

  window.sendSecretCmd = function(cmd) {
    if (!cmd || typeof socket === 'undefined') return;
    const out = document.getElementById('stOut');
    out.textContent += `\n$ ${cmd}\n`;
    out.scrollTop = out.scrollHeight;
    socket.emit('runSecretTermCmd', cmd);
  };

  window.submitSecretCmd = function() {
    const inp = document.getElementById('stCmdInput');
    if (!inp || !inp.value.trim()) return;
    const cmd = inp.value.trim();
    inp.value = '';
    sendSecretCmd(cmd);
  };

  // Intercept "!sammuterm <PIN>" locally so your PIN NEVER gets sent as a public chat message!
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const inp = e.target;
    if (!inp || inp.tagName !== 'INPUT') return;
    const val = (inp.value || '').trim();
    if (val.toLowerCase().startsWith('!sammuterm')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const pin = val.split(/\s+/)[1] || '';
      inp.value = '';
      if (typeof socket !== 'undefined') socket.emit('unlockSecretTerminal', pin);
    }
  }, true);

  const bindTermSock = setInterval(() => {
    if (typeof socket === 'undefined' || window._secretTermSockBound) return;
    window._secretTermSockBound = true;
    clearInterval(bindTermSock);

    socket.on('secretTermUnlocked', (info) => {
      document.getElementById('secretTermModal').style.display = 'flex';
      const out = document.getElementById('stOut');
      out.textContent = `🔓 TOP-SECRET TERMUX UNLOCKED (${info.cwd})\nType any command below or tap a quick button.\n`;
    });

    socket.on('secretTermError', (err) => {
      alert(err);
    });

    socket.on('secretTermOutput', (txt) => {
      const out = document.getElementById('stOut');
      out.textContent += txt + '\n';
      out.scrollTop = out.scrollHeight;
    });
  }, 600);
})();
