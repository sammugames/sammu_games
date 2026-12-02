(function() {
  if (window._sammuAudioUnlockerLoaded) return;
  window._sammuAudioUnlockerLoaded = true;

  const OrigAC = window.AudioContext || window.webkitAudioContext;
  if (OrigAC) {
    window._singletonAC = window._singletonAC || new OrigAC();
    // Force all scripts to reuse the single unlocked AudioContext
    const PatchedAC = function() {
      if (window._singletonAC.state === 'suspended') {
        window._singletonAC.resume().catch(() => {});
      }
      return window._singletonAC;
    };
    PatchedAC.prototype = OrigAC.prototype;
    window.AudioContext = PatchedAC;
    if (window.webkitAudioContext) window.webkitAudioContext = PatchedAC;
  }

  function unlockAllAudio() {
    try {
      if (window._singletonAC && window._singletonAC.state === 'suspended') {
        window._singletonAC.resume().then(() => {
          // Play 1-sample silent buffer to unlock iOS/Android hardware mixer
          const buf = window._singletonAC.createBuffer(1, 1, 22050);
          const src = window._singletonAC.createBufferSource();
          src.buffer = buf;
          src.connect(window._singletonAC.destination);
          src.start(0);
          const banner = document.getElementById('sammuAudioUnlockBanner');
          if (banner) banner.remove();
        }).catch(() => {});
      }
      // Also resume any paused <audio> elements that tried to autoplay
      document.querySelectorAll('audio').forEach(a => {
        if (a.dataset.wantPlay === '1' && a.paused) a.play().catch(() => {});
      });
    } catch (e) {}
  }

  ['touchstart', 'touchend', 'click', 'keydown'].forEach(ev => {
    document.addEventListener(ev, unlockAllAudio, { passive: true, capture: true });
  });

  // Show a clean tap-to-unmute pill ONLY if the phone's browser locked audio
  setTimeout(() => {
    if (window._singletonAC && window._singletonAC.state === 'suspended' && !document.getElementById('sammuAudioUnlockBanner')) {
      const b = document.createElement('button');
      b.id = 'sammuAudioUnlockBanner';
      b.textContent = '🔇 Tap here to enable Song & Game Audio 🔊';
      b.style.cssText = 'position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:9999998;background:linear-gradient(90deg,#f59e0b,#ef4444);color:#fff;border:2px solid #fff;border-radius:999px;padding:7px 14px;font-size:12px;font-weight:900;box-shadow:0 4px 18px rgba(0,0,0,0.6);width:auto !important;';
      b.onclick = () => { unlockAllAudio(); b.remove(); };
      document.body.appendChild(b);
    }
  }, 1500);
})();
