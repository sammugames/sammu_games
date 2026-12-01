import re, time
v = str(int(time.time()))
h = open('index.html', encoding='utf-8').read()
h = re.sub(r'/cyber_lab\.js(\?v=\d+)?', f'/cyber_lab.js?v={v}', h)
open('index.html', 'w', encoding='utf-8').write(h)
print(f'✅ Updated index.html -> /cyber_lab.js?v={v}')
