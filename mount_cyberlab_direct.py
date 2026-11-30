import re

cl_js = open('public/cyber_lab.js', encoding='utf-8').read()

# Also hook clicking the chat Send button so mobile virtual keyboards trigger !cyberlab & !cmatrix 100% of the time!
mobile_hook = """
document.addEventListener('click', function(e) {
  const btn = e.target && e.target.closest ? e.target.closest('button') : null;
  if (!btn) return;
  const txt = (btn.textContent || '').trim().toLowerCase();
  if (txt === 'send' || txt === '➤' || btn.id === 'sendBtn') {
    const inp = document.querySelector('#msgInput, #chatInput, input[placeholder*="message" i], input[placeholder*="type" i]');
    if (!inp) return;
    const val = (inp.value || '').trim().toLowerCase();
    if (val === '!cyberlab' || val.startsWith('!cyberlab ')) {
      e.preventDefault(); e.stopImmediatePropagation();
      inp.value = '';
      document.getElementById('cyberLabModal').style.display = 'flex';
    } else if (val === '!cmatrix') {
      e.preventDefault(); e.stopImmediatePropagation();
      inp.value = '';
      if (typeof socket !== 'undefined') socket.emit('triggerRoomCmatrix');
      else window.triggerMatrixRain(5000, 'You');
    }
  }
}, true);
"""

full_inline = f'<script id="sammuCyberLabInline">\n{cl_js}\n{mobile_hook}\n</script>'

h = open('index.html', encoding='utf-8').read()
h = re.sub(r'<script[^>]+src=["\']/cyber_lab\.js[^"\']*["\'][^>]*></script>', '', h)
h = re.sub(r'<script id="sammuCyberLabInline">[\s\S]*?</script>', '', h)
h = h.replace('</body>', full_inline + '\n</body>')
open('index.html', 'w', encoding='utf-8').write(h)
print('✅ Inlined Cyber-Lab v4.0 + Mobile Send-Button hook directly into index.html!')
