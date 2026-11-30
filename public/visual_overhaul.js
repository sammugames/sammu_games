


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
