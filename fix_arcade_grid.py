import re, time

with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

# 1. Fix the missing [1,2,3,4] before .map(n => ...)
js = js.replace("gap:6px;\">' +.map(n =>", "gap:6px;\">' + [1,2,3,4].map(n =>")

# 2. Hide Ready & Arcade pills on the server browser screen until a server is joined
hide_on_browser = """
    const srvOverlay = document.getElementById('srvBrowserOverlay');
    const onBrowser = srvOverlay && srvOverlay.style.display !== 'none';
    const rBtn = document.getElementById('sammuAfkToggleBtn');
    const aBtn = document.getElementById('sammuArcadeLauncherBtn');
    if (rBtn) rBtn.style.setProperty('display', onBrowser ? 'none' : 'inline-flex', 'important');
    if (aBtn) aBtn.style.setProperty('display', onBrowser ? 'none' : 'inline-flex', 'important');
"""
js = js.replace("function setupUI() {", "function setupUI() {\n" + hide_on_browser)

with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
    f.write(js)

# 3. Bump cache version in index.html so mobile Chrome reloads sammu_arcade_ui.js immediately
v = str(int(time.time()))
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()
html = re.sub(r'/sammu_arcade_ui\.js(\?v=\d+)?', f'/sammu_arcade_ui.js?v={v}', html)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)

print(f"✅ Fixed Arcade grid & hid pills on server browser (v={v})!")
