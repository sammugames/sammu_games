with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

banner = """
<div id="sammuSubsiteBanner" style="background:linear-gradient(135deg,#1e1b4b,#4c0519,#0f172a);border:2px solid #facc15;border-radius:16px;padding:12px 14px;margin:12px auto;max-width:400px;color:#fff;text-align:center;box-shadow:0 0 22px rgba(250,204,21,0.35);">
  <div style="font-size:10px;font-weight:900;color:#fde047;letter-spacing:0.8px;margin-bottom:4px;">🕹️ ENDLESS ARCADE • DAILY SPIN • CREATOR ADS</div>
  <div style="font-size:13px;font-weight:800;color:#f8fafc;margin-bottom:8px;">Win Coins, Climb Top 10 &amp; Feature Your Channel!</div>
  <a href="https://web.app" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:linear-gradient(90deg,#f59e0b,#ec4899);color:#fff;text-decoration:none;padding:8px 18px;border-radius:12px;font-size:12px;font-weight:900;box-shadow:0 0 15px rgba(236,72,153,0.55);">🚀 Open Sammu Portal ↗</a>
</div>
"""

if "sammuSubsiteBanner" not in html:
    if "didiPromoBox" in html:
        # Insert right after the verma_diary_18 box
        idx = html.find("didiPromoBox")
        close_div = html.find("</div>", idx)
        if close_div != -1:
            html = html[:close_div + 6] + "\n" + banner + html[close_div + 6:]
        else:
            html = html.replace("</body>", banner + "\n</body>")
    else:
        html = html.replace("</body>", banner + "\n</body>")

    with open("index.html", "w", encoding="utf-8") as f:
        f.write(html)
    print("✅ Portal banner added directly into index.html!")
else:
    print("ℹ️ Banner already exists in index.html")
