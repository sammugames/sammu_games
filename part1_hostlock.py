with open('server.js', 'r', encoding='utf-8') as f:
    srv = f.read()

srv = srv.replace(
    "if (!_srvHosts.has(srvId)) _srvHosts.set(srvId, socket.id);\n                socket.isServerHost = (_srvHosts.get(srvId) === socket.id);",
    "const _uClean = (socket.username || (payload && payload.username) || '').trim().toLowerCase();\n                const _isOwner = (_uClean === 'samaksh' || _uClean === 'sammu');\n                if (_isOwner) _srvHosts.set(srvId, socket.id);\n                socket.isServerHost = _isOwner;"
)

srv = srv.replace(
    "} else if (players.length === 0) {\n            hostId = socket.id;\n            hostUsername = finalizedName;\n        }",
    "} else if (finalizedName.toLowerCase() === 'samaksh' || finalizedName.toLowerCase() === 'sammu') {\n            hostId = socket.id;\n            hostUsername = finalizedName;\n        }"
)

srv = srv.replace(
    "isHost: (_srvHosts.get(srvId) === sid) || (sid === callerSocket.id)",
    "isHost: ['samaksh', 'sammu'].includes((s.username || '').trim().toLowerCase())"
)

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(srv)

print("✅ Part 1 Done: Host Admin Panel locked strictly to Samaksh & Sammu!")
