with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

city_launch_btn = """
<div id="sammuCityBanner" style="margin:8px auto;max-width:420px;text-align:center;">
  <button onclick="window.open('/sammu-city.html','_blank')"
    style="width:100%!important;padding:12px 16px!important;background:linear-gradient(135deg,#f59e0b,#db2777,#4f46e5)!important;border:2px solid #fde047!important;border-radius:14px!important;color:#fff!important;font-size:14px!important;font-weight:900!important;letter-spacing:0.5px;box-shadow:0 0 22px rgba(245,158,11,0.55)!important;cursor:pointer;">
    🏙️ ENTER SAMMU CITY (LANDSCAPE MMO)
  </button>
</div>
"""

if 'id="sammuCityBanner"' not in html and '</body>' in html:
    html = html.replace('</body>', city_launch_btn + '\n</body>')
    with open('index.html', 'w', encoding='utf-8') as f:
        f.write(html)
    print("✅ Piece 2 Done: Added 🏙️ ENTER SAMMU CITY button to index.html!")
