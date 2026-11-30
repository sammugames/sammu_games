import re, time

h = open('index.html', encoding='utf-8').read()
h = re.sub(r'<script[^>]+src=["\']/secret_terminal\.js[^"\']*["\'][^>]*></script>', '', h)
v = str(int(time.time()))
if '/cyber_lab.js' not in h:
    h = h.replace('</body>', f'<script defer src="/cyber_lab.js?v={v}"></script>\n</body>')
open('index.html', 'w', encoding='utf-8').write(h)

srv = open('server.js', encoding='utf-8').read()
srv = re.sub(r'// === TOP-SECRET SUPER-HOST WEB TERMINAL[\s\S]*$', '', srv)
open('server.js', 'w', encoding='utf-8').write(srv)
print('✅ Cyber-Lab linked in index.html & cleaned server.js!')
