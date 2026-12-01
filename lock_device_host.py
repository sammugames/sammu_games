with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

# 1. Change Vote-Kick cooldown from 5 mins to 1 hour (60 mins) & display 1 hour message
srv = srv.replace("Date.now() + 5 * 60 * 1000", "Date.now() + 60 * 60 * 1000")
srv = srv.replace("kicked from the server for 5 minutes!", "kicked from the server for **1 hour**!")
srv = srv.replace("You can rejoin in 5 minutes.", "You can rejoin in 1 hour.")

# 2. Add persistent Device-ID Creator Lock helper + middleware
device_lock_code = r"""
// ============================================================================
// 🔐 HARDWARE / DEVICE-ID CREATOR HOST LOCK (IMMUNE TO NAME SPOOFING)
// ============================================================================
const CREATOR_DEV_FILE = path.join(__dirname, 'creator_device.json');
let trustedCreatorDevices = new Set();
try {
  if (fs.existsSync(CREATOR_DEV_FILE)) {
    trustedCreatorDevices = new Set(JSON.parse(fs.readFileSync(CREATOR_DEV_FILE, 'utf8')));
  }
} catch (e) {}

function saveTrustedDevices() {
  try { fs.writeFileSync(CREATOR_DEV_FILE, JSON.stringify(Array.from(trustedCreatorDevices), null, 2)); } catch (e) {}
}

function isCreatorDevice(socket) {
  if (!socket) return false;
  const dev = socket.deviceId || socket.trackedDeviceId;
  if (!dev) return false;
  // Auto-bind the very first Samaksh/Sammu device if none saved yet
  const uname = (socket.username || '').trim().toLowerCase();
  if (trustedCreatorDevices.size === 0 && (uname === 'samaksh' || uname === 'sammu')) {
    trustedCreatorDevices.add(dev);
    saveTrustedDevices();
  }
  return trustedCreatorDevices.has(dev);
}

io.on('connection', (socket) => {
  socket.on('registerCreatorDevice', (devId) => {
    if (!devId) return;
    socket.deviceId = String(devId);
    socket.emit('creatorDeviceStatus', isCreatorDevice(socket));
  });

  // Typing #universalbrother in chat binds a new phone/browser to your Creator Device list
  socket.prependListener('chatMessage', (payload) => {
    const raw = (typeof payload === 'object' && payload) ? payload.text : payload;
    if (typeof raw === 'string' && raw.trim() === ADMIN_SECRET_KEY) {
      const dev = socket.deviceId || socket.trackedDeviceId;
      if (dev) {
        trustedCreatorDevices.add(dev);
        saveTrustedDevices();
        socket.emit('creatorDeviceStatus', true);
      }
    }
  });
});
"""

if 'CREATOR_DEV_FILE' not in srv:
    srv = srv.rstrip() + '\n\n' + device_lock_code

# 3. Replace username-based host checks with isCreatorDevice(socket)
srv = srv.replace(
    "const _uClean = (socket.username || (payload && payload.username) || '').trim().toLowerCase();\n                const _isOwner = (_uClean === 'samaksh' || _uClean === 'sammu');\n                if (_isOwner) _srvHosts.set(srvId, socket.id);\n                socket.isServerHost = _isOwner;",
    "if (payload && payload.deviceId) socket.deviceId = String(payload.deviceId);\n                const _isOwner = isCreatorDevice(socket);\n                if (_isOwner) _srvHosts.set(srvId, socket.id);\n                socket.isServerHost = _isOwner;"
)

srv = srv.replace(
    "} else if (finalizedName.toLowerCase() === 'samaksh' || finalizedName.toLowerCase() === 'sammu') {\n            hostId = socket.id;\n            hostUsername = finalizedName;\n        }",
    "} else if (isCreatorDevice(socket)) {\n            hostId = socket.id;\n            hostUsername = finalizedName;\n        }"
)

srv = srv.replace(
    "isHost: ['samaksh', 'sammu'].includes((s.username || '').trim().toLowerCase())",
    "isHost: isCreatorDevice(s)"
)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Piece 1 Done: 1-Hour Vote-Kick & Device-ID Creator Host Lock saved in server.js!")
