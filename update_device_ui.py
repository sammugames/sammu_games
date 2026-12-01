with open('public/sammu_arcade_ui.js', 'r', encoding='utf-8') as f:
    js = f.read()

# Replace username check on frontend with backend-verified Device-ID flag
js = js.replace(
    "const myName = (window._savedUname || localStorage.getItem('sammu_username') || localStorage.getItem('username') || '').trim().toLowerCase();\n    if (myName && myName !== 'samaksh' && myName !== 'sammu') {",
    "if (!window._isVerifiedCreatorDevice) {"
)

device_client_hook = """
// === DEVICE-ID CREATOR VERIFICATION ===
(function() {
  const sendDev = setInterval(function() {
    if (typeof socket === 'undefined' || window._devIdSent) return;
    window._devIdSent = true;
    clearInterval(sendDev);

    const devId = localStorage.getItem('sammu_dev_uid') || '';
    if (devId) socket.emit('registerCreatorDevice', devId);

    socket.on('creatorDeviceStatus', function(isCreator) {
      window._isVerifiedCreatorDevice = Boolean(isCreator);
      if (isCreator) {
        document.querySelectorAll('[id*="host"], [id*="Host"], [class*="host-panel"], [class*="admin"]').forEach(function(el) {
          el.style.removeProperty('display');
        });
      }
    });
  }, 300);
})();
"""

if '_isVerifiedCreatorDevice' not in js:
    js = js.rstrip() + '\n\n' + device_client_hook

with open('public/sammu_arcade_ui.js', 'w', encoding='utf-8') as f:
    f.write(js)

print("✅ Piece 2 Done: Frontend now enforces Device-ID Host Lock!")
