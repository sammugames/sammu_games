import re, os

print("🧹 Starting Phase 1: Purging Sammuverse, Sammuverse 3D & Water.io...")

# 1. Clean index.html: strip buttons, modals, script tags & add CSS safeguard
with open('index.html', 'r', encoding='utf-8') as f:
    html = f.read()

# Remove launch buttons & modals for Sammuverse, Sammuverse 3D & Water.io
for pat in [
    r'<button[^>]*>[\s\S]*?(Sammuverse|Sammu\s*Verse|Water\.io|Water\s*IO)[\s\S]*?</button>',
    r'<div[^>]*id=["\'](svModal|sv3dModal|waterIoModal|sammuverseModal|sammuverse3dModal|waterModal)["\'][\s\S]*?</div>\s*</div>',
    r'<script[^>]*src=["\'][^"\']*(sammuverse|water_io|waterio)[^"\']*["\'][^>]*></script>'
]:
    html = re.sub(pat, '', html, flags=re.IGNORECASE)

# Add CSS & DOM cleaner safeguard so dynamically injected buttons/modals for those 3 never appear
purge_guard = """<style id="phase1PurgeCss">
  #svModal, #sv3dModal, #waterIoModal, #sammuverseModal, #sammuverse3dModal, #waterModal,
  #btnLaunchSammuverse, #btnLaunchSv3d, #btnLaunchWaterIo, [id*="waterIo"], [id*="sv3d"] {
    display: none !important;
  }
</style>
<script>
(function(){
  if (window._phase1PurgeActive) return;
  window._phase1PurgeActive = true;
  setInterval(function(){
    document.querySelectorAll('button').forEach(function(b){
      if (/Sammuverse|Sammu\s*Verse|Water\.io|Water\s*IO/i.test(b.textContent || '')) b.remove();
    });
    ['svModal','sv3dModal','waterIoModal','sammuverseModal','sammuverse3dModal','waterModal'].forEach(function(id){
      var el = document.getElementById(id);
      if (el) el.remove();
    });
  }, 800);
})();
</script>"""

if 'phase1PurgeCss' not in html and '</head>' in html:
    html = html.replace('</head>', purge_guard + '\n</head>')

with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)
print("✅ Cleaned index.html!")

# 2. Clean server.js & multi_servers.js: disable/neutralize sv:, sv3d:, and water: socket events
for fname in ['server.js', 'multi_servers.js']:
    if not os.path.exists(fname):
        continue
    with open(fname, 'r', encoding='utf-8') as f:
        code = f.read()
    orig = code
    code = re.sub(r"socket\.on\(\s*['\"](sv:|sv3d:|water:|waterIo:)([^'\"]+)['\"]", r"socket.on('disabled_\1\2'", code)
    if code != orig:
        with open(fname, 'w', encoding='utf-8') as f:
            f.write(code)
        print(f"✅ Neutralized old Sammuverse/Water.io socket handlers in {fname}!")

print("🎉 Phase 1 Complete! Ready for Phase 2 (Custom Avatars & Sammu City Core).")
