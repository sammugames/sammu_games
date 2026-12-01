with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

# Ensure typing #universalbrother immediately saves Device ID AND unlocks Host Panel
old_pin_block = """      if (dev) {
        trustedCreatorDevices.add(dev);
        saveTrustedDevices();
        socket.emit('creatorDeviceStatus', true);
      }"""

new_pin_block = """      if (dev) {
        trustedCreatorDevices.add(dev);
        saveTrustedDevices();
      }
      socket.isServerHost = true;
      socket.emit('creatorDeviceStatus', true);
      socket.emit('initRole', { isHost: true, gameData });"""

srv = srv.replace(old_pin_block, new_pin_block)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Piece 1 Done: #universalbrother now immediately unlocks Host Panel & saves Device ID!")
