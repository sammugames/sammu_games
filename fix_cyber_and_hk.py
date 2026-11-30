import re, time

# 1. Fix parts[0] bug in public/cyber_lab.js so every command executes cleanly
cl_path = 'public/cyber_lab.js'
cl = open(cl_path, encoding='utf-8').read()
cl = cl.replace("const cmd = parts.toLowerCase();", "const cmd = (parts[0] || '').toLowerCase();")
cl = cl.replace("const arg1 = parts || '';", "const arg1 = parts[1] || '';")
open(cl_path, 'w', encoding='utf-8').write(cl)

# 2. Force HK button to tiny 36x36 circle (for Samaksh only) + remove AI Console
vo_path = 'public/visual_overhaul.js'
vo = open(vo_path, encoding='utf-8').read()
hk_override = """
// === FORCE MINI HK CIRCLE & ZERO AI CONSOLE ===
(function() {
  const st = document.createElement('style');
  st.textContent = `
    #aiConsoleBtn, [id*="aiConsole" i] { display: none !important; }
    #hkCreatorBtn, #hkFloatingBtn, .sammu-hk-mini-circle {
      width: 36px !important; height: 36px !important;
      min-width: 36px !important; max-width: 36px !important;
      border-radius: 50% !important; padding: 0 !important;
      font-size: 16px !important; position: fixed !important;
      bottom: 74px !important; right: 10px !important; left: auto !important;
      z-index: 999980 !important; overflow: hidden !important;
    }
  `;
  document.head.appendChild(st);

  function lockHk() {
    const u = (document.getElementById('usernameInput')?.value || window.myUsername || '').trim().toLowerCase();
    document.querySelectorAll('button').forEach(b => {
      const t = (b.textContent || '').trim();
      if (t.includes('AI Console')) { b.remove(); return; }
      if (t === '👑 HK' || t === 'HK' || b.id === 'hkCreatorBtn' || b.id === 'hkFloatingBtn') {
        if (u && u !== 'samaksh') {
          b.style.setProperty('display', 'none', 'important');
        } else {
          if (b.textContent !== '👑') b.textContent = '👑';
          b.style.setProperty('width', '36px', 'important');
          b.style.setProperty('min-width', '36px', 'important');
          b.style.setProperty('max-width', '36px', 'important');
          b.style.setProperty('height', '36px', 'important');
          b.style.setProperty('border-radius', '50%', 'important');
          b.style.setProperty('padding', '0', 'important');
          b.style.setProperty('left', 'auto', 'important');
          b.style.setProperty('right', '10px', 'important');
        }
      }
    });
  }
  lockHk();
  new MutationObserver(lockHk).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
})();
"""
if 'FORCE MINI HK CIRCLE' not in vo:
    open(vo_path, 'w', encoding='utf-8').write(vo + '\n' + hk_override)

# 3. Cache-bust all scripts in index.html
v = str(int(time.time()))
h = open('index.html', encoding='utf-8').read()
for js in ['cyber_lab.js', 'visual_overhaul.js', 'sammu_runner.js', 'sf_mobile.js']:
    h = re.sub(rf'/{js}(\?v=\d+)?', f'/{js}?v={v}', h)
open('index.html', 'w', encoding='utf-8').write(h)
print(f'✅ Fixed Cyber-Lab commands & HK mini-circle (v={v})!')
