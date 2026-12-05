module.exports = function(app) {
  const html = `
<style id="r3dCss">
  #srvBrowserOverlay { background:#02040b !important; padding:0 !important; overflow:hidden !important; }
  #r3dCanvas { position:fixed; inset:0; width:100vw; height:100vh; z-index:1; touch-action:none; }
  #srvBrowserBox {
    position:fixed !important; bottom:8px !important; left:50% !important; transform:translateX(-50%) !important;
    width:94% !important; max-width:430px !important; max-height:33vh !important;
    background:rgba(6,10,24,0.78) !important; backdrop-filter:blur(10px) !important;
    border:1.5px solid #38bdf8 !important; border-radius:18px !important; padding:8px !important; z-index:5 !important;
    transition: opacity 0.4s;
  }
  #r3dHud {
    position:fixed; top:10px; left:50%; transform:translateX(-50%); width:92%; max-width:420px; z-index:6;
    display:flex; justify-content:space-between; align-items:center;
    background:rgba(9,13,28,0.88); border:1.5px solid #e879f9; border-radius:999px; padding:6px 14px;
    color:#fff; font-size:11px; font-weight:900; box-shadow:0 0 22px rgba(232,121,249,0.55);
  }
</style>
<script>
(function() {
  const boot = setInterval(() => {
    const ov = document.getElementById("srvBrowserOverlay");
    if (!ov || window._r3dRunning) return;
    window._r3dRunning = true;
    clearInterval(boot);

    const box = document.getElementById("srvBrowserBox");
    const hud = document.createElement("div");
    hud.id = "r3dHud";
    hud.innerHTML = "<span id='r3dTxt'>🔥 5.0s DRIFT INTRO...</span><button id='r3dEnterBtn' style='background:linear-gradient(90deg,#38bdf8,#a855f7);border:none;color:#fff;border-radius:999px;padding:4px 12px;font-weight:900;font-size:10px;cursor:pointer;'>🚀 ENTER GATE</button>";
    ov.appendChild(hud);

    const c = document.createElement("canvas");
    c.id = "r3dCanvas";
    ov.insertBefore(c, ov.firstChild);
    const ctx = c.getContext("2d");

    let w = c.width = window.innerWidth, h = c.height = window.innerHeight;
    window.addEventListener("resize", () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight; });

    let orbit = 0, targetOrbit = 0, dragging = false, lastX = 0, frontGate = null;
    const start = Date.now(), skids = [], sparks = [];

    c.addEventListener("pointerdown", e => { dragging = true; lastX = e.clientX; });
    c.addEventListener("pointermove", e => { if (dragging) { targetOrbit += (e.clientX - lastX) * 0.01; lastX = e.clientX; } });
    window.addEventListener("pointerup", () => { dragging = false; });
    document.getElementById("r3dEnterBtn").onclick = () => { if (frontGate && frontGate.el) frontGate.el.click(); };

    function proj(x, y, z) {
      const fov = 330, camZ = 420, d = camZ + z;
      if (d <= 25) return null;
      const s = fov / d;
      return { sx: w / 2 + x * s, sy: h * 0.35 + y * s, s, z };
    }

    function loop() {
      if (ov.style.display === "none") { hud.style.display = "none"; return; }
      requestAnimationFrame(loop);

      const elapsed = (Date.now() - start) / 1000;
      const drifting = elapsed < 5.0;
      const lbl = document.getElementById("r3dTxt");

      if (box) {
        box.style.opacity = drifting ? "0.14" : "1";
        box.style.pointerEvents = drifting ? "none" : "auto";
      }

      if (drifting) {
        orbit = (elapsed / 5.0) * Math.PI * 2.5;
        targetOrbit = orbit;
        if (lbl) lbl.textContent = "🔥 DRIFTING 3D TRACK (" + Math.max(0, 5 - elapsed).toFixed(1) + "s)";
      } else {
        if (!dragging) targetOrbit += 0.0045;
        orbit += (targetOrbit - orbit) * 0.12;
        if (lbl) lbl.textContent = "🔄 SWIPE 3D TRACK • TAP GATE";
      }

      const bg = ctx.createRadialGradient(w / 2, h * 0.28, 15, w / 2, h * 0.4, h);
      bg.addColorStop(0, "#1e1b4b"); bg.addColorStop(0.55, "#080c1c"); bg.addColorStop(1, "#02040a");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

      // 3D Round Track (72 banked segments)
      const R_OUT = 255, R_IN = 155, SEGS = 72;
      for (let i = 0; i < SEGS; i++) {
        const a1 = (i / SEGS) * Math.PI * 2 + orbit;
        const a2 = ((i + 1) / SEGS) * Math.PI * 2 + orbit;
        const p1o = proj(Math.cos(a1) * R_OUT, 62, Math.sin(a1) * R_OUT);
        const p2o = proj(Math.cos(a2) * R_OUT, 62, Math.sin(a2) * R_OUT);
        const p1i = proj(Math.cos(a1) * R_IN,  62, Math.sin(a1) * R_IN);
        const p2i = proj(Math.cos(a2) * R_IN,  62, Math.sin(a2) * R_IN);
        if (!p1o || !p2o || !p1i || !p2i) continue;

        ctx.fillStyle = (i % 2 === 0) ? "rgba(15,23,42,0.92)" : "rgba(30,41,59,0.92)";
        ctx.beginPath(); ctx.moveTo(p1i.sx, p1i.sy); ctx.lineTo(p1o.sx, p1o.sy); ctx.lineTo(p2o.sx, p2o.sy); ctx.lineTo(p2i.sx, p2i.sy); ctx.closePath(); ctx.fill();

        ctx.strokeStyle = (i % 2 === 0) ? "#38bdf8" : "#ec4899";
        ctx.lineWidth = Math.max(1.2, 2.6 * p1o.s);
        ctx.beginPath(); ctx.moveTo(p1o.sx, p1o.sy); ctx.lineTo(p2o.sx, p2o.sy); ctx.stroke();

        ctx.strokeStyle = "#a855f7";
        ctx.beginPath(); ctx.moveTo(p1i.sx, p1i.sy); ctx.lineTo(p2i.sx, p2i.sy); ctx.stroke();
      }

      // Center 3D Hologram Core
      const core = proj(0, 15, 0);
      if (core) {
        ctx.strokeStyle = "rgba(56,189,248,0.65)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(core.sx, core.sy, 44 * core.s, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#67e8f9"; ctx.font = "900 " + Math.max(9, Math.round(13 * core.s)) + "px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("SAMMU 3D", core.sx, core.sy - 2);
        ctx.fillText("ROUND TRACK", core.sx, core.sy + 12 * core.s);
      }

      // 3D Orbiting Server Gates
      const cards = Array.from(document.querySelectorAll("#srvListContainer .srv-card")).slice(0, 10);
      const gates = cards.map((el, i) => {
        const title = (el.querySelector("div > div")?.textContent || ("Arena " + (i + 1))).trim();
        const badge = (el.querySelector(".srv-pill")?.textContent || "0/20").trim();
        const ang = (i / cards.length) * Math.PI * 2 + orbit;
        const pt = proj(Math.cos(ang) * 205, 8, Math.sin(ang) * 205);
        return pt ? { title, badge, el, ...pt } : null;
      }).filter(Boolean).sort((a, b) => b.z - a.z);

      frontGate = gates[gates.length - 1] || null;
      const btn = document.getElementById("r3dEnterBtn");
      if (btn && frontGate) btn.textContent = "🚀 " + frontGate.title.slice(0, 15);

      gates.forEach(g => {
        const gw = 118 * g.s, gh = 48 * g.s, isFront = (g === frontGate);
        ctx.fillStyle = isFront ? "rgba(30,27,75,0.95)" : "rgba(9,13,28,0.85)";
        ctx.strokeStyle = isFront ? "#facc15" : "#38bdf8";
        ctx.lineWidth = isFront ? 3 : 1.5;
        ctx.fillRect(g.sx - gw / 2, g.sy - gh / 2, gw, gh);
        ctx.strokeRect(g.sx - gw / 2, g.sy - gh / 2, gw, gh);

        ctx.fillStyle = isFront ? "#fde047" : "#fff";
        ctx.font = "900 " + Math.max(8, Math.round(11 * g.s)) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(g.title.slice(0, 18), g.sx, g.sy - 2 * g.s);
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold " + Math.max(7, Math.round(9 * g.s)) + "px sans-serif";
        ctx.fillText(g.badge, g.sx, g.sy + 13 * g.s);
      });

      // Drifting Cyber Car on Front Curve
      const carAng = drifting ? (Math.PI / 2 + Math.sin(elapsed * 5.2) * 0.5) : (Math.PI / 2);
      const cp = proj(Math.cos(carAng) * 205, 55, Math.sin(carAng) * 205);
      if (cp) {
        if (drifting) {
          skids.push({ x: cp.sx - 18, y: cp.sy + 8, a: 0.95 }, { x: cp.sx + 18, y: cp.sy + 8, a: 0.95 });
          for (let k = 0; k < 4; k++) sparks.push({ x: cp.sx + (Math.random() - 0.5) * 34, y: cp.sy + 8, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 3.5, l: 1 });
        }
        for (let i = skids.length - 1; i >= 0; i--) {
          skids[i].a -= 0.022;
          if (skids[i].a <= 0) { skids.splice(i, 1); continue; }
          ctx.fillStyle = "rgba(56,189,248," + skids[i].a + ")"; ctx.fillRect(skids[i].x, skids[i].y, 5, 5);
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i]; sp.x += sp.vx; sp.y += sp.vy; sp.l -= 0.045;
          if (sp.l <= 0) { sparks.splice(i, 1); continue; }
          ctx.fillStyle = "rgba(250,204,21," + sp.l + ")"; ctx.fillRect(sp.x, sp.y, 3.5, 3.5);
        }
        ctx.save();
        ctx.translate(cp.sx, cp.sy);
        ctx.rotate(drifting ? -0.44 : 0);
        ctx.fillStyle = "rgba(236,72,153,0.5)"; ctx.beginPath(); ctx.ellipse(0, 10, 42, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-30, 7); ctx.lineTo(-19, -11); ctx.lineTo(19, -11); ctx.lineTo(30, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#facc15"; ctx.fillRect(-24, -14, 48, 3.5);
        ctx.fillStyle = "#ef4444"; ctx.fillRect(-25, -2, 12, 4.5); ctx.fillRect(13, -2, 12, 4.5);
        ctx.restore();
      }
    }
    loop();
  }, 200);
})();
</script>`;

  const _origUse = app.use.bind(app);
  app.use((req, res, next) => {
    const _send = res.send;
    res.send = function(b) {
      if (typeof b === "string" && b.includes("</body>")) b = b.replace("</body>", html + "</body>");
      return _send.call(this, b);
    };
    next();
  });
};
