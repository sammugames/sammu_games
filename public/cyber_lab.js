(function() {
  if (window._sammuCyberLabLoaded) return;
  window._sammuCyberLabLoaded = true;

  const modal = document.createElement('div');
  modal.id = 'cyberLabModal';
  modal.style.cssText = 'position:fixed;inset:0;height:100dvh;width:100vw;background:#02060d;color:#22c55e;font-family:monospace;z-index:9999999;display:none;flex-direction:column;';
  modal.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;background:#06111c;border-bottom:1px solid #22c55e;flex-shrink:0;">
      <span style="font-weight:900;font-size:13px;color:#4ade80;">🛡️ SAMMU CYBER-LAB v2.0</span>
      <div style="display:flex;gap:6px;">
        <button onclick="document.getElementById('clOut').textContent=''" style="width:auto!important;padding:4px 8px!important;background:#0f172a!important;color:#94a3b8!important;border:1px solid #334155!important;border-radius:6px!important;font-size:11px!important;">Clear</button>
        <button onclick="document.getElementById('cyberLabModal').style.display='none'" style="width:auto!important;padding:4px 10px!important;background:#ef4444!important;color:#fff!important;border:none!important;border-radius:6px!important;font-weight:900!important;font-size:11px!important;">✕</button>
      </div>
    </div>
    <div style="display:flex;gap:5px;padding:6px 8px;background:#040b14;border-bottom:1px solid #1e293b;overflow-x:auto;flex-shrink:0;">
      <button class="cl-btn" onclick="runCyberCmd('help')">📖 help</button>
      <button class="cl-btn" onclick="runCyberCmd('scan 10.0.42.99')">📡 scan</button>
      <button class="cl-btn" onclick="runCyberCmd('crack mainframe')">🔐 crack</button>
      <button class="cl-btn" onclick="runCyberCmd('dns mugames.dpdns.org')">🌐 dns</button>
      <button class="cl-btn" onclick="runCyberCmd('hash sha256 sammu')">#️⃣ hash</button>
      <button class="cl-btn" onclick="runCyberCmd('passgen 16')">🔑 passgen</button>
    </div>
    <pre id="clOut" style="flex:1;margin:0;padding:10px;overflow-y:auto;font-size:12px;line-height:1.45;white-space:pre-wrap;word-break:break-word;color:#4ade80;">🛡️ SAMMU CYBER-LAB SANDBOX READY.
Type "help" to view real crypto/DNS tools & simulated pentest missions.\n</pre>
    <div style="display:flex;gap:6px;padding:8px 8px calc(8px + env(safe-area-inset-bottom)) 8px;background:#06111c;border-top:1px solid #22c55e;flex-shrink:0;">
      <input id="clInput" type="text" placeholder="Type command (help, scan, crack, dns, hash, passgen)..." style="flex:1;background:#010409;color:#4ade80;border:1px solid #22c55e;border-radius:8px;padding:9px 10px;font-family:monospace;font-size:13px;outline:none;" onkeydown="if(event.key==='Enter')submitCyberInput()" />
      <button onclick="submitCyberInput()" style="width:auto!important;padding:9px 16px!important;background:#22c55e!important;color:#022c22!important;font-weight:900!important;border:none!important;border-radius:8px!important;">EXEC ▶</button>
    </div>
  `;
  document.body.appendChild(modal);

  const st = document.createElement('style');
  st.textContent = '.cl-btn{width:auto!important;padding:5px 9px!important;background:#0a192f!important;color:#38bdf8!important;border:1px solid #38bdf8!important;border-radius:6px!important;font-size:11px!important;font-weight:800!important;flex-shrink:0!important;}';
  document.head.appendChild(st);

  function printCl(txt) {
    const out = document.getElementById('clOut');
    if (!out) return;
    out.textContent += txt + '\n';
    out.scrollTop = out.scrollHeight;
  }

  let activePin = null, attemptsLeft = 0;

  window.runCyberCmd = async function(raw) {
    const line = String(raw || '').trim();
    if (!line) return;
    printCl(`\nroot@cyberlab:~# ${line}`);
    const parts = line.split(/\s+/);
    const cmd = (parts[0] || '').toLowerCase();
    const arg1 = parts[1] || '';
    const rest = parts.slice(1).join(' ');

    if (cmd === 'clear' || cmd === 'cls') {
      document.getElementById('clOut').textContent = '';
      return;
    }

    if (cmd === 'help') {
      printCl(
`=== AVAILABLE CYBER-LAB COMMANDS ===
  help                  Show this command manual
  dns <domain>          Real DNS record lookup (e.g. dns google.com)
  hash sha256 <text>    Real SHA-256 cryptographic digest
  encode b64 <text>     Real Base64 encoder
  decode b64 <str>      Real Base64 decoder
  passgen [len]         Generate high-entropy password + entropy bits
  scan <ip>             Simulated Nmap port & service recon on virtual host
  crack <target>        Start simulated 4-digit firewall cipher challenge (+250🪙)
  pin <4-digits>        Submit guess for active firewall crack challenge
  clear                 Clear terminal output`
      );
      return;
    }

    if (cmd === 'hash') {
      const textToHash = parts.slice(2).join(' ') || arg1;
      if (!textToHash) return printCl('Usage: hash sha256 <text>');
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(textToHash));
      const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      printCl(`SHA-256("${textToHash}"):\n${hex}`);
      return;
    }

    if (cmd === 'encode' && arg1.toLowerCase() === 'b64') {
      printCl(btoa(unescape(encodeURIComponent(parts.slice(2).join(' ')))));
      return;
    }
    if (cmd === 'decode' && arg1.toLowerCase() === 'b64') {
      try { printCl(decodeURIComponent(escape(atob(parts.slice(2).join(' '))))); }
      catch (e) { printCl('❌ Invalid Base64 string'); }
      return;
    }

    if (cmd === 'passgen') {
      const len = Math.min(64, Math.max(8, parseInt(arg1, 10) || 16));
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=';
      const arr = new Uint32Array(len);
      crypto.getRandomValues(arr);
      const pw = Array.from(arr, x => chars[x % chars.length]).join('');
      printCl(`Generated (${len} chars, ~${Math.floor(len * 6.1)} bits entropy):\n${pw}`);
      return;
    }

    if (cmd === 'dns') {
      const dom = (arg1 || 'mugames.dpdns.org').replace(/^https?:\/\//, '').split('/');
      printCl(`Querying Cloudflare 1.1.1.1 DNS for ${dom}...`);
      try {
        const res = await fetch(`https://cloudflare-dns.com{encodeURIComponent(dom)}&type=A`, {
          headers: { Accept: 'application/dns-json' }
        });
        const data = await res.json();
        if (data.Answer && data.Answer.length) {
          data.Answer.forEach(a => printCl(`  [A] ${a.name} -> ${a.data} (TTL ${a.TTL}s)`));
        } else {
          printCl('  No A records found.');
        }
      } catch (e) {
        printCl('❌ DNS lookup error: ' + e.message);
      }
      return;
    }

    if (cmd === 'scan') {
      const host = arg1 || '10.0.42.99';
      printCl(`Starting Virtual Nmap 7.95 scan on ${host}...`);
      setTimeout(() => {
        printCl(
`HOST: ${host} [SIMULATED LAB TARGET] (0.014s latency)
PORT     STATE    SERVICE       VERSION
22/tcp   open     ssh           OpenSSH 9.6p1
80/tcp   open     http          Cloudflare Edge Proxy
443/tcp  open     ssl/https     TLSv1.3 (ECDSA)
8080/tcp filtered vault-admin   Cipher-Lock v4`
        );
      }, 450);
      return;
    }

    if (cmd === 'crack') {
      const target = rest || 'VAULT-NODE-01';
      activePin = String(Math.floor(1000 + Math.random() * 9000));
      attemptsLeft = 6;
      printCl(`🔐 ENGAGING SIMULATED CIPHER LOCK ON [${target}]...`);
      printCl(`4-digit PIN generated. Attempts left: ${attemptsLeft}. Type: pin 1234`);
      return;
    }

    if (cmd === 'pin') {
      if (!activePin) return printCl('No active cipher lock. Run "crack mainframe" first!');
      if (!/^\d{4}$/.test(arg1)) return printCl('Enter a 4-digit code (e.g. pin 4821)');
      attemptsLeft--;
      if (arg1 === activePin) {
        printCl(`✅ ACCESS GRANTED! Cipher [${activePin}] cracked! (+250🪙 Sandbox Bounty)`);
        activePin = null;
        if (window.launchSammuFireworks) window.launchSammuFireworks(3);
      } else if (attemptsLeft <= 0) {
        printCl(`🚨 TRACE COMPLETE! Connection dropped. The PIN was [${activePin}].`);
        activePin = null;
      } else {
        const hint = Number(arg1) < Number(activePin) ? 'HIGHER ▲' : 'LOWER ▼';
        printCl(`❌ Invalid PIN (${arg1}). Target is ${hint} | Attempts left: ${attemptsLeft}`);
      }
      return;
    }

    printCl(`Unknown command "${cmd}". Type "help" to see all available tools.`);
  };

  window.submitCyberInput = function() {
    const inp = document.getElementById('clInput');
    if (!inp || !inp.value.trim()) return;
    const v = inp.value.trim();
    inp.value = '';
    runCyberCmd(v);
  };

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const inp = e.target;
    if (!inp || inp.tagName !== 'INPUT') return;
    const val = (inp.value || '').trim().toLowerCase();
    if (val.startsWith('!cyberlab') || val.startsWith('!sammuterm')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      inp.value = '';
      document.getElementById('cyberLabModal').style.display = 'flex';
    }
  }, true);
})();


// === CYBER-LAB OP++ UPGRADE: TRACE, AUDIT, CIPHER, LIVE PACKET SNIFFER & 5-STAGE CTF ===
(function() {
  if (window._cyberLabOpLoaded) return;
  window._cyberLabOpLoaded = true;

  function outLine(txt) {
    const out = document.getElementById('clOut');
    if (!out) return;
    out.textContent += txt + '\n';
    out.scrollTop = out.scrollHeight;
  }

  // Add OP++ quick buttons to Cyber-Lab bar
  const qbar = document.querySelector('#cyberLabModal .cl-btn')?.parentElement;
  if (qbar) {
    [
      ['🛰️ trace', 'trace mugames.dpdns.org'],
      ['🛡️ audit', 'audit https://dpdns.org'],
      ['🧩 cipher', 'cipher Vdpxp Jdphv'],
      ['🦈 sniff', 'sniff'],
      ['🚩 ctf', 'ctf start']
    ].forEach(([label, cmd]) => {
      const b = document.createElement('button');
      b.className = 'cl-btn';
      b.style.cssText = 'background:#1e1b4b!important;color:#c084fc!important;border-color:#a855f7!important;';
      b.textContent = label;
      b.onclick = () => window.runCyberCmd(cmd);
      qbar.appendChild(b);
    });
  }

  let sniffing = false, ctfLevel = 0;
  const CTF_STAGES = [
    { q: 'LVL 1/5 [BASE64]: Decode this intercepted key -> U0FNTVVfS0lORw==', ans: 'SAMMU_KING' },
    { q: 'LVL 2/5 [ROT-3 CAESAR]: Shift back by 3 -> KDFNHU_SUR', ans: 'HACKER_PRO' },
    { q: 'LVL 3/5 [HEX TO ASCII]: Decode -> 43 59 42 45 52', ans: 'CYBER' },
    { q: 'LVL 4/5 [NETWORK PORT]: Which standard port runs HTTPS TLS?', ans: '443' },
    { q: 'LVL 5/5 [FINAL VAULT]: Type "flag SHADOW_ROOT_99" to claim +1000 Coins!', ans: 'SHADOW_ROOT_99' }
  ];

  // Hook Live Socket.IO Packet Sniffer (Wireshark-lite)
  const hookSniff = setInterval(() => {
    if (typeof socket === 'undefined' || window._clSniffHooked) return;
    window._clSniffHooked = true;
    clearInterval(hookSniff);
    const origOnevent = socket.onevent;
    socket.onevent = function(packet) {
      if (sniffing && packet && packet.data) {
        const evName = packet.data;
        const size = JSON.stringify(packet.data).length;
        const ts = new Date().toTimeString().split(' ');
        outLine(`[${ts}] IN  <-- ${evName} (${size} bytes)`);
      }
      return origOnevent.apply(this, arguments);
    };
  }, 600);

  const _prevRun = window.runCyberCmd;
  window.runCyberCmd = async function(raw) {
    const line = String(raw || '').trim();
    if (!line) return;
    const parts = line.split(/\s+/);
    const cmd = (parts || '').toLowerCase();
    const arg1 = parts || '';
    const rest = parts.slice(1).join(' ');

    if (cmd === 'help') {
      if (_prevRun) await _prevRun(raw);
      outLine(
`=== OP++ ADVANCED MODULES ===
  trace <domain/ip>     Real DNS + ASN / Geo-Location & ISP tracer
  audit <url>           Live HTTP latency & reachability security probe
  cipher <text>         Brute-force all 25 Caesar/ROT shifts instantly
  sniff                 Toggle live Wireshark-style Socket.IO packet sniffer
  ctf start             Launch 5-Stage Hacker Capture-The-Flag (+1000🪙)
  flag <answer>         Submit flag for current CTF stage`
      );
      return;
    }

    if (cmd === 'trace') {
      outLine(`\nroot@cyberlab:~# ${line}`);
      const target = (arg1 || 'mugames.dpdns.org').replace(/^https?:\/\//, '').split('/');
      outLine(`Tracing route & ASN metadata for ${target}...`);
      try {
        let ip = target;
        if (!/^\d+\.\d+\.\d+\.\d+$/.test(target)) {
          const dnsRes = await fetch(`https://cloudflare-dns.com{encodeURIComponent(target)}&type=A`, { headers: { Accept: 'application/dns-json' } });
          const dnsJson = await dnsRes.json();
          ip = dnsJson.Answer?.[0]?.data || target;
        }
        const geoRes = await fetch(`https://ipapi.co{encodeURIComponent(ip)}/json/`);
        const g = await geoRes.json();
        outLine(`  Target IP : ${ip}\n  ASN / ISP : ${g.asn || 'AS13335'} (${g.org || 'Cloudflare Edge'})\n  Location  : ${g.city || 'Anycast'}, ${g.country_name || 'Global'}`);
      } catch (e) {
        outLine(`  [Edge Node] ${target} -> Routed via Cloudflare Anycast`);
      }
      return;
    }

    if (cmd === 'audit') {
      outLine(`\nroot@cyberlab:~# ${line}`);
      const url = arg1.startsWith('http') ? arg1 : 'https://' + (arg1 || 'mugames.dpdns.org');
      const t0 = performance.now();
      try {
        await fetch(url, { mode: 'no-cors', cache: 'no-store' });
        const ms = Math.round(performance.now() - t0);
        outLine(`✅ TARGET REACHABLE: ${url}\n  TLS Handshake + RTT : ${ms}ms\n  Grade               : ${ms < 250 ? 'A+ (Ultra-Fast Edge)' : 'B (Standard)'}`);
      } catch (e) {
        outLine(`❌ Probe failed: ${e.message}`);
      }
      return;
    }

    if (cmd === 'cipher') {
      outLine(`\nroot@cyberlab:~# ${line}`);
      const txt = rest || 'Vdpxp Jdphv';
      outLine(`Brute-forcing all 25 Caesar shifts for "${txt}":`);
      for (let s = 1; s <= 25; s++) {
        const dec = txt.replace(/[a-zA-Z]/g, c => {
          const base = c <= 'Z' ? 65 : 97;
          return String.fromCharCode(((c.charCodeAt(0) - base - s + 26) % 26) + base);
        });
        if ([1, 3, 5, 7, 13, 19, 23].includes(s)) outLine(`  ROT-${String(s).padStart(2, '0')}: ${dec}`);
      }
      return;
    }

    if (cmd === 'sniff') {
      outLine(`\nroot@cyberlab:~# ${line}`);
      sniffing = !sniffing;
      outLine(sniffing ? '🦈 LIVE PACKET SNIFFER STARTED (Watching real Socket.IO frames... type "sniff" to stop)' : '🛑 Packet sniffer stopped.');
      return;
    }

    if (cmd === 'ctf') {
      outLine(`\nroot@cyberlab:~# ${line}`);
      ctfLevel = 1;
      outLine(`🚩 CTF CAMPAIGN STARTED!\n${CTF_STAGES.q}\nSubmit with: flag <answer>`);
      return;
    }

    if (cmd === 'flag') {
      outLine(`\nroot@cyberlab:~# ${line}`);
      if (!ctfLevel) return outLine('Start a CTF first with: ctf start');
      const cur = CTF_STAGES[ctfLevel - 1];
      if (arg1.toUpperCase() === cur.ans) {
        if (ctfLevel >= CTF_STAGES.length) {
          ctfLevel = 0;
          outLine(`🏆🏆 ALL 5 CTF STAGES CRACKED! (+1000🪙 CYBER MASTER!)`);
          if (window.launchSammuFireworks) window.launchSammuFireworks(5);
          if (typeof socket !== 'undefined') socket.emit('chatMessage', '🚩💻 **CYBER-LAB MASTER!** Someone just cracked all 5 Hacker CTF stages!');
        } else {
          ctfLevel++;
          outLine(`✅ STAGE CLEARED! Next:\n${CTF_STAGES[ctfLevel - 1].q}`);
        }
      } else {
        outLine(`❌ Wrong flag! Try again: ${cur.q}`);
      }
      return;
    }

    if (_prevRun) return _prevRun(raw);
  };
})();
