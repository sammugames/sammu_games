import re
with open('multi_servers.js', 'r', encoding='utf-8') as f:
    ms = f.read()
ms = re.sub(r"if\s*\(\s*!srvId\s*\|\|\s*typeof\s+txt\s*!==\s*'string'\s*\|\|\s*txt\.trim\(\)\.toLowerCase\(\)\s*===\s*'!(zombie|bluff|island|court)'", "if (false && 'disabled'", ms)
ms = re.sub(r"if\s*\(\s*cmd\s*===\s*'!(boss|heist)'", "if (false && 'disabled'", ms)
with open('multi_servers.js', 'w', encoding='utf-8') as f:
    f.write(ms)
print("✅ Piece 1 Done!")
