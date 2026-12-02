(function() {
  if (window._sammuCleanMasterLoaded) return;
  window._sammuCleanMasterLoaded = true;

    const LIST = [
    { id: 'btnG28', label: '28. 🔐 Cyber Vault 1v1', cmd: '!vault' },
    { id: 'btnG29', label: '29. 🎯 5-Emoji Race (Top 3)', cmd: '!emojiseq' },
    { id: 'btnG30', label: '30. 🌸 Guess Anime Emojis', cmd: '!animeguess' },
    { id: 'btnG31', label: '31. 🏏 Super Over Cricket', cmd: '!cricket' },
    { id: 'btnG32', label: '32. 🐉 Dragon Egg Hatch', cmd: '!dragon' },
    { id: 'btnG33', label: '33. 🔫 Nerf Roulette', cmd: '!russian' },
    { id: 'btnG34', label: '34. 🛸 Alien UFO Shield', cmd: '!ufoshield' },
    { id: 'btnG35', label: '35. 🥷 Ninja Shuriken Hunt', cmd: '!ninjacatch' },
    { id: 'btnG36', label: '36. 🎨 Color Flash Tap', cmd: '!colorflash' },
    { id: 'btnG37', label: '37. 🎰 Mega Dragon Slots', cmd: '!slots2' },
    { id: 'btnG38', label: '38. 🎡 Chaos Spin Wheel', cmd: '!wheel' },
    { id: 'btnG39', label: '39. 🧠 Memory Sequence', cmd: '!memseq' },
    { id: 'btnG40', label: '40. 🎲 Lucky 1-100 (Top 3)', cmd: '!lucky100' },
    { id: 'btnG41', label: '41. 🐍 Viper Box Choice', cmd: '!viperbox' },
    { id: 'btnG42', label: '42. 🧨 Minesweeper 3x3', cmd: '!mines9' },
    { id: 'btnG43', label: '43. ⚡ Typing Speed Sprint', cmd: '!typesprint' },
    { id: 'btnG44', label: '44. 🪙 Coin Flip Bet', cmd: '!flipcoin' },
    { id: 'btnG45', label: '45. 💰 Split or Steal 1v1', cmd: '!splitorsteal' },
    { id: 'btnG46', label: '46. 🔨 Secret Coin Auction', cmd: '!auction' },
    { id: 'btnG47', label: '47. 🛑 Red Light Green Light', cmd: '!squidlight' },
    { id: 'btnG48', label: '48. 🔫 Sabotage Bluff 1v1', cmd: '!sabotage' },
    { id: 'btnG49', label: '49. 🎲 Liars Dice Table', cmd: '!liarsdice' },
    { id: 'btnG50', label: '50. ☣️ Virus Handshake', cmd: '!virus' }
  ];

  setInterval(function() {
    const ov = document.getElementById('srvBrowserOverlay'), onB = ov && ov.style.display !== 'none';
    ['sammuAfkToggleBtn', 'sammuVoteKickPillBtn'].forEach(id => { const el = document.getElementById(id); if (el) el.style.setProperty('display', onB ? 'none' : 'inline-flex', 'important'); });
    document.querySelectorAll('button').forEach(b => { if (/Zombie Outbreak|Dragon Raid|Bank Heist|Bluff Master|Castaway Island|Courtroom Chaos/i.test(b.textContent || '')) b.remove(); });
    const anc = Array.from(document.querySelectorAll('button')).find(b => /27\.\s*💣\s*Bomb Royale|24\.\s*🏀\s*Hoop Shootout/i.test(b.textContent || ''));
    if (anc && anc.parentElement) [...LIST].reverse().forEach(g => {
      if (!document.getElementById(g.id)) {
        const nb = anc.cloneNode(true); nb.id = g.id; nb.removeAttribute('onclick'); nb.textContent = g.label;
        nb.onclick = () => { if (typeof socket !== 'undefined') socket.emit('chatMessage', g.cmd); };
        anc.parentElement.insertBefore(nb, anc.nextSibling);
      }
    });
    document.querySelectorAll('[id*="hostPanel"], [id*="HostPanel"], #hostControls, .host-panel').forEach(el => {
      if (window._isVerifiedCreatorDevice) el.style.removeProperty('display'); else el.style.setProperty('display', 'none', 'important');
    });
  }, 700);
  let vDig = '', vHist = [];
  const ws = setInterval(function() {
    if (typeof socket === 'undefined' || window._pyArcMasterBound) return;
    window._pyArcMasterBound = true; clearInterval(ws);
    const dev = localStorage.getItem('sammu_dev_uid') || '';
    if (dev) socket.emit('registerCreatorDevice', dev);
    socket.on('creatorDeviceStatus', ok => { window._isVerifiedCreatorDevice = Boolean(ok); });
    socket.on('initRole', d => { if (d && d.isHost) window._isVerifiedCreatorDevice = true; });
    socket.on('afkStateSync', afk => { const b = document.getElementById('sammuAfkToggleBtn'); if (b) { b.textContent = afk ? '😴 AFK' : '⚔️ Ready'; b.style.setProperty('border-color', afk ? '#f59e0b' : '#22c55e', 'important'); } });
    socket.on('roomPlayersKickList', list => {
      const m = document.getElementById('pyArcadeModal'), t = document.getElementById('pyArcTitle'), b = document.getElementById('pyArcBody');
      m.style.display = 'block'; t.textContent = '🦵 SELECT PLAYER TO KICK';
      b.innerHTML = (!list || !list.length) ? '<div style="font-size:12px;color:#94a3b8;">No other players!</div>' : '<div id="vkG" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"></div>';
      const g = document.getElementById('vkG');
      if (g) list.forEach(p => { const btn = document.createElement('button'); btn.style.cssText = 'width:100%!important;padding:9px!important;background:#1e293b!important;border:1px solid #ef4444!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;'; btn.textContent = '🦵 ' + p.username; btn.onclick = () => { m.style.display = 'none'; socket.emit('startVoteKick', p.id); }; g.appendChild(btn); });
    });
    socket.on('voteKickSync', d => {
      if (d._serverId && window.selectedServerId && d._serverId !== window.selectedServerId) return;
      const m = document.getElementById('pyArcadeModal'), t = document.getElementById('pyArcTitle'), b = document.getElementById('pyArcBody');
      m.style.display = 'block'; t.textContent = '🦵 VOTE KICK: ' + d.targetName;
      b.innerHTML = '<div style="font-size:12px;color:#fde047;margin-bottom:8px;">Votes: <b>' + d.votes + '/' + d.needed + '</b></div><button onclick="socket.emit(\'castVoteKick\');this.disabled=true;" style="width:100%!important;padding:12px!important;background:#dc2626!important;border:none!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">🦵 YES KICK</button>';
    });
    socket.on('voteKickEnd', () => { document.getElementById('pyArcadeModal').style.display = 'none'; });
    socket.on('pyArcadeEnd', () => { document.getElementById('pyArcadeModal').style.display = 'none'; vDig = ''; vHist = []; });
    socket.on('pyArcadeSync', d => {
      if (d._serverId && window.selectedServerId && d._serverId !== window.selectedServerId) return;
      const m = document.getElementById('pyArcadeModal'), t = document.getElementById('pyArcTitle'), b = document.getElementById('pyArcBody');
      m.style.display = 'block';
      if (d.type === 'cricket') { t.textContent = '🏏 CRICKET (' + d.ball + ')'; b.innerHTML = ['6','4','defend'].map(s => '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'cricketShot\',value:\'' + s + '\'});document.getElementById(\'pyArcadeModal\').style.display=\'none\';" style="width:31%!important;margin:1%!important;padding:10px!important;background:#0284c7!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">' + s.toUpperCase() + '</button>').join(''); }
      else if (d.type === 'hatch') { t.textContent = '🐉 DRAGON EGG'; b.innerHTML = '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'hatchEgg\'});this.disabled=true;" style="width:100%!important;padding:14px!important;background:#ec4899!important;border:none!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">🥚 TAP TO HATCH!</button>'; }
      else if (d.type === 'roulette') { t.textContent = '🔫 ROULETTE (' + d.chamber + '/6)'; b.innerHTML = '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'pullTrigger\'})" style="width:100%!important;padding:14px!important;background:#dc2626!important;border:none!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">🔫 PULL TRIGGER (+80🪙)</button>'; }
      else if (d.type === 'ufoshield') { t.textContent = '🛸 UFO LASER'; b.innerHTML = ['LEFT','CENTER','RIGHT'].map(dir => '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'ufoPick\',value:\'' + dir + '\'});document.getElementById(\'pyArcadeModal\').style.display=\'none\';" style="width:31%!important;margin:1%!important;padding:12px 2px!important;background:#0284c7!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🛡️ ' + dir + '</button>').join(''); }
      else if (d.type === 'ninjacatch') { t.textContent = '🥷 NINJA CRATES'; b.innerHTML = new Array(1,2,3,4).map(n => '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'ninjaPick\',value:' + n + '});document.getElementById(\'pyArcadeModal\').style.display=\'none\';" style="width:47%!important;margin:1%!important;padding:12px!important;background:#4c1d95!important;border:1px solid #fff!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">📦 #' + n + '</button>').join(''); }
            else if (d.type === 'viperbox') {
        t.textContent = '🐍 VIPER BOX (3 Gems, 1 Cobra!)';
        b.innerHTML = [1,2,3,4].map(n => '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'viperPick\',value:' + n + '});document.getElementById(\'pyArcadeModal\').style.display=\'none\';" style="width:47%!important;margin:1%!important;padding:12px!important;background:#14532d!important;border:1.5px solid #4ade80!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🎁 Box #' + n + '</button>').join('');
      } else if (d.type === 'mines9') {
        t.textContent = '🧨 MINESWEEPER 3x3 (+40🪙/Safe)';
        const op = d.opened || [];
        b.innerHTML = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">' + [0,1,2,3,4,5,6,7,8].map(i => {
          const done = op.includes(i);
          return '<button ' + (done ? 'disabled' : '') + ' onclick="socket.emit(\'pyArcadeTap\',{action:\'minePick\',value:' + i + '})" style="width:100%!important;padding:11px!important;background:' + (done ? '#065f46' : '#1e293b') + '!important;border:1px solid #38bdf8!important;border-radius:8px!important;color:#fff!important;font-weight:900!important;">' + (done ? '🍀' : ('#' + (i+1))) + '</button>';
        }).join('') + '</div>';
      }
            else if (d.type === 'splitorsteal') {
        t.textContent = '💰 SPLIT OR STEAL (300🪙 POT)';
        b.innerHTML = '<div style="font-size:11px;color:#fde047;margin-bottom:8px;">' + d.pA + ' vs ' + d.pB + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;"><button onclick="socket.emit(\'pyArcadeTap\',{action:\'sosPick\',value:\'SPLIT\'});this.parentElement.innerHTML=\'<b>✅ Locked SPLIT!</b>\';" style="width:100%!important;padding:14px!important;background:#16a34a!important;border:2px solid #fff!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">🤝 SPLIT</button><button onclick="socket.emit(\'pyArcadeTap\',{action:\'sosPick\',value:\'STEAL\'});this.parentElement.innerHTML=\'<b>✅ Locked STEAL!</b>\';" style="width:100%!important;padding:14px!important;background:#dc2626!important;border:2px solid #fff!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">🗡️ STEAL</button></div>';
      } else if (d.type === 'auction') {
        t.textContent = '🔨 SECRET MYSTERY CHEST AUCTION';
        b.innerHTML = '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;">' + new Array(50,100,200,300).map(amt => '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'auctionBid\',value:' + amt + '});this.parentElement.innerHTML=\'<b>🔨 Bid ' + amt + '🪙 locked!</b>\';" style="width:100%!important;padding:10px 2px!important;background:#b45309!important;border:1px solid #fde047!important;border-radius:8px!important;color:#fff!important;font-weight:900!important;">' + amt + '🪙</button>').join('') + '</div>';
      } else if (d.type === 'squidlight') {
        t.textContent = d.green ? '🟢 GREEN LIGHT — RUN!' : '🔴 RED LIGHT — STOP!!';
        if (typeof d.dist === 'number') window._sqDist = d.dist;
        b.innerHTML = '<div style="font-size:12px;color:#fde047;margin-bottom:6px;">Distance: <b>' + (window._sqDist || 0) + 'm / 100m</b></div><button onclick="socket.emit(\'pyArcadeTap\',{action:\'squidRun\'})" style="width:100%!important;padding:18px!important;font-size:16px!important;background:' + (d.green ? '#16a34a' : '#dc2626') + '!important;border:2px solid #fff!important;border-radius:12px!important;color:#fff!important;font-weight:900!important;">' + (d.green ? '🏃 TAP TO RUN (+15m)' : '🛑 DO NOT TAP!') + '</button>';
      } else if (d.type === 'sabotage') {
        t.textContent = '🔫 SABOTAGE: ' + d.passer + ' ➡️ ' + d.target;
        const myU = (localStorage.getItem('sammu_username') || '').toLowerCase();
        const isT = myU && d.target && myU === d.target.toLowerCase();
        b.innerHTML = isT ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"><button onclick="socket.emit(\'pyArcadeTap\',{action:\'sabotageAct\',value:\'PULL\'})" style="width:100%!important;padding:12px!important;background:#0284c7!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🔫 TRUST & PULL</button><button onclick="socket.emit(\'pyArcadeTap\',{action:\'sabotageAct\',value:\'FORCE\'})" style="width:100%!important;padding:12px!important;background:#dc2626!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🔄 FORCE BACK</button></div>' : '<div style="font-size:12px;color:#fde047;">Waiting for <b>' + d.target + '</b>...</div>';
      } else if (d.type === 'liarsdice') {
        t.textContent = '🎲 LIARS DICE (' + d.bidQty + '× [' + d.bidFace + '])';
        if (d.myDice) window._myLiarDice = d.myDice;
        b.innerHTML = '<div style="font-size:13px;color:#4ade80;margin-bottom:8px;">Your Dice: <b>[ ' + (window._myLiarDice || ['?']).join(' | ') + ' ]</b></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"><button onclick="socket.emit(\'pyArcadeTap\',{action:\'liarAction\',value:\'RAISE\'})" style="width:100%!important;padding:11px!important;background:#2563eb!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">⬆️ RAISE BID</button><button onclick="socket.emit(\'pyArcadeTap\',{action:\'liarAction\',value:\'CALL\'})" style="width:100%!important;padding:11px!important;background:#dc2626!important;border:none!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🚨 CALL LIAR!</button></div>';
      } else if (d.type === 'virus') {
        t.textContent = d.isInfected ? '☣️ YOU ARE INFECTED!' : '🧪 HEALTHY (+80🪙/Shake)';
        b.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' + (d.players || []).map(u => '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'virusShake\',value:\'' + u + '\'});document.getElementById(\'pyArcadeModal\').style.display=\'none\';" style="width:100%!important;padding:10px!important;background:#0f766e!important;border:1px solid #5eead4!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">🤝 ' + u + '</button>').join('') + '</div>';
      }
      else if (d.type === 'colorflash') { t.textContent = '🎨 TAP: ' + d.target; b.innerHTML = [{n:'RED',c:'#dc2626'},{n:'BLUE',c:'#2563eb'},{n:'GREEN',c:'#16a34a'},{n:'YELLOW',c:'#eab308'}].map(x => '<button onclick="socket.emit(\'pyArcadeTap\',{action:\'colorPick\',value:\'' + x.n + '\'});document.getElementById(\'pyArcadeModal\').style.display=\'none\';" style="width:47%!important;margin:1%!important;padding:12px!important;background:' + x.c + '!important;border:2px solid #fff!important;border-radius:9px!important;color:#fff!important;font-weight:900!important;">' + x.n + '</button>').join(''); }
      else if (d.type === 'vault') {
        t.textContent = '🔐 VAULT (' + d.pA + ' vs ' + d.pB + ')';
        if (d.log && !vHist.includes(d.log)) vHist.unshift(d.log);
        const rk = () => {
          b.innerHTML = '<div style="font-size:18px;font-weight:900;letter-spacing:6px;background:#090d16;padding:6px;border-radius:8px;margin-bottom:6px;color:#4ade80;">' + vDig.padEnd(4,'_') + '</div><div id="vKp" style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;"></div><div style="font-size:10px;color:#cbd5e1;margin-top:4px;text-align:left;">' + vHist.slice(0,3).join('<br>') + '</div>';
          const kp = document.getElementById('vKp');
          ['1','2','3','4','5','6','7','8','9','⌫','0','🔓'].forEach(k => {
            const btn = document.createElement('button'); btn.style.cssText = 'width:100%!important;padding:7px!important;background:' + (k==='🔓'?'#16a34a':'#1e293b') + '!important;border:1px solid #475569!important;color:#fff!important;border-radius:6px!important;font-weight:900!important;'; btn.textContent = k;
            btn.onclick = () => { if (k==='⌫') vDig=vDig.slice(0,-1); else if (k==='🔓'&&vDig.length===4) { socket.emit('pyArcadeTap',{action:'vaultGuess',value:vDig}); vDig=''; } else if (k!=='🔓'&&vDig.length<4) vDig+=k; rk(); };
            kp.appendChild(btn);
          });
        }; rk();
      }
    });
  }, 400);
})();


// === COMPACT DOCKED MODE FOR HOOP SHOOTOUT, FRUIT SLASH & LIGHTNING REFLEX ===
(function() {
  if (window._tame3PopupsLoaded) return;
  window._tame3PopupsLoaded = true;

  const st = document.createElement('style');
  st.textContent = `
    #hoopOverlay, #fruitOverlay, #reflexOverlay,
    [id*="hoopModal"], [id*="fruitModal"], [id*="reflexModal"],
    [id*="Hoop"], [id*="Fruit"], [id*="Lightning"] {
      position: relative !important;
      inset: auto !important;
      width: 100% !important;
      max-width: 100% !important;
      height: auto !important;
      max-height: 280px !important;
      margin: 8px 0 !important;
      border-radius: 14px !important;
      z-index: 50 !important;
      box-shadow: 0 4px 16px rgba(0,0,0,0.5) !important;
    }
    #hoopOverlay canvas, #fruitOverlay canvas, #reflexOverlay canvas {
      max-height: 210px !important;
      width: 100% !important;
      object-fit: contain !important;
    }
  `;
  document.head.appendChild(st);

  // Move any full-screen overlay for those 3 games directly into the main arena box if they spawn on body
  setInterval(function() {
    const arenaAnchor = document.getElementById('gameArea') || document.getElementById('arenaBox') || document.querySelector('.game-container');
    if (!arenaAnchor) return;
    document.querySelectorAll('body > div').forEach(function(div) {
      const txt = (div.textContent || '');
      if (/Hoop Shootout|Fruit Slash|Lightning Reflex/i.test(txt) && !div.closest('#sammuArcadeMenuModal') && div.id !== 'pyArcadeModal') {
        if (div.parentElement === document.body) {
          arenaAnchor.prepend(div);
        }
      }
    });
  }, 500);
})();


// === STRICT PIN-ONLY HOST ADMIN PANEL VISIBILITY ===
(function() {
  if (window._strictPinHostLoaded) return;
  window._strictPinHostLoaded = true;

  function applyPinHostLock() {
    const unlocked = Boolean(window._pinHostUnlocked);
    if (unlocked) document.body.classList.add('pin-host-unlocked');
    else document.body.classList.remove('pin-host-unlocked');

    // Find any card/box containing "HOST ADMIN PANEL" and lock it unless PIN was typed
    document.querySelectorAll('div, section, details').forEach(function(box) {
      const h = box.firstElementChild;
      if (h && /HOST ADMIN PANEL/i.test(h.textContent || '') && box.id !== 'pyArcadeModal') {
        if (unlocked) box.style.removeProperty('display');
        else box.style.setProperty('display', 'none', 'important');
      }
    });
  }

  setInterval(applyPinHostLock, 400);
  window.addEventListener('DOMContentLoaded', applyPinHostLock);

  const waitPinSock = setInterval(function() {
    if (typeof socket === 'undefined' || window._pinSockBound) return;
    window._pinSockBound = true;
    clearInterval(waitPinSock);

    // Override any automatic initRole { isHost: true } unless PIN was typed
    socket.on('initRole', function(d) {
      if (!window._pinHostUnlocked) {
        applyPinHostLock();
      }
    });

    socket.on('pinHostUnlocked', function(ok) {
      window._pinHostUnlocked = Boolean(ok);
      applyPinHostLock();
    });
  }, 300);
})();
