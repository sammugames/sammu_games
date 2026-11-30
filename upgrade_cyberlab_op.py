import re, time

op_addon = r"""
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
"""

with open('public/cyber_lab.js', 'a', encoding='utf-8') as f:
    f.write('\n' + op_addon)

v = str(int(time.time()))
h = open('index.html', encoding='utf-8').read()
h = re.sub(r'/cyber_lab\.js(\?v=\d+)?', f'/cyber_lab.js?v={v}', h)
open('index.html', 'w', encoding='utf-8').write(h)
print(f'✅ Cyber-Lab OP++ installed (v={v})!')
