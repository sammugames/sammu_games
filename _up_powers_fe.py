h = open("public/elemental-world.html", "r", encoding="utf8").read()

s_pad = h.find('<div class="skill-pad">')
e_pad = h.find('</div>', s_pad) + 6
assert s_pad != -1, "skill-pad div not found"

new_pad = """<div class="skill-pad" style="gap:7px">
  <button class="sk-btn" id="skBtn4" onpointerdown="event.stopPropagation();castSkill('s4')" style="width:56px;height:56px;background:#9333ea;font-size:9.5px;line-height:1.15">💥<br>S4</button>
  <button class="sk-btn" id="skBtn3" onpointerdown="event.stopPropagation();castSkill('s3')" style="width:60px;height:60px;background:#db2777;font-size:9.5px;line-height:1.15">⚡<br>S3</button>
  <button class="sk-btn" id="skBtn2" onpointerdown="event.stopPropagation();castSkill('s2')" style="width:64px;height:64px;background:#0284c7;font-size:9.5px;line-height:1.15">🌊<br>S2</button>
  <button class="sk-btn" id="skBtn1" onpointerdown="event.stopPropagation();castSkill('s1')" style="width:72px;height:72px;background:#ea580c;font-size:10.5px;line-height:1.15">⚔️<br>S1</button>
</div>"""
h = h[:s_pad] + new_pad + h[e_pad:]

old_el_grid = """  document.getElementById('elGrid').innerHTML = Object.entries(elementsMeta).map(([k, v]) => `
    <div class="item-card ${prof.element===k?'owned':''}" style="border-color:${v.color}" onclick="socket.emit('rpgSelectElement','${k}');closeModal('elModal')">
      <div style="font-size:20px;font-weight:900;color:${v.color}">${v.name.toUpperCase()}</div>
      <div style="font-size:11px;color:#cbd5e1;margin-top:4px">DMG ×${v.dmgMult} | HP ×${v.hpMult} | SPD ×${v.spdMult}</div>
    </div>`).join('');"""

new_el_grid = """  const curEl = elementsMeta[prof.element];
  if (curEl && curEl.skills) {
    ['s1','s2','s3','s4'].forEach((k, i) => {
      const b = document.getElementById('skBtn' + (i + 1));
      const parts = curEl.skills[i].split(' ');
      if (b) b.innerHTML = `<span style="font-size:15px">${parts[0]}</span><span style="font-size:8.5px">${parts.slice(1).join(' ')}</span>`;
    });
  }
  document.getElementById('elGrid').innerHTML = Object.entries(elementsMeta).map(([k, v]) => `
    <div class="item-card ${prof.element===k?'owned':''}" style="border-color:${v.color}" onclick="socket.emit('rpgSelectElement','${k}');closeModal('elModal')">
      <div style="font-size:18px;font-weight:900;color:${v.color}">${v.name.toUpperCase()}</div>
      <div style="font-size:10px;color:#cbd5e1;margin-top:3px">DMG ×${v.dmgMult} | HP ×${v.hpMult} | SPD ×${v.spdMult}</div>
      <div style="font-size:9.5px;color:#fde047;margin-top:4px">${(v.skills||[]).join(' • ')}</div>
    </div>`).join('');"""
h = h.replace(old_el_grid, new_el_grid, 1)

s_fn = h.find("function castSkill(kind)")
e_fn = h.find("// Floating Bottom-Left Touch Joystick")
assert s_fn != -1 and e_fn != -1, "castSkill fn not found"

new_cast_fn = """const skillCDs = { s1: 350, s2: 1400, s3: 2800, s4: 4800 };
const skillLast = { s1: 0, s2: 0, s3: 0, s4: 0 };
function castSkill(kind) {
  const now = Date.now(), cd = skillCDs[kind] || 400;
  if (now - (skillLast[kind] || 0) < cd) {
    if (kind !== 's1') toast(`⏳ ${kind.toUpperCase()} ready in ${((cd - (now - skillLast[kind]))/1000).toFixed(1)}s`);
    return;
  }
  skillLast[kind] = now;
  atkSwing = 1;
  socket.emit('rpgCastSkill', { angle: aimAngle, kind });
}

"""
h = h[:s_fn] + new_cast_fn + h[e_fn:]
open("public/elemental-world.html", "w", encoding="utf8").write(h)
print("🎉 Step 2 Done: All 9 Powers & 4 Damage Skills Live!")
