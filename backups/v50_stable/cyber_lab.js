(function() {
  if (window._sammuCyberLabV32) return;
  window._sammuCyberLabV32 = true;

  // 1. Fullscreen 5-Second Matrix Rain Takeover (usable from !cyberlab OR room-wide !cmatrix in chat!)
  let matrixTimer = null, matrixAutoStop = null;
  window.triggerMatrixRain = function(durationMs, triggeredBy) {
    let ov = document.getElementById('cmatrixOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'cmatrixOverlay';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:99999999;display:none;pointer-events:none;';
      ov.innerHTML =
        '<canvas id="cmatrixCanvas" style="width:100%;height:100%;display:block;"></canvas>' +
        '<div id="cmatrixBanner" style="position:fixed;top:16px;left:50%;transform:translateX(-50%);background:rgba(2,6,23,0.9);border:2px solid #00ff41;color:#00ff41;padding:7px 16px;border-radius:999px;font-family:monospace;font-weight:900;font-size:13px;box-shadow:0 0 20px #00ff41;white-space:nowrap;"></div>' +
        '<button id="cmatrixExitBtn" style="position:fixed;top:14px;right:12px;pointer-events:auto;width:auto!important;padding:6px 12px!important;background:#ef4444!important;color:#fff!important;border:1px solid #fff!important;border-radius:8px!important;font-weight:900!important;font-size:12px!important;">✕</button>';
      document.body.appendChild(ov);
      document.getElementById('cmatrixExitBtn').onclick = () => window.stopMatrixRain();
    }
    const c = document.getElementById('cmatrixCanvas');
    const banner = document.getElementById('cmatrixBanner');
    banner.textContent = triggeredBy ? `🟩 MATRIX OVERRIDE BY ${triggeredBy.toUpperCase()}` : '🟩 MATRIX DIGITAL RAIN';
    ov.style.display = 'block';
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    const ctx = c.getContext('2d');
    const chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF#$%&@';
    const fontSize = 15;
    const cols = Math.floor(c.width / fontSize);
    const drops = Array(cols).fill(1);
    if (matrixTimer) clearInterval(matrixTimer);
    if (matrixAutoStop) clearTimeout(matrixAutoStop);
    matrixTimer = setInterval(() => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.07)';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00ff41';
      ctx.font = fontSize + 'px monospace';
      for (let i = 0; i < drops.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(ch, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > c.height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    }, 40);
    if (durationMs > 0) {
      matrixAutoStop = setTimeout(() => window.stopMatrixRain(), durationMs);
    }
  };

  window.stopMatrixRain = function() {
    if (matrixTimer) clearInterval(matrixTimer);
    if (matrixAutoStop) clearTimeout(matrixAutoStop);
    const ov = document.getElementById('cmatrixOverlay');
    if (ov) ov.style.display = 'none';
  };

  // 2. Cyber-Lab Modal UI
  const modal = document.createElement('div');
  modal.id = 'cyberLabModal';
  modal.style.cssText = 'position:fixed;inset:0;height:100dvh;width:100vw;background:#02060d;color:#22c55e;font-family:monospace;z-index:9999998;display:none;flex-direction:column;';
  modal.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#06111c;border-bottom:1px solid #22c55e;flex-shrink:0;">' +
      '<span style="font-weight:900;font-size:13px;color:#4ade80;">🛡️ SAMMU CYBER-LAB v3.3</span>' +
      '<div style="display:flex;gap:6px;">' +
        '<button id="clClearBtn" style="width:auto!important;padding:4px 8px!important;background:#0f172a!important;color:#94a3b8!important;border:1px solid #334155!important;border-radius:6px!important;font-size:11px!important;">Clear</button>' +
        '<button id="clCloseBtn" style="width:auto!important;padding:4px 10px!important;background:#ef4444!important;color:#fff!important;border:none!important;border-radius:6px!important;font-weight:900!important;font-size:11px!important;">✕</button>' +
      '</div>' +
    '</div>' +
    '<div id="clQuickBar" style="display:flex;gap:5px;padding:6px 8px;background:#040b14;border-bottom:1px solid #1e293b;overflow-x:auto;flex-shrink:0;"></div>' +
    '<pre id="clOut" style="flex:1;margin:0;padding:10px;overflow-y:auto;font-size:12px;line-height:1.45;white-space:pre-wrap;word-break:break-word;color:#4ade80;">🛡️ SAMMU CYBER-LAB v3.3 READY.\nTap any tool above or type "help" / "cmatrix" below.\n</pre>' +
    '<div style="display:flex;gap:6px;padding:8px 8px calc(8px + env(safe-area-inset-bottom)) 8px;background:#06111c;border-top:1px solid #22c55e;flex-shrink:0;">' +
      '<input id="clInput" type="text" placeholder="Type help, cmatrix, subdomains, whois, trace, sniff..." style="flex:1;background:#010409;color:#4ade80;border:1px solid #22c55e;border-radius:8px;padding:9px 10px;font-family:monospace;font-size:13px;outline:none;" />' +
      '<button id="clExecBtn" style="width:auto!important;padding:9px 16px!important;background:#22c55e!important;color:#022c22!important;font-weight:900!important;border:none!important;border-radius:8px!important;">EXEC ▶</button>' +
    '</div>';
  document.body.appendChild(modal);

  const qbar = document.getElementById('clQuickBar');
  [
    ['📖 help', 'help'],
    ['🟩 cmatrix', 'cmatrix'],
    ['🌐 subdomains', 'subdomains dpdns.org'],
    ['📋 whois', 'whois google.com'],
    ['🛰️ trace', 'trace mugames.dpdns.org'],
    ['🦈 sniff', 'sniff'],
    ['#️⃣ hash', 'hash sammu_pro'],
    ['🧩 cipher', 'cipher Vdpxp Jdphv'],
    ['🚩 ctf', 'ctf']
  ].forEach(([label, cmd]) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'width:auto!important;padding:5px 9px!important;background:#0a192f!important;color:#38bdf8!important;border:1px solid #38bdf8!important;border-radius:6px!important;font-size:11px!important;font-weight:800!important;flex-shrink:0!important;';
    b.onclick = () => window.runCyberCmd(cmd);
    qbar.appendChild(b);
  });

  function outLine(txt) {
    const out = document.getElementById('clOut');
    if (!out) return;
    out.textContent += txt + '\n';
    out.scrollTop = out.scrollHeight;
  }

  document.getElementById('clClearBtn').onclick = () => { document.getElementById('clOut').textContent = ''; };
  document.getElementById('clCloseBtn').onclick = () => { modal.style.display = 'none'; };

  let sniffing = false, ctfStage = 0;
  const CTF = [
    { q: 'LVL 1/4 [BASE64]: Decode -> U0FNTVVfS0lORw==', a: 'SAMMU_KING' },
    { q: 'LVL 2/4 [ROT-3]: Shift back 3 -> KDFNHU_SUR', a: 'HACKER_PRO' },
    { q: 'LVL 3/4 [HEX]: Decode -> 43 59 42 45 52', a: 'CYBER' },
    { q: 'LVL 4/4 [VAULT]: Type "flag ROOT_ACCESS_99" to win!', a: 'ROOT_ACCESS_99' }
  ];

  const bindSock = setInterval(() => {
    if (typeof socket === 'undefined' || window._clSockBound) return;
    window._clSockBound = true;
    clearInterval(bindSock);

    // Room-wide 5-second Matrix Rain event
    socket.on('roomCmatrixRain', (d) => {
      window.triggerMatrixRain(5000, (d && d.user) || 'Hacker');
    });

    // Live Socket.IO Packet Sniffer
    const origOnevent = socket.onevent;
    socket.onevent = function(pkt) {
      if (sniffing && pkt && pkt.data) {
        const ts = new Date().toTimeString().split(' ');
        outLine(`[${ts}] PKT <-- ${pkt.data} (${JSON.stringify(pkt.data).length}B)`);
      }
      return origOnevent.apply(this, arguments);
    };
  }, 500);

  window.runCyberCmd = async function(raw) {
    const line = String(raw || '').trim();
    if (!line) return;
    const parts = line.split(/\s+/);
    const cmd = (parts || '').toLowerCase();
    const arg1 = parts || '';
    const rest = parts.slice(1).join(' ');

    if (cmd === 'clear' || cmd === 'cls') {
      document.getElementById('clOut').textContent = '';
      return;
    }

    if (cmd === 'cmatrix' || cmd === 'matrix') {
      window.triggerMatrixRain(0, '');
      return;
    }

    outLine(`\nroot@cyberlab:~# ${line}`);

    if (cmd === 'help') {
      outLine(
`=== REAL OSINT & SECURITY RECON TOOLS ===
  cmatrix               Full-screen Matrix digital rain (or !cmatrix in chat for 5s room-wide!)
  subdomains <domain>   Real SSL Certificate Transparency subdomain finder
  whois <domain>        Real RDAP domain registrar, creation & expiry lookup
  trace <domain/ip>     Real DNS A/NS records + ASN / ISP / Geo-Location
  jwt <token>           Decode real JWT header & payload claims
  hash <text>           Real SHA-256 + SHA-1 cryptographic hashes
  encode <text>         Real Base64 encoder  |  decode <b64> : decoder
  cipher <text>         Brute-force Caesar / ROT shifts
  sniff                 Toggle live Socket.IO network packet sniffer
  ctf                   Start 4-stage Hacker CTF challenge (flag <ans>)`
      );
      return;
    }

    if (cmd === 'subdomains') {
      const dom = (arg1 || 'dpdns.org').replace(/^https?:\/\//, '').split('/');
      outLine(`Querying crt.sh Certificate Transparency logs for *.${dom}...`);
      try {
        const r = await fetch(`https://crt.sh{encodeURIComponent(dom)}&output=json`);
        const rows = await r.json();
        const subs = [...new Set(rows.map(x => (x.name_value || '').split('\n')).flat().filter(s => s && !s.startsWith('*')))].slice(0, 15);
        outLine(subs.length ? `Found ${subs.length} live subdomains:\n  ` + subs.join('\n  ') : 'No public CT subdomains found.');
      } catch (e) {
        outLine('❌ crt.sh query error: ' + e.message);
      }
      return;
    }

    if (cmd === 'whois') {
      const dom = (arg1 || 'google.com').replace(/^https?:\/\//, '').split('/');
      outLine(`Fetching RDAP WHOIS record for ${dom}...`);
      try {
        const r = await fetch(`https://rdap.org{encodeURIComponent(dom)}`);
        const d = await r.json();
        const events = (d.events || []).map(ev => `${ev.eventAction}: ${ev.eventDate}`).join('\n  ');
        const ns = (d.nameservers || []).map(n => n.ldhName).join(', ');
        outLine(`Domain: ${d.ldhName || dom}\n  Status: ${(d.status || []).join(', ')}\n  Nameservers: ${ns || 'N/A'}\n  ${events}`);
      } catch (e) {
        outLine('❌ RDAP lookup failed for ' + dom);
      }
      return;
    }

    if (cmd === 'trace') {
      const dom = (arg1 || 'mugames.dpdns.org').replace(/^https?:\/\//, '').split('/');
      outLine(`Resolving DNS & ASN routing for ${dom}...`);
      try {
        const dnsR = await fetch(`https://cloudflare-dns.com{encodeURIComponent(dom)}&type=A`, { headers: { Accept: 'application/dns-json' } });
        const dnsJ = await dnsR.json();
        const ips = (dnsJ.Answer || []).filter(a => a.type === 1).map(a => a.data);
        outLine(`  A Records: ${ips.join(', ') || 'None'}`);
        if (ips) {
          const geo = await (await fetch(`https://ipapi.co{ips}/json/`)).json();
          outLine(`  ASN / ISP: ${geo.asn || 'AS13335'} (${geo.org || 'Cloudflare'})\n  Location : ${geo.city || 'Anycast'}, ${geo.country_name || 'Global'}`);
        }
      } catch (e) {
        outLine('❌ Trace error: ' + e.message);
      }
      return;
    }

    if (cmd === 'jwt') {
      try {
        const segs = arg1.split('.');
        const hdr = JSON.parse(atob(segs.replace(/-/g, '+').replace(/_/g, '/')));
        const pay = JSON.parse(atob(segs.replace(/-/g, '+').replace(/_/g, '/')));
        outLine('JWT HEADER:\n' + JSON.stringify(hdr, null, 2) + '\nJWT PAYLOAD:\n' + JSON.stringify(pay, null, 2));
      } catch (e) {
        outLine('❌ Invalid JWT format (expected header.payload.sig)');
      }
      return;
    }

    if (cmd === 'hash') {
      if (!rest) return outLine('Usage: hash <text>');
      const enc = new TextEncoder().encode(rest);
      const s256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc))).map(b => b.toString(16).padStart(2, '0')).join('');
      const s1 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', enc))).map(b => b.toString(16).padStart(2, '0')).join('');
      outLine(`SHA-256: ${s256}\nSHA-1  : ${s1}`);
      return;
    }

    if (cmd === 'encode') { outLine(btoa(unescape(encodeURIComponent(rest)))); return; }
    if (cmd === 'decode') { try { outLine(decodeURIComponent(escape(atob(rest)))); } catch (e) { outLine('❌ Invalid Base64'); } return; }

    if (cmd === 'cipher') {
      const txt = rest || 'Vdpxp Jdphv';
      [1, 3, 5, 7, 13, 19, 23][1, 3, 5, 7, 13, 23].forEach(s => {
        const dec = txt.replace(/[a-zA-Z]/g, c => {
          const base = c <= 'Z' ? 65 : 97;
          return String.fromCharCode(((c.charCodeAt(0) - base - s + 26) % 26) + base);
        });
        outLine(`  ROT-${String(s).padStart(2, '0')}: ${dec}`);
      });
      return;
    }

    if (cmd === 'sniff') {
      sniffing = !sniffing;
      outLine(sniffing ? '🦈 LIVE PACKET SNIFFER ON (watching Socket.IO traffic...)' : '🛑 Packet sniffer stopped.');
      return;
    }

    if (cmd === 'ctf') {
      ctfStage = 1;
      outLine(`🚩 HACKER CTF STARTED!\n${CTF.q}\nSubmit answer with: flag <answer>`);
      return;
    }

    if (cmd === 'flag') {
      if (!ctfStage) return outLine('Type "ctf" first to start!');
      const cur = CTF[ctfStage - 1];
      if (arg1.toUpperCase() === cur.a) {
        if (ctfStage >= CTF.length) {
          ctfStage = 0;
          outLine('🏆 ALL 4 CTF STAGES CRACKED! CYBER MASTER!');
          if (window.launchSammuFireworks) window.launchSammuFireworks(4);
        } else {
          ctfStage++;
          outLine(`✅ CLEARED! Next:\n${CTF[ctfStage - 1].q}`);
        }
      } else {
        outLine(`❌ Incorrect! ${cur.q}`);
      }
      return;
    }

    outLine(`Unknown command "${cmd}". Type "help".`);
  };

  function submitBox() {
    const inp = document.getElementById('clInput');
    if (!inp || !inp.value.trim()) return;
    const v = inp.value.trim();
    inp.value = '';
    window.runCyberCmd(v);
  }
  document.getElementById('clExecBtn').onclick = submitBox;
  document.getElementById('clInput').onkeydown = (e) => { if (e.key === 'Enter') submitBox(); };

  // Chat command interceptor for !cyberlab AND room-wide 5-second !cmatrix
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const inp = e.target;
    if (!inp || inp.tagName !== 'INPUT' || inp.id === 'clInput') return;
    const val = (inp.value || '').trim().toLowerCase();
    if (val === '!cyberlab' || val.startsWith('!cyberlab ')) {
      e.preventDefault(); e.stopImmediatePropagation();
      inp.value = '';
      modal.style.display = 'flex';
    } else if (val === '!cmatrix') {
      e.preventDefault(); e.stopImmediatePropagation();
      inp.value = '';
      if (typeof socket !== 'undefined') socket.emit('triggerRoomCmatrix');
      else window.triggerMatrixRain(5000, 'You');
    }
  }, true);
})();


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
