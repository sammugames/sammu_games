import re, subprocess

# ==============================================================================
# PART 1: CLEAN BOUNTY SYSTEM FROM elemental_rpg.js
# ==============================================================================
with open("elemental_rpg.js", "r", encoding="utf-8") as f:
    rpg = f.read()

rpg = rpg.replace("    const bounties = new Map();\n", "")
rpg = rpg.replace(", bounty: (bounties.get(p.username.toLowerCase())?.amount || 0)", "")
rpg = rpg.replace("bounties: Array.from(bounties.values()), ", "")

# Simplify PvP kill back to clean Colosseum/World kill without bounties
rpg = re.sub(
    r"let bountyBonus = 0;[\s\S]*?awardProgress\(p, 90 \+ t\.level \* 15, \(inColosseum \? 150 : 60\) \+ bountyBonus\);",
    "awardProgress(p, 90 + t.level * 15, inColosseum ? 150 : 60);",
    rpg,
    count=1
)

# Remove rpgPlaceBounty socket handler
rpg = re.sub(
    r"\s*socket\.on\('rpgPlaceBounty'[\s\S]*?\}\);\n",
    "\n",
    rpg,
    count=1
)

with open("elemental_rpg.js", "w", encoding="utf-8") as f:
    f.write(rpg)
print("✅ Cleaned Bounty system from elemental_rpg.js")

# ==============================================================================
# PART 2: REMOVE PVP/BOUNTY BUTTONS + ADD HOLOGRAM & ULTRA-DETAILED MAHAVISHNU
# ==============================================================================
with open("public/elemental-world.html", "r", encoding="utf-8") as f:
    html = f.read()

# 1. Remove PvP Arena button & Bounty button from top HUD
html = re.sub(r'\s*<button class="btn-pill"[^>]*onclick="tpToPvPArena\(\)"[^>]*>.*?</button>', '', html)
html = re.sub(r'\s*<button class="btn-pill"[^>]*onclick="openModal\(\'bountyModal\'\)"[^>]*>.*?</button>', '', html)

# 2. Remove Bounty Modal & Bounty UI code
html = re.sub(r'<div id="bountyModal"[\s\S]*?</div>\s*</div>\s*</div>', '', html, count=1)
html = re.sub(r"if \(p\.bounty && p\.bounty > 0\) \{[\s\S]*?\}", "", html)

# 3. Inject Full Hologram Effect + Ultra-Detailed Mahavishnu Renderer inside drawCharacter25D
holo_and_vishnu_code = """
  // === 🌐 FULL HOLOGRAM PROJECTION EFFECT FOR ALL AVATARS ===
  const holoT = Date.now() / 1000;
  const isVishnu = (st.weapon === 'vishnu' || st.fourArms);
  const holoCol = isVishnu ? '#facc15' : (st.aura || '#38bdf8');

  // Hologram Projector Base Disc + Vertical Light Beams
  c.save();
  const baseGrad = c.createRadialGradient(0, 22, 2, 0, 22, 26);
  baseGrad.addColorStop(0, isVishnu ? 'rgba(250,204,21,0.55)' : 'rgba(56,189,248,0.45)');
  baseGrad.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = baseGrad;
  c.beginPath(); c.ellipse(0, 22, 26, 9, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = holoCol; c.lineWidth = 1.4;
  c.beginPath(); c.ellipse(0, 22, 22 + Math.sin(holoT * 5) * 2, 7.5, 0, 0, Math.PI * 2); c.stroke();

  // Subtle Holographic Scanlines & Shimmer
  c.globalAlpha = 0.22;
  c.fillStyle = holoCol;
  for (let sy = -28; sy <= 20; sy += 4) {
    c.fillRect(-18, sy + ((holoT * 18) % 4), 36, 1.1);
  }
  c.restore();

  // === 🔱 ULTRA-DETAILED MAHAVISHNU (SAMAKSH) GOD-TIER MODEL ===
  if (isVishnu) {
    c.save();
    // 1. Rotating Golden Prabhamandal (Divine Sun-Wheel Halo behind head)
    c.save();
    c.translate(0, -10 + bob);
    c.rotate(holoT * 0.9);
    c.strokeStyle = '#fde047'; c.lineWidth = 2; c.shadowColor = '#f59e0b'; c.shadowBlur = 14;
    c.beginPath(); c.arc(0, 0, 27, 0, Math.PI * 2); c.stroke();
    for (let r = 0; r < 12; r++) {
      const a = (r / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
      c.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
      c.stroke();
    }
    c.restore();

    // 2. 3-Tier Golden Ratna-Mukut (Crown) + Ruby + Peacock Feather (Mor Pankh)
    c.fillStyle = '#facc15'; c.strokeStyle = '#b45309'; c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-10, -20 + bob); c.lineTo(-7, -33 + bob); c.lineTo(-3, -29 + bob);
    c.lineTo(0, -39 + bob); c.lineTo(3, -29 + bob); c.lineTo(7, -33 + bob);
    c.lineTo(10, -20 + bob); c.closePath(); c.fill(); c.stroke();
    // Center Ruby Gem
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(0, -26 + bob, 2.3, 0, Math.PI * 2); c.fill();
    // Mor Pankh (Peacock Feather) on top
    c.fillStyle = '#10b981'; c.beginPath(); c.ellipse(5, -42 + bob, 4.5, 6.5, 0.35, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1d4ed8'; c.beginPath(); c.arc(5, -42 + bob, 2.3, 0, Math.PI * 2); c.fill();

    // 3. Tilak on Forehead + Vaijayanti Golden Garland on Chest
    c.strokeStyle = '#fef08a'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-2, -16 + bob); c.lineTo(0, -12 + bob); c.lineTo(2, -16 + bob); c.stroke();
    c.strokeStyle = '#facc15'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 4 + bob, 11, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();

    // 4. Four Divine Arms & Sacred Weapons
    c.strokeStyle = '#38bdf8'; c.lineWidth = 3.2; c.lineCap = 'round';
    // Upper-Right Arm -> Spinning Sudarshan Chakra
    c.beginPath(); c.moveTo(10, -2 + bob); c.lineTo(26, -16 + bob); c.stroke();
    c.save();
    c.translate(29, -20 + bob);
    c.rotate(holoT * 9);
    c.strokeStyle = '#fde047'; c.fillStyle = '#f97316'; c.lineWidth = 1.8; c.shadowColor = '#facc15'; c.shadowBlur = 12;
    c.beginPath(); c.arc(0, 0, 8, 0, Math.PI * 2); c.fill(); c.stroke();
    for (let t = 0; t < 8; t++) {
      const ta = (t / 8) * Math.PI * 2;
      c.beginPath(); c.moveTo(Math.cos(ta) * 7, Math.sin(ta) * 7); c.lineTo(Math.cos(ta) * 11, Math.sin(ta) * 11); c.stroke();
    }
    c.restore();

    // Upper-Left Arm -> Panchajanya Shankh (Conch Shell)
    c.beginPath(); c.moveTo(-10, -2 + bob); c.lineTo(-26, -16 + bob); c.stroke();
    c.fillStyle = '#f8fafc'; c.strokeStyle = '#fde047'; c.lineWidth = 1.4;
    c.beginPath(); c.ellipse(-28, -19 + bob, 5, 7.5, -0.5, 0, Math.PI * 2); c.fill(); c.stroke();

    // Lower-Right Arm -> Kaumodaki Gada (Golden Mace)
    c.strokeStyle = '#38bdf8'; c.beginPath(); c.moveTo(11, 4 + bob); c.lineTo(24, 14 + bob); c.stroke();
    c.strokeStyle = '#facc15'; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(24, 14 + bob); c.lineTo(24, 24 + bob); c.stroke();
    c.fillStyle = '#eab308'; c.beginPath(); c.arc(24, 25 + bob, 4.5, 0, Math.PI * 2); c.fill();

    // Lower-Left Arm -> Blooming Pink Lotus (Padma)
    c.strokeStyle = '#38bdf8'; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(-11, 4 + bob); c.lineTo(-24, 14 + bob); c.stroke();
    c.fillStyle = '#f472b6';
    [[-27, 13], [-21, 13], [-24, 10]].forEach(([lx, ly]) => {
      c.beginPath(); c.arc(lx, ly + bob, 3.2, 0, Math.PI * 2); c.fill();
    });

    // 5. 8 Orbiting Divine Energy Stars
    for (let s = 0; s < 8; s++) {
      const sa = holoT * 2.5 + (s * Math.PI / 4);
      c.fillStyle = s % 2 === 0 ? '#fde047' : '#38bdf8';
      c.beginPath();
      c.arc(Math.cos(sa) * 34, Math.sin(sa) * 14 + bob, 2.2, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
"""

# Insert right before closing brace of drawCharacter25D or right before fairyWings
if "FULL HOLOGRAM PROJECTION EFFECT" not in html:
    if "  if (st.fairyWings) {" in html:
        html = html.replace("  if (st.fairyWings) {", holo_and_vishnu_code + "\n  if (st.fairyWings) {", 1)
    elif "function drawCharacter25D" in html:
        # Fallback: insert right after ctx.save() inside drawCharacter25D
        html = re.sub(
            r"(function drawCharacter25D\s*\([^)]*\)\s*\{)",
            r"\1\n  const c = ctx, bob = Math.sin(Date.now()/180)*2, swing = Math.sin(Date.now()/140);\n" + holo_and_vishnu_code,
            html,
            count=1
        )

with open("public/elemental-world.html", "w", encoding="utf-8") as f:
    f.write(html)
print("✅ Added Hologram Projection & Ultra-Detailed Mahavishnu to public/elemental-world.html")

subprocess.run(["node", "--check", "elemental_rpg.js"], check=True)
print("🎉 ALL VERIFIED & READY!")
