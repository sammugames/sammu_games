import re, time

addon_js = r"""
// === CYBER-LAB NEOFETCH & STORAGE OPTIMIZER ===
(function() {
  if (window._cyberNeoOptLoaded) return;
  window._cyberNeoOptLoaded = true;

  function outLine(txt) {
    const out = document.getElementById('clOut');
    if (!out) return;
    out.textContent += txt + '\n';
    out.scrollTop = out.scrollHeight;
  }

  const qbar = document.querySelector('#cyberLabModal .cl-btn')?.parentElement;
  if (qbar && !Array.from(qbar.children).some(el => el.textContent.includes('neofetch'))) {
    const b1 = document.createElement('button');
    b1.className = 'cl-btn';
    b1.style.cssText = 'background:#0c4a6e!important;color:#38bdf8!important;border:1px solid #38bdf8!important;';
    b1.textContent = '🖥️ neofetch';
    b1.onclick = () => window.runCyberCmd('neofetch');
    qbar.appendChild(b1);

    const b2 = document.createElement('button');
    b2.className = 'cl-btn';
    b2.style.cssText = 'background:#064e3b!important;color:#4ade80!important;border:1px solid #4ade80!important;';
    b2.textContent = '🧹 optimize';
    b2.onclick = () => window.runCyberCmd('optimize');
    qbar.appendChild(b2);
  }

  const _prevRun = window.runCyberCmd;
  window.runCyberCmd = async function(raw) {
    const line = String(raw || '').trim();
    const cmd = line.toLowerCase();

    if (cmd === 'help') {
      if (_prevRun) await _prevRun(raw);
      outLine(
`  neofetch              Display Sammu-OS ASCII banner, Termux & device specs
  optimize              Clean junk temp files, clear caches & free phone storage`
      );
      return;
    }

    if (cmd === 'neofetch') {
      outLine(`\nroot@cyberlab:~# neofetch`);
      try {
        const r = await fetch('/api/cyber-neofetch');
        const d = await r.json();
        const res = `${window.screen.width}x${window.screen.height}`;
        const cores = navigator.hardwareConcurrency || d.cpuCores;
        outLine(
`       /\\         samaksh@sammu-termux
      /  \\        ---------------------
     / /\\ \\       OS: ${d.os}
    / /  \\ \\      Node: ${d.node} | Uptime: ${d.uptimeMins} mins
   / /    \\ \\     CPU Cores: ${cores} | Screen: ${res}
  / / ____ \\ \\    RAM (Node): ${d.ramUsedMB} MB / ${d.ramTotalMB} MB
 /_/        \\_\\   Storage Free: ${d.diskFree} / ${d.diskTotal} (${d.diskPct} used)
                  DJ Library: ${d.songCount} tracks loaded`
        );
      } catch (e) {
        outLine('⚠️ Failed to fetch host telemetry.');
      }
      return;
    }

    if (cmd === 'optimize') {
      outLine(`\nroot@cyberlab:~# optimize`);
      outLine(`⚡ Scanning Termux caches, temp scripts & Git objects...`);
      try {
        const r = await fetch('/api/cyber-optimize', { method: 'POST' });
        const d = await r.json();
        (d.cleaned || []).forEach(step => outLine(`  ✅ ${step}`));
        outLine(`🎉 Optimization Complete! Freed: +${d.freedMB} MB | Free Storage Now: ${d.freeHuman} | Node RAM: ${d.ramMB} MB`);
      } catch (e) {
        outLine('⚠️ Optimizer encountered an error.');
      }
      return;
    }

    if (_prevRun) return _prevRun(raw);
  };
})();
"""

with open('public/cyber_lab.js', 'r', encoding='utf-8') as f:
    src = f.read()

marker = '// === CYBER-LAB NEOFETCH & STORAGE OPTIMIZER ==='
if marker in src:
    src = src.split(marker)

with open('public/cyber_lab.js', 'w', encoding='utf-8') as f:
    f.write(src.rstrip() + '\n\n' + addon_js)

v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    h = f.read()
h = re.sub(r'/cyber_lab\.js(\?v=\d+)?', f'/cyber_lab.js?v={v}', h)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(h)

print(f"✅ Piece 2 Done: Added 🖥️ neofetch & 🧹 optimize to Cyber-Lab (v={v})!")
