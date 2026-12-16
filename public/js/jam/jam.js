(function(){
  if(window._sammuJamModuleLoaded)return;
  window._sammuJamModuleLoaded=true;
  const JAM_MARKUP="<div id=\"music-studio\" style=\"display:none;background:rgba(15,15,24,0.96);border:1px solid rgba(139,92,246,0.5);border-radius:16px;padding:10px;margin-bottom:8px;\">\n            <div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;\">\n                <span style=\"font-size:0.82rem;font-weight:800;color:#c4b5fd;\">🎶 Live Band Jam <span id=\"jam-live-tag\" style=\"color:#fde047;font-size:0.74rem;\"></span></span>\n                <button onclick=\"toggleMusicStudio()\" style=\"width:auto;padding:3px 8px;font-size:0.72rem;background:#ef4444;border-radius:8px;\">✕</button>\n            </div>\n\n            <div style=\"font-size:0.7rem;color:#9ca3af;margin-bottom:3px;font-weight:700;\">🎹 PIANO</div>\n            <div class=\"sv-piano-mount\" aria-label=\"Piano keyboard loading\"></div>\n\n            <div style=\"font-size:0.7rem;color:#fca5a5;margin-bottom:3px;font-weight:700;\">🎸 ELECTRIC GUITAR (Strings & Power Chords)</div>\n            <div style=\"display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-bottom:4px;\">\n                <button ontouchstart=\"triggerNote('guitar',82.41,'🎸 E2')\" onclick=\"triggerNote('guitar',82.41,'🎸 E2')\" style=\"background:#991b1b;padding:10px 2px;border-radius:8px;font-size:0.72rem;\">E2</button>\n                <button ontouchstart=\"triggerNote('guitar',110.00,'🎸 A2')\" onclick=\"triggerNote('guitar',110.00,'🎸 A2')\" style=\"background:#b91c1c;padding:10px 2px;border-radius:8px;font-size:0.72rem;\">A2</button>\n                <button ontouchstart=\"triggerNote('guitar',146.83,'🎸 D3')\" onclick=\"triggerNote('guitar',146.83,'🎸 D3')\" style=\"background:#dc2626;padding:10px 2px;border-radius:8px;font-size:0.72rem;\">D3</button>\n                <button ontouchstart=\"triggerNote('guitar',196.00,'🎸 G3')\" onclick=\"triggerNote('guitar',196.00,'🎸 G3')\" style=\"background:#ef4444;padding:10px 2px;border-radius:8px;font-size:0.72rem;\">G3</button>\n                <button ontouchstart=\"triggerNote('guitar',246.94,'🎸 B3')\" onclick=\"triggerNote('guitar',246.94,'🎸 B3')\" style=\"background:#f87171;color:#000;padding:10px 2px;border-radius:8px;font-size:0.72rem;\">B3</button>\n                <button ontouchstart=\"triggerNote('guitar',329.63,'🎸 E4')\" onclick=\"triggerNote('guitar',329.63,'🎸 E4')\" style=\"background:#fca5a5;color:#000;padding:10px 2px;border-radius:8px;font-size:0.72rem;\">E4</button>\n            </div>\n            <div style=\"display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-bottom:8px;\">\n                <button ontouchstart=\"triggerNote('chord',196.00,'🤘 G5 Chord')\" onclick=\"triggerNote('chord',196.00,'🤘 G5 Chord')\" style=\"background:linear-gradient(135deg,#dc2626,#991b1b);padding:8px 2px;border-radius:8px;font-size:0.72rem;\">🤘 G5</button>\n                <button ontouchstart=\"triggerNote('chord',130.81,'🔥 C5 Chord')\" onclick=\"triggerNote('chord',130.81,'🔥 C5 Chord')\" style=\"background:linear-gradient(135deg,#ea580c,#9a3412);padding:8px 2px;border-radius:8px;font-size:0.72rem;\">🔥 C5</button>\n                <button ontouchstart=\"triggerNote('chord',146.83,'⚡ D5 Chord')\" onclick=\"triggerNote('chord',146.83,'⚡ D5 Chord')\" style=\"background:linear-gradient(135deg,#d97706,#92400e);padding:8px 2px;border-radius:8px;font-size:0.72rem;\">⚡ D5</button>\n                <button ontouchstart=\"triggerNote('chord',164.81,'💥 E5 Chord')\" onclick=\"triggerNote('chord',164.81,'💥 E5 Chord')\" style=\"background:linear-gradient(135deg,#e11d48,#881337);padding:8px 2px;border-radius:8px;font-size:0.72rem;\">💥 E5</button>\n            </div>\n\n            <div style=\"font-size:0.7rem;color:#93c5fd;margin-bottom:3px;font-weight:700;\">🔊 SYNTH BASS</div>\n            <div style=\"display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-bottom:4px;\">\n                <button ontouchstart=\"triggerNote('bass',65.41,'🔊 Bass C')\" onclick=\"triggerNote('bass',65.41,'🔊 Bass C')\" style=\"background:#1e3a8a;padding:8px 2px;border-radius:8px;font-size:0.72rem;\">🔊 C2</button>\n                <button ontouchstart=\"triggerNote('bass',87.31,'🔊 Bass F')\" onclick=\"triggerNote('bass',87.31,'🔊 Bass F')\" style=\"background:#1d4ed8;padding:8px 2px;border-radius:8px;font-size:0.72rem;\">🔊 F2</button>\n                <button ontouchstart=\"triggerNote('bass',98.00,'🔊 Bass G')\" onclick=\"triggerNote('bass',98.00,'🔊 Bass G')\" style=\"background:#2563eb;padding:8px 2px;border-radius:8px;font-size:0.72rem;\">🔊 G2</button>\n                <button ontouchstart=\"triggerNote('bass',110.00,'🔊 Bass A')\" onclick=\"triggerNote('bass',110.00,'🔊 Bass A')\" style=\"background:#3b82f6;padding:8px 2px;border-radius:8px;font-size:0.72rem;\">🔊 A2</button>\n            </div>\n            <div class=\"sv-drum-mount\" aria-label=\"Drum pads loading\"></div>\n        </div>";

(function(){
  if(window._svVisualInstruments)return;window._svVisualInstruments=true;
  function mount(){
    var studio=document.getElementById('music-studio');
    if(!studio)return false;
    var pianoHost=studio.querySelector('.sv-piano-mount');
    var drumHost=studio.querySelector('.sv-drum-mount');
    if(!pianoHost||!drumHost)return false;
    if(!pianoHost.dataset.ready){
      var piano=document.createElement('section');piano.className='sv-piano-stage';
      piano.innerHTML='<div class="sv-instrument-head"><span>🎹 GRAND PIANO · 2 OCTAVES</span><small>Tap keys · shared live</small></div><div class="sv-piano-keys" role="group" aria-label="Two octave piano keyboard"></div><div class="sv-instrument-foot"><span>15 WHITE KEYS</span><span>10 SHARP KEYS</span><span> C4 — C6 </span></div>';
      var keys=piano.querySelector('.sv-piano-keys');
      var white=[['C4',261.63],['D4',293.66],['E4',329.63],['F4',349.23],['G4',392],['A4',440],['B4',493.88],['C5',523.25],['D5',587.33],['E5',659.25],['F5',698.46],['G5',783.99],['A5',880],['B5',987.77],['C6',1046.5]];
      white.forEach(function(n){var b=document.createElement('button');b.type='button';b.className='sv-piano-white';b.textContent=n[0];b.dataset.freq=n[1];b.dataset.label='🎹 '+n[0];b.setAttribute('aria-label','Play '+n[0]);keys.appendChild(b);});
      var blacks=[['C#4',277.18,1],['D#4',311.13,2],['F#4',369.99,4],['G#4',415.3,5],['A#4',466.16,6],['C#5',554.37,8],['D#5',622.25,9],['F#5',739.99,11],['G#5',830.61,12],['A#5',932.33,13]];
      blacks.forEach(function(n){var b=document.createElement('button');b.type='button';b.className='sv-piano-black';b.textContent=n[0];b.dataset.freq=n[1];b.dataset.label='🎹 '+n[0];b.style.left='calc('+(n[2]/15*100)+'% - 2.1%)';b.setAttribute('aria-label','Play '+n[0]);keys.appendChild(b);});
      keys.addEventListener('pointerdown',function(e){var b=e.target.closest('button[data-freq]');if(!b)return;e.preventDefault();if(typeof window.triggerNote==='function')window.triggerNote('piano',Number(b.dataset.freq),b.dataset.label);b.classList.add('is-hit');clearTimeout(b._hitTimer);b._hitTimer=setTimeout(function(){b.classList.remove('is-hit');},150);});
      pianoHost.replaceWith(piano);pianoHost.dataset.ready='1';
    }
    if(!drumHost.dataset.ready){
      var drums=document.createElement('section');drums.className='sv-drum-stage';
      drums.innerHTML='<div class="sv-instrument-head"><span>🥁 NEON DRUM MACHINE</span><small>Tap pads to play · synced in this server</small></div><div class="sv-drum-topline"><span class="sv-drum-live"><i></i> LIVE KIT</span><span class="sv-drum-hint">TOUCH / CLICK</span></div><div class="sv-drum-pads" role="group" aria-label="Four interactive drum pads"></div><div class="sv-instrument-foot"><span>KICK</span><span>SNARE</span><span>HI-HAT</span><span>TOM</span></div>';
      var pads=drums.querySelector('.sv-drum-pads');
      var kit=[{type:'kick',freq:110,label:'🥁 Kick',name:'KICK',icon:'◉',tone:'kick'},{type:'snare',freq:220,label:'👏 Snare',name:'SNARE',icon:'✳',tone:'snare'},{type:'hihat',freq:800,label:'🔔 Hi-Hat',name:'HI-HAT',icon:'〰',tone:'hat'},{type:'tom',freq:165,label:'🪘 Tom',name:'TOM',icon:'◈',tone:'tom'}];
      kit.forEach(function(n){var b=document.createElement('button');b.type='button';b.className='sv-drum-pad sv-drum-'+n.tone;b.dataset.type=n.type;b.dataset.freq=n.freq;b.dataset.label=n.label;b.innerHTML='<span class="sv-drum-pad-icon">'+n.icon+'</span><b>'+n.name+'</b><small>PAD 0'+(kit.indexOf(n)+1)+'</small>';b.setAttribute('aria-label','Play '+n.name);pads.appendChild(b);});
      pads.addEventListener('pointerdown',function(e){var b=e.target.closest('button[data-type]');if(!b)return;e.preventDefault();if(typeof window.triggerNote==='function')window.triggerNote(b.dataset.type,Number(b.dataset.freq),b.dataset.label);b.classList.add('is-hit');clearTimeout(b._hitTimer);b._hitTimer=setTimeout(function(){b.classList.remove('is-hit');},170);});
      drumHost.replaceWith(drums);drumHost.dataset.ready='1';
    }
    return true;
  }
  window.initSammuJamInstruments = mount;
})();
  function synthesizeInstrument(type, freq) {
    const bridge=window.SammuJamBridge;
    if(!bridge || !bridge.isAudioEnabled()) return;
    try {
      const ctx=bridge.getAudioCtx();
                const now = ctx.currentTime;
                if (type === 'piano') {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, now);
                    gain.gain.setValueAtTime(0.25, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.start(now); osc.stop(now + 0.55);
                } else if (type === 'guitar') {
                    const osc = ctx.createOscillator();
                    const filter = ctx.createBiquadFilter();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(freq, now);
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(freq * 6, now);
                    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.65);
                    gain.gain.setValueAtTime(0.24, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
                    osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
                    osc.start(now); osc.stop(now + 0.75);
                } else if (type === 'chord') {
                    [1, 1.498, 2].forEach((ratio, idx) => {
                        const osc = ctx.createOscillator();
                        const filter = ctx.createBiquadFilter();
                        const gain = ctx.createGain();
                        osc.type = 'sawtooth';
                        osc.frequency.setValueAtTime(freq * ratio, now + idx * 0.025);
                        filter.type = 'lowpass';
                        filter.frequency.setValueAtTime(1800, now);
                        filter.frequency.exponentialRampToValueAtTime(350, now + 0.8);
                        gain.gain.setValueAtTime(0.14, now + idx * 0.025);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
                        osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
                        osc.start(now + idx * 0.025); osc.stop(now + 0.85);
                    });
                } else if (type === 'bass') {
                    const osc = ctx.createOscillator();
                    const filter = ctx.createBiquadFilter();
                    const gain = ctx.createGain();
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(freq, now);
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(320, now);
                    gain.gain.setValueAtTime(0.26, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
                    osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
                    osc.start(now); osc.stop(now + 0.45);
                } else if (type === 'kick') {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(140, now);
                    osc.frequency.exponentialRampToValueAtTime(38, now + 0.25);
                    gain.gain.setValueAtTime(0.42, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.start(now); osc.stop(now + 0.28);
                } else if (type === 'snare' || type === 'hihat') {
                    const bufferSize = ctx.sampleRate * (type === 'snare' ? 0.18 : 0.07);
                    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                    const data = buffer.getChannelData(0);
                    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
                    const noise = ctx.createBufferSource();
                    noise.buffer = buffer;
                    const filter = ctx.createBiquadFilter();
                    filter.type = type === 'snare' ? 'bandpass' : 'highpass';
                    filter.frequency.value = type === 'snare' ? 1200 : 6000;
                    const gain = ctx.createGain();
                    gain.gain.setValueAtTime(0.28, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + (type === 'snare' ? 0.18 : 0.07));
                    noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
                    noise.start(now);
                } else if (type === 'tom') {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(200, now);
                    osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
                    gain.gain.setValueAtTime(0.32, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.start(now); osc.stop(now + 0.24);
                }
            } catch (e) {}
        }

  window.triggerNote=function(type,freq,label){
    synthesizeInstrument(type,freq);
    const identity=window.SammuJamBridge.getIdentity();
    window.SammuJamBridge.emitNote({type,freq,label,username:identity.username,avatar:identity.avatar});
  };
  window.SammuJamBridge.onIncomingNote(function(data){
    const identity=window.SammuJamBridge.getIdentity();
    if(data.player!==identity.username) synthesizeInstrument(data.type,data.freq);
    const tag=document.getElementById('jam-live-tag');
    if(tag)tag.textContent='• '+data.player+': '+data.label;
  });

  function loadStyles(){if(document.querySelector('link[data-sammu-jam-css]'))return;const link=document.createElement('link');link.rel='stylesheet';link.href='/css/jam.css?v=1';link.dataset.sammuJamCss='1';document.head.appendChild(link);}
  window.openSammuJamStudio=function(){
    loadStyles();let studio=document.getElementById('music-studio');
    if(!studio){const template=document.createElement('template');template.innerHTML=JAM_MARKUP;studio=template.content.firstElementChild;const slot=document.getElementById('sv-mhub-studio-slot');const chat=document.getElementById('chat-area');if(slot)slot.appendChild(studio);else if(chat&&chat.parentNode)chat.parentNode.insertBefore(studio,chat);else document.body.appendChild(studio);}
    studio.style.display='block';
    if(!studio.querySelector('[data-air-touch-launcher]')){
      const head=studio.querySelector('div[style*="justify-content:space-between"]');
      const button=document.createElement('button');
      button.type='button';button.dataset.airTouchLauncher='1';
      button.textContent='✋ Air Touch';
      button.style.cssText='width:auto;padding:5px 10px;margin-left:8px;border-radius:9px;background:linear-gradient(135deg,#0891b2,#7c3aed);font-size:.72rem;';
      button.addEventListener('click',function(){
        if(window.SammuAirTouch){window.SammuAirTouch.open();return;}
        button.disabled=true;button.textContent='Loading…';
        const script=document.createElement('script');script.src='/js/air-touch/air-touch.js?v=1';
        script.onload=function(){button.disabled=false;button.textContent='✋ Air Touch';if(window.SammuAirTouch)window.SammuAirTouch.open();};
        script.onerror=function(){button.disabled=false;button.textContent='Air Touch unavailable';};
        document.body.appendChild(script);
      });
      if(head)head.insertBefore(button,head.children[1]||null);else studio.insertBefore(button,studio.firstChild);
    }
    if(typeof window.initSammuJamInstruments==='function')window.initSammuJamInstruments();return studio;
  };
})();
