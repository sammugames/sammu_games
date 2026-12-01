with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

# 1. Remove the orphaned triggerAuto1v1InServer listener at line 3786 that crashed Node 3.5s after joinRoom!
srv = srv.replace(
    "socket.on('joinRoom', () => { if (socket.activeServerId) setTimeout(() => triggerAuto1v1InServer(socket.activeServerId), 3500); });",
    "// Auto-1v1 handled by unified loop"
)

# 2. Make isCreatorDevice 100% crash-proof
srv = srv.replace(
    "function isCreatorDevice(socket) {",
    "function isCreatorDevice(socket) { try {"
)
srv = srv.replace(
    "  return trustedCreatorDevices.has(dev);\n}",
    "  return Boolean(trustedCreatorDevices && trustedCreatorDevices.has(dev)); } catch (e) { return false; }\n}"
)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Fixed joinRoom crash & made isCreatorDevice crash-proof!")
