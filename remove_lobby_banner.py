import re

with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# 1. Remove any #svHeroLauncher block or text if hardcoded in index.html
html = re.sub(r'<div[^>]*id=["\']svHeroLauncher["\'][\s\S]*?</div>\s*</div>', '', html)
html = re.sub(r'<div[^>]*>[\s\S]{0,400}SAMMU CITY MMO \(LANDSCAPE OPEN WORLD\)[\s\S]{0,400}</div>', '', html)

# 2. Add a clean CSS rule so no leftover script can re-create #svHeroLauncher inside the lobby
hide_css = """
<style id="cleanLobbyBannerCss">
  #svHeroLauncher, #svMainArenaBtn, [id*="HeroLauncher"] {
    display: none !important;
  }
</style>
"""
if 'cleanLobbyBannerCss' not in html and '</head>' in html:
    html = html.replace('</head>', hide_css + '\n</head>')

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print("✅ Removed the Sammu City banner from inside the lobby!")
