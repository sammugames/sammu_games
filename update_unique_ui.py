with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# 1. Replace the 3 duplicate buttons in the host menu with the 3 new unique games
html = html.replace("{ id: 'btnPyTreasure',   label: '🏴‍☠️ 9-Chest Pirate Dig',  cmd: '!treasure' },", "{ id: 'btnPyUfo',        label: '🛸 Alien UFO Shield',      cmd: '!ufoshield' },")
html = html.replace("{ id: 'btnPyDuelShoot',  label: '🤠 High Noon Quick-Draw',  cmd: '!duelshoot' },", "{ id: 'btnPyNinja',      label: '🥷 Ninja Shuriken Hunt',   cmd: '!ninjacatch' },")
html = html.replace("{ id: 'btnPyChatBomb',   label: '💣 Chat Time Bomb',        cmd: '!bomb' },", "{ id: 'btnPyColorFlash', label: '🎨 Color Flash Tap',       cmd: '!colorflash' },")

# 2. Add Tap-UI renderers for Anime Guess, Alien UFO Shield, Ninja Shuriken & Color Flash
new_tap_cards = """
      } else if (d.type === 'animeguess') {
        title.textContent = '🌸 GUESS THE ANIME';
        body.innerHTML = '<div style="font-size:28px;margin-bottom:8px;">' + d.emojis + '</div><div id="pyAnimeOpts" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;"></div>';
        const box = document.getElementById('pyAnimeOpts');
        (d.options || []).forEach(opt => {
          const b = document.createElement('button');
          b.style.cssText = 'width:100%!important;padding:9px 4px!important;background:#1e293b!important;border:1.5px solid #ec4899!important;color:#fff!important;border-radius:10px!important;font-weight:900!important;font-size:11px!important;';
          b.textContent = opt;
          b.onclick = () => { socket.emit('pyArcadeTap', { action: 'animePick', value: opt }); document.getElementById('pyArcadeModal').style.display = 'none'; };
          box.appendChild(b);
        });
      } else if (d.type === 'ufoshield') {
        title.textContent = '🛸 ALIEN UFO LASER';
        body.innerHTML = '<div style="font-size:12px;color:#fde047;margin-bottom:8px;">Pick 1 shield to block the beam:</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">' +
          ['LEFT','CENTER','RIGHT'].map(dir => '<button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'ufoPick\\',value:\\'' + dir + '\\'});document.getElementById(\\'pyArcadeModal\\').style.display=\\'none\\';" style="width:100%!important;padding:12px 4px!important;background:#0284c7!important;border:none!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">🛡️ ' + dir + '</button>').join('') +
        '</div>';
      } else if (d.type === 'ninjacatch') {
        title.textContent = '🥷 NINJA SHURIKEN HUNT';
        body.innerHTML = '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;">' +
          [1,2,3,4].map(n => '<button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'ninjaPick\\',value:' + n + '});document.getElementById(\\'pyArcadeModal\\').style.display=\\'none\\';" style="width:100%!important;padding:12px!important;background:#311042!important;border:1.5px solid #a855f7!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">📦 Crate #' + n + '</button>').join('') +
        '</div>';
      } else if (d.type === 'colorflash') {
        title.textContent = '🎨 COLOR FLASH TAP';
        const cols = [{n:'RED',c:'#dc2626'},{n:'BLUE',c:'#2563eb'},{n:'GREEN',c:'#16a34a'},{n:'YELLOW',c:'#eab308'}];
        body.innerHTML = '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;">' +
          cols.map(x => '<button onclick="socket.emit(\\'pyArcadeTap\\',{action:\\'colorPick\\',value:\\'' + x.n + '\\'});document.getElementById(\\'pyArcadeModal\\').style.display=\\'none\\';" style="width:100%!important;padding:14px!important;background:' + x.c + '!important;border:2px solid #fff!important;border-radius:10px!important;color:#fff!important;font-weight:900!important;">' + x.n + '</button>').join('') +
        '</div>';
"""

if "d.type === 'animeguess'" not in html:
    html = html.replace("} else if (d.type === 'chests') {", new_tap_cards + "\n      } else if (d.type === 'chests') {")

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print('✅ Piece 2 Done: Updated UI buttons & added Tap Cards for all new games!')
