(function() {
  const style = document.createElement("style");
  style.textContent = `
    #srvBrowserOverlay { background:#02040b !important; padding:0 !important; overflow:hidden !important; }
    #r3dCanvas { position:fixed; inset:0; width:100vw; height:100vh; z-index:2; touch-action:none; cursor:pointer; }
    #srvBrowserBox {
      position:fixed !important; top:54px !important; left:50% !important; transform:translateX(-50%) !important;
      width:92% !important; max-width:410px !important; max-height:70vh !important;
      background:rgba(6,10,24,0.94) !important; backdrop-filter:blur(12px) !important;
      border:1.5px solid #38bdf8 !important; border-radius:20px !important; padding:12px !important; z-index:10 !important;
      display:none !important;
    }
    #srvBrowserBox.show-custom-drawer { display:block !important; }
    #r3dTopBar {
      position:fixed; top:10px; left:50%; transform:translateX(-50%); width:94%; max-width:430px; z-index:12;
      display:flex; justify-content:space-between; align-items:center; gap:6px;
      background:rgba(9,13,28,0.88); border:1.5px solid #38bdf8; border-radius:999px; padding:5px 10px;
      color:#fff; font-size:11px; font-weight:900; box-shadow:0 0 24px rgba(56,189,248,0.45);
    }
    #r3dBottomDock {
      position:fixed; bottom:14px; left:50%; transform:translateX(-50%); width:92%; max-width:420px; z-index:12;
      display:flex; flex-direction:column; align-items:center; gap:8px; pointer-events:none;
    }
    #r3dDriveBtn {
      pointer-events:auto; width:100%; padding:13px 18px; border:none; border-radius:999px;
      background:linear-gradient(90deg,#06b6d4,#8b5cf6,#ec4899); color:#fff;
      font-size:14px; font-weight:900; cursor:pointer;
      box-shadow:0 0 28px rgba(236,72,153,0.65);
    }
  `;
  document.head.appendChild(style);

  const boot = setInterval(() => {
    const ov = document.getElementById("srvBrowserOverlay");
    if (!ov || window._r3dFull3D) return;
    window._r3dFull3D = true;
    clearInterval(boot);

    const box = document.getElementById("srvBrowserBox");
    const topBar = document.createElement("div");
    topBar.id = "r3dTopBar";
    topBar.innerHTML = `<span id="r3dStatus" style="color:#67e8f9;padding-left:6px;">🔥 5.0s DRIFT</span><div style="display:flex;gap:5px;"><button id="r3dBtnTrack" style="background:#38bdf8;color:#050814;border:none;border-radius:999px;padding:4px 10px;font-weight:900;font-size:10px;cursor:pointer;">🏎️ 3D Track</button><button id="r3dBtnCustom" style="background:#1e293b;color:#fff;border:1px solid #38bdf8;border-radius:999px;padding:4px 10px;font-weight:900;font-size:10px;cursor:pointer;">✨ Custom / +New</button></div>`;
    ov.appendChild(topBar);

    const dock = document.createElement("div");
    dock.id = "r3dBottomDock";
    dock.innerHTML = `<div style="font-size:11px;color:#cbd5e1;background:rgba(5,8,20,0.75);padding:3px 12px;border-radius:999px;border:1px solid rgba(56,189,248,0.3);">👈 Swipe 3D Track or Tap Any Gate 👉</div><button id="r3dDriveBtn">🚀 ENTER ARENA</button>`;
    ov.appendChild(dock);

    document.getElementById("r3dBtnTrack").onclick = () => { if (box) box.classList.remove("show-custom-drawer"); if (typeof switchSrvTab === "function") switchSrvTab("official"); };
    document.getElementById("r3dBtnCustom").onclick = () => { if (box) box.classList.toggle("show-custom-drawer"); if (typeof switchSrvTab === "function") switchSrvTab("custom"); };

    const c = document.createElement("canvas");
    c.id = "r3dCanvas";
    ov.insertBefore(c, ov.firstChild);
    const ctx = c.getContext("2d");

    let w = c.width = window.innerWidth, h = c.height = window.innerHeight;
    window.addEventListener("resize", () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight; });

    let orbit = 0, targetOrbit = 0, dragging = false, moved = false, lastX = 0;
    let renderedGates = [], frontGate = null, launchBoost = 0;
    const start = Date.now(), skids = [], sparks = [];
    const stars = Array.from({ length: 65 }, () => ({ x: Math.random() * w, y: Math.random() * (h * 0.45), r: Math.random() * 1.8 + 0.4, tw: Math.random() * 6 }));

    c.addEventListener("pointerdown", e => { dragging = true; moved = false; lastX = e.clientX; });
    c.addEventListener("pointermove", e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      if (Math.abs(dx) > 4) moved = true;
      targetOrbit += dx * 0.0095; lastX = e.clientX;
    });
    c.addEventListener("pointerup", e => {
      dragging = false;
      if (!moved) {
        for (let i = renderedGates.length - 1; i >= 0; i--) {
          const g = renderedGates[i];
          if (Math.abs(e.clientX - g.sx) <= g.gw / 2 && Math.abs(e.clientY - g.sy) <= g.gh / 2) { launchIntoGate(g); break; }
        }
      }
    });

    function launchIntoGate(g) { if (!g || !g.el) return; launchBoost = 25; setTimeout(() => g.el.click(), 220); }
    document.getElementById("r3dDriveBtn").onclick = () => launchIntoGate(frontGate);

    function proj(x, y, z) {
      const fov = 370, camZ = 470, d = camZ + z;
      if (d <= 30) return null;
      const s = fov / d;
      return { sx: w / 2 + x * s, sy: h * 0.48 + y * s, s, z };
    }

    function drawReal3DCar(cx, cy, scale, headingAngle, isDrifting) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
      const glow = ctx.createRadialGradient(0, 12, 4, 0, 12, 56);
      glow.addColorStop(0, isDrifting ? "rgba(250,204,21,0.65)" : "rgba(56,189,248,0.55)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(0, 12, 56, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(headingAngle);
      ctx.fillStyle = "#090d16"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
      [[-28,-19],[20,-19],[-28,13],[20,13]].forEach(([wx,wy]) => { ctx.fillRect(wx,wy,14,6); ctx.strokeRect(wx,wy,14,6); });
      const bg = ctx.createLinearGradient(-38,-16,38,16);
      bg.addColorStop(0,"#1e1b4b"); bg.addColorStop(0.5,"#0f172a"); bg.addColorStop(1,"#311042");
      ctx.fillStyle = bg; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-38,-14); ctx.lineTo(22,-16); ctx.lineTo(42,-8); ctx.lineTo(42,8); ctx.lineTo(22,16); ctx.lineTo(-38,14); ctx.closePath(); ctx.fill(); ctx.stroke();
      const gg = ctx.createLinearGradient(-10,-10,20,10); gg.addColorStop(0,"#38bdf8"); gg.addColorStop(1,"#e879f9");
      ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(-12,-9); ctx.lineTo(14,-8); ctx.lineTo(24,0); ctx.lineTo(14,8); ctx.lineTo(-12,9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#facc15"; ctx.fillRect(-42,-16,7,32);
      const fl = (isDrifting || launchBoost > 0) ? (18 + Math.random()*14) : (8 + Math.random()*5);
      ctx.fillStyle = (isDrifting || launchBoost > 0) ? "#facc15" : "#ec4899";
      ctx.beginPath(); ctx.moveTo(-42,-9); ctx.lineTo(-42-fl,-6); ctx.lineTo(-42,-3); ctx.moveTo(-42,3); ctx.lineTo(-42-fl,6); ctx.lineTo(-42,9); ctx.fill();
      ctx.restore();
    }

    function drawGate(g, isFront) {
      ctx.save();
      ctx.fillStyle = isFront ? "rgba(30,27,75,0.94)" : "rgba(8,12,26,0.84)";
      ctx.strokeStyle = isFront ? "#facc15" : "#38bdf8";
      ctx.lineWidth = isFront ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(g.sx - g.gw / 2, g.sy - g.gh / 2, g.gw, g.gh, 10 * g.s);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = isFront ? "#fde047" : "#ffffff";
      ctx.font = "900 " + Math.max(8, Math.round(10.5 * g.s)) + "px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(g.title.slice(0, 17), g.sx, g.sy - 2 * g.s);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold " + Math.max(7, Math.round(8.5 * g.s)) + "px sans-serif";
      ctx.fillText(g.badge, g.sx, g.sy + 12 * g.s);
      ctx.restore();
    }

    function loop() {
      if (ov.style.display === "none") { topBar.style.display = "none"; dock.style.display = "none"; return; }
      requestAnimationFrame(loop);

      const elapsed = (Date.now() - start) / 1000;
      const drifting = elapsed < 5.0;
      if (launchBoost > 0) launchBoost--;

      const statusEl = document.getElementById("r3dStatus");
      if (drifting) {
        orbit = (elapsed / 5.0) * Math.PI * 2.2;
        targetOrbit = orbit;
        if (statusEl) statusEl.textContent = "🔥 DRIFTING (" + Math.max(0, 5 - elapsed).toFixed(1) + "s)";
      } else {
        if (!dragging) targetOrbit += 0.004;
        orbit += (targetOrbit - orbit) * 0.12;
        if (statusEl) statusEl.textContent = "🏎️ 3D STADIUM LIVE";
      }

      const sky = ctx.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h * 0.45, h * 0.85);
      sky.addColorStop(0, "#1e1b4b"); sky.addColorStop(0.55, "#070b1a"); sky.addColorStop(1, "#020308");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

      stars.forEach(st => {
        st.tw += 0.04;
        ctx.fillStyle = "rgba(255,255,255," + (0.35 + Math.sin(st.tw) * 0.35) + ")";
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
      });

      const R_OUT = 275, R_IN = 155, SEGS = 80;
      for (let i = 0; i < SEGS; i++) {
        const a1 = (i / SEGS) * Math.PI * 2 + orbit, a2 = ((i + 1) / SEGS) * Math.PI * 2 + orbit;
        const p1o = proj(Math.cos(a1) * R_OUT, 45, Math.sin(a1) * R_OUT), p2o = proj(Math.cos(a2) * R_OUT, 45, Math.sin(a2) * R_OUT);
        const p1i = proj(Math.cos(a1) * R_IN,  45, Math.sin(a1) * R_IN),  p2i = proj(Math.cos(a2) * R_IN,  45, Math.sin(a2) * R_IN);
        if (!p1o || !p2o || !p1i || !p2i) continue;

        ctx.fillStyle = (i % 2 === 0) ? "rgba(15,23,42,0.94)" : "rgba(24,34,56,0.94)";
        ctx.beginPath(); ctx.moveTo(p1i.sx, p1i.sy); ctx.lineTo(p1o.sx, p1o.sy); ctx.lineTo(p2o.sx, p2o.sy); ctx.lineTo(p2i.sx, p2i.sy); ctx.closePath(); ctx.fill();

        if (i % 2 === 0) {
          const m1 = proj(Math.cos(a1) * 215, 45, Math.sin(a1) * 215), m2 = proj(Math.cos(a2) * 215, 45, Math.sin(a2) * 215);
          if (m1 && m2) { ctx.strokeStyle = "rgba(250,204,21,0.45)"; ctx.lineWidth = Math.max(1, 2 * m1.s); ctx.beginPath(); ctx.moveTo(m1.sx, m1.sy); ctx.lineTo(m2.sx, m2.sy); ctx.stroke(); }
        }
        ctx.strokeStyle = (i % 2 === 0) ? "#38bdf8" : "#ec4899"; ctx.lineWidth = Math.max(1.5, 3 * p1o.s);
        ctx.beginPath(); ctx.moveTo(p1o.sx, p1o.sy); ctx.lineTo(p2o.sx, p2o.sy); ctx.stroke();
        ctx.strokeStyle = "#a855f7"; ctx.lineWidth = Math.max(1.2, 2.2 * p1i.s);
        ctx.beginPath(); ctx.moveTo(p1i.sx, p1i.sy); ctx.lineTo(p2i.sx, p2i.sy); ctx.stroke();
      }

      const core = proj(0, -10, 0);
      if (core) {
        const cr = 52 * core.s;
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(core.sx, core.sy, cr, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.font = "900 " + Math.max(10, Math.round(14 * core.s)) + "px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("SAMMU", core.sx, core.sy - 3 * core.s); ctx.fillStyle = "#38bdf8"; ctx.fillText("UNIVERSE", core.sx, core.sy + 13 * core.s);
      }

      const carAng = drifting ? (elapsed * 3.8) : (Math.PI / 2 + Math.sin(elapsed * 1.4) * 0.22);
      const cp = proj(Math.cos(carAng) * 215, 40, Math.sin(carAng) * 215);
      const cpNext = proj(Math.cos(carAng + 0.08) * 215, 40, Math.sin(carAng + 0.08) * 215);

      const cards = Array.from(document.querySelectorAll("#srvListContainer .srv-card"));
      const total = Math.max(1, cards.length);
      renderedGates = cards.map((el, i) => {
        const rawTitle = (el.querySelector("div > div")?.textContent || ("Server " + (i + 1))).trim();
        const badge = (el.querySelector(".srv-pill")?.textContent || "0/20").trim();
        const ang = (i / total) * Math.PI * 2 + orbit;
        const pt = proj(Math.cos(ang) * 215, -6, Math.sin(ang) * 215);
        return pt ? { title: rawTitle, badge, el, ...pt, gw: 112 * pt.s, gh: 44 * pt.s } : null;
      }).filter(Boolean).sort((a, b) => b.z - a.z);

      frontGate = renderedGates[renderedGates.length - 1] || null;
      const driveBtn = document.getElementById("r3dDriveBtn");
      if (driveBtn && frontGate) driveBtn.textContent = "🚀 ENTER " + frontGate.title.toUpperCase();

      renderedGates.filter(g => g.z >= 0).forEach(g => drawGate(g, false));

      if (cp && cpNext) {
        if (drifting) {
          skids.push({ x: cp.sx, y: cp.sy + 6, a: 0.9 });
          for (let k = 0; k < 3; k++) sparks.push({ x: cp.sx, y: cp.sy + 6, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 3.5, l: 1 });
        }
        for (let i = skids.length - 1; i >= 0; i--) {
          skids[i].a -= 0.02; if (skids[i].a <= 0) { skids.splice(i, 1); continue; }
          ctx.fillStyle = "rgba(56,189,248," + skids[i].a + ")"; ctx.beginPath(); ctx.arc(skids[i].x, skids[i].y, 3.5, 0, Math.PI * 2); ctx.fill();
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]; sp.x += sp.vx; sp.y += sp.vy; sp.l -= 0.05; if (sp.l <= 0) { sparks.splice(i, 1); continue; }
          ctx.fillStyle = "rgba(250,204,21," + sp.l + ")"; ctx.fillRect(sp.x, sp.y, 3, 3);
        }
        const tangent = Math.atan2(cpNext.sy - cp.sy, cpNext.sx - cp.sx);
        drawReal3DCar(cp.sx, cp.sy, cp.s * 1.15, tangent + (drifting ? -0.58 : 0), drifting);
      }

      renderedGates.filter(g => g.z < 0).forEach(g => drawGate(g, g === frontGate));
    }
    loop();
  }, 150);
})();
