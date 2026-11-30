import re, time

p = 'public/cyber_lab.js'
s = open(p, encoding='utf-8').read()

# Fix the missing array before .forEach in cipher command and bump header to v3.3
s = s.replace('.forEach(s => {', '[1, 3, 5, 7, 13, 23].forEach(s => {')
s = s.replace('SAMMU CYBER-LAB v3.2', 'SAMMU CYBER-LAB v3.3')
open(p, 'w', encoding='utf-8').write(s)

v = str(int(time.time()))
h = open('index.html', encoding='utf-8').read()
h = re.sub(r'/cyber_lab\.js(\?v=\d+)?', f'/cyber_lab.js?v={v}', h)
open('index.html', 'w', encoding='utf-8').write(h)
print(f'✅ Fixed cyber_lab.js v3.3 (v={v})!')
