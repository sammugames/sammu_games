import re, time

# 1. Strip any static AI Console button/div from index.html
h = open('index.html', encoding='utf-8').read()
h = re.sub(r'<(button|div)[^>]*>(?:(?!</\1>).)*?AI\s*Console[\s\S]*?</\1>', '', h, flags=re.I)

# 2. Rewrite public/visual_overhaul.js cleanly (no flickering setInterval style loops!)
vo = open('public/visual_overhaul.js', encoding='utf-8').read()
for marker in ['// Remove AI Console', '// Strictly hide/remove AI Console', '(function(){const st=document.createElement("style");st.textContent="#aiConsoleBtn']:
    if marker in vo:
        vo = vo[:vo.find(marker)]

clean_hk_js = """
// === ROCK-STEADY HK CIRCLE (SAMAKSH ONLY) & ZERO AI CONSOLE ===
(function() {
  if (window._hkNoFlickerInit) return;
  window._hkNoFlickerInit = true;

  const st = document.createElement('style');
  st.id = 'hkNoFlickerCSS';
  st.textContent = `
    #aiConsoleBtn, #aiConsoleModal, [id*="aiConsole" i], [class*="ai-console" i] {
      display: none !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
    .sammu-hk-mini-circle {
      width: 36px !important;
      height: 36px !important;
      min-width: 36px !important;
      max-width: 36px !important;
      border-radius: 50% !important;
      padding: 0 !important;
      margin: 0 !important;
      font-size: 16px !important;
      line-height: 1 !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      position: fixed !important;
      bottom: 72px !important;
      right: 10px !important;
      left: auto !important;
      z-index: 999980 !important;
      background: linear-gradient(135deg, #f59e0b, #9333ea) !important;
      border: 2px solid #fde047 !important;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.55) !important;
      overflow: hidden !important;
    }
  `;
  document.head.appendChild(st);

  function applyOnce(root) {
    const u = (document.getElementById('usernameInput')?.value || window.myUsername || '').trim().toLowerCase();
    const isSamaksh = (u === 'samaksh');

    (root || document).querySelectorAll('button').forEach(btn => {
      if (btn.dataset.sammuCleanDone) return;
      const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();

      if (txt.includes('AI Console')) {
        btn.dataset.sammuCleanDone = '1';
        btn.remove();
        return;
      }

      if (txt === '👑 HK' || txt === 'HK' || btn.id === 'hkCreatorBtn' || btn.id === 'hkFloatingBtn') {
        btn.dataset.sammuCleanDone = '1';
        if (!isSamaksh) {
          btn.style.setProperty('display', 'none', 'important');
        } else {
          btn.textContent = '👑';
          btn.title = 'Host Console (HK)';
          btn.classList.add('sammu-hk-mini-circle');
        }
      }
    });
  }

  applyOnce(document);
  new MutationObserver((muts) => {
    muts.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType === 1) applyOnce(n);
    }));
  }).observe(document.body, { childList: true, subtree: true });
})();
"""

open('public/visual_overhaul.js', 'w', encoding='utf-8').write(vo + '\n' + clean_hk_js)

# 3. Cache-bust visual_overhaul.js in index.html
v = str(int(time.time()))
h = re.sub(r'/visual_overhaul\.js(\?v=\d+)?', f'/visual_overhaul.js?v={v}', h)
open('index.html', 'w', encoding='utf-8').write(h)
print('✅ AI Console removed & HK locked as a non-rendering tiny circle for Samaksh only!')
