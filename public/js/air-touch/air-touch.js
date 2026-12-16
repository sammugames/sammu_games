(function () {
  'use strict';
  if (window.SammuAirTouch) return;

  const NOTES = [
    ['C4',261.63],['D4',293.66],['E4',329.63],['F4',349.23],
    ['G4',392],['A4',440],['B4',493.88],['C5',523.25],
    ['D5',587.33],['E5',659.25],['F5',698.46],['G5',783.99]
  ];
  const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';

  let overlay, video, canvas, ctx, statusEl, modeEl, handLandmarker;
  let stream, raf = 0, running = false, pinchWasOn = false, lastX = null, lastY = null, shareToggle;\n  let lastSharedAt = 0, socketBound = false;
  let lastSwipeAt = 0, lastFrameAt = 0, mode = 'piano', lastDrawPoint = null;

  function loadScriptStyle() {
    if (!document.querySelector('link[data-sammu-air-touch]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/css/air-touch.css?v=1';
      link.dataset.sammuAirTouch = '1';
      document.head.appendChild(link);
    }
  }

  function setStatus(text) { if (statusEl) statusEl.textContent = text; }

  function buildUI() {
    if (overlay) return;
    loadScriptStyle();
    overlay = document.createElement('section');
    overlay.className = 'sat-overlay';
    overlay.innerHTML = `
      <div class="sat-panel" role="dialog" aria-modal="true" aria-label="Air Touch Studio">
        <header class="sat-head">
          <div><span class="sat-eyebrow">SAMMUVERSE CREATIVE LAB</span><h2>✋ Air Touch Studio</h2><p>Play instruments and draw using hand gestures.</p></div>
          <button class="sat-close" type="button" aria-label="Close Air Touch">×</button>
        </header>
        <div class="sat-controls">
          <label>MODE <select class="sat-mode"><option value="piano">Air Piano</option><option value="guitar">Air Guitar</option><option value="drums">Air Drums</option><option value="draw">Air Draw</option></select></label>
          <label class="sat-share"><input class="sat-share-toggle" type="checkbox"> <span>Share live with this server</span></label><button class="sat-start" type="button">Enable camera</button>
        </div>
        <div class="sat-stage">
          <video class="sat-video" playsinline muted></video>
          <canvas class="sat-canvas"></canvas>
          <div class="sat-guide"><b>Show one hand</b><span>Pinch thumb + index to play or draw</span></div>
        </div>
        <footer class="sat-foot"><span class="sat-status">Camera is off</span><span>Camera stays on this device</span></footer>
      </div>`;
    document.body.appendChild(overlay);
    video = overlay.querySelector('video');
    canvas = overlay.querySelector('canvas');
    ctx = canvas.getContext('2d');
    statusEl = overlay.querySelector('.sat-status');
    modeEl = overlay.querySelector('.sat-mode');\n    shareToggle = overlay.querySelector('.sat-share-toggle');\n    if (shareToggle) shareToggle.addEventListener('change', function(){ setStatus(shareToggle.checked ? 'Live Share enabled for this server' : 'Solo Draw · nothing is shared'); });\n    bindRoomDrawing();
    modeEl.addEventListener('change', () => { mode = modeEl.value; pinchWasOn = false; lastDrawPoint = null; if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height); });
    overlay.querySelector('.sat-close').addEventListener('click', close);
    overlay.querySelector('.sat-start').addEventListener('click', () => running ? stopCamera() : startCamera());
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  }

  async function loadHandTracker() {
    if (handLandmarker) return handLandmarker;
    setStatus('Loading hand tracking model…');
    const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
    const files = await vision.FilesetResolver.forVisionTasks(WASM_URL);
    handLandmarker = await vision.HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
    });
    return handLandmarker;
  }

  async function startCamera() {
    if (running) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('Camera needs HTTPS or localhost.');
      return;
    }
    const startButton = overlay.querySelector('.sat-start');
    startButton.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } }
      });
      video.srcObject = stream;
      await video.play();
      await loadHandTracker();
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      running = true;
      startButton.textContent = 'Stop camera';
      setStatus('Hand tracking active · show your hand');
      lastFrameAt = 0;
      raf = requestAnimationFrame(trackFrame);
    } catch (error) {
      stopCamera();
      setStatus(error && error.name === 'NotAllowedError' ? 'Camera permission was denied.' : 'Could not start camera: ' + (error.message || 'unknown error'));
    } finally {
      startButton.disabled = false;
    }
  }

  function bindRoomDrawing() {
    if (socketBound || typeof socket === 'undefined' || !socket || typeof socket.on !== 'function') return;
    socketBound = true;
    socket.on('airDrawStroke', function(data) {
      if (!running || mode !== 'draw' || !data || data._serverId !== window.selectedServerId) return;
      drawSegment(data.x1, data.y1, data.x2, data.y2, data.color || '#fbbf24', data.width || 0.009);
    });
  }

  function drawSegment(x1, y1, x2, y2, color, width) {
    if (!ctx || !canvas) return;
    ctx.beginPath();
    ctx.moveTo(x1 * canvas.width, y1 * canvas.height);
    ctx.lineTo(x2 * canvas.width, y2 * canvas.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, width * canvas.width);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function playNote(x) {
    const index = Math.max(0, Math.min(NOTES.length - 1, Math.floor(x * NOTES.length)));
    const note = NOTES[index];
    if (typeof window.triggerNote === 'function') window.triggerNote('piano', note[1], '✋ ' + note[0]);
    else if (typeof window.playMusicNote === 'function') window.playMusicNote('piano', note[1], '✋ ' + note[0]);
  }

  function trackFrame(now) {
    if (!running || !handLandmarker) return;
    if (video.readyState >= 2 && now - lastFrameAt >= 33) {
      lastFrameAt = now;
      const result = handLandmarker.detectForVideo(video, now);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const landmarks = result.landmarks && result.landmarks[0];
      if (landmarks) processHand(landmarks, now);
      else {
        pinchWasOn = false;
        lastX = lastY = null;
        lastDrawPoint = null;
        setStatus('Show one hand inside the frame');
      }
    }
    raf = requestAnimationFrame(trackFrame);
  }

  function processHand(points, now) {
    const tip = points[8], thumb = points[4], palm = points[0];
    const pinch = distance(tip, thumb) < 0.055;
    const x = 1 - tip.x;
    const y = tip.y;
    const px = x * canvas.width, py = y * canvas.height;
    ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fillStyle = pinch ? '#fbbf24' : '#67e8f9'; ctx.fill();

    if (mode === 'draw') {
      if (pinch) {
        if (lastDrawPoint) {
          ctx.beginPath(); ctx.moveTo(lastDrawPoint.x, lastDrawPoint.y); ctx.lineTo(px, py);
          ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
        }
        lastDrawPoint = { x: px, y: py };
      } else lastDrawPoint = null;
      setStatus(pinch ? ((shareToggle && shareToggle.checked) ? 'Drawing · sharing live with this server' : 'Drawing · Solo mode') : 'Pinch thumb + index to draw');
    } else if (mode === 'piano') {
      if (pinch && !pinchWasOn) playNote(x);
      setStatus(pinch ? 'Playing · move left or right for notes' : 'Pinch thumb + index to play a note');
    } else if (mode === 'guitar') {
      if (lastY !== null && Math.abs(y - lastY) > 0.12 && now - lastSwipeAt > 220) {
        lastSwipeAt = now;
        const freq = NOTES[Math.max(0, Math.min(NOTES.length - 1, Math.floor(x * NOTES.length)))][1];
        if (typeof window.triggerNote === 'function') window.triggerNote('guitar', freq, '✋ Air strum');
      }
      setStatus('Swipe your index finger up or down to strum');
    } else if (mode === 'drums') {
      const curled = [8,12,16,20].every(i => distance(points[i], palm) < 0.19);
      if (curled && !pinchWasOn) {
        if (typeof window.triggerNote === 'function') window.triggerNote('kick', 110, '✋ Air kick');
      }
      setStatus('Make a fist to hit the kick drum');
      pinchWasOn = curled;
      lastX = x; lastY = y;
      return;
    }
    pinchWasOn = pinch;
    lastX = x; lastY = y;
  }

  function stopCamera() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    if (video) { video.pause(); video.srcObject = null; }
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
    pinchWasOn = false; lastX = lastY = null; lastDrawPoint = null;
    if (overlay) {
      const button = overlay.querySelector('.sat-start');
      if (button) button.textContent = 'Enable camera';
    }
    setStatus('Camera is off');
  }

  function close() {
    stopCamera();
    if (overlay) overlay.remove();
    overlay = video = canvas = ctx = statusEl = modeEl = null;
  }

  window.SammuAirTouch = { open: function () { buildUI(); overlay.hidden = false; }, close: close, stop: stopCamera };
})();