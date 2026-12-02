import re

with open('multi_servers.js', 'r', encoding='utf-8') as f:
    ms = f.read()

# 1. Remove the leftover Upstash override block that called deleted forcePullFromUpstash()
ms = re.sub(
    r"// ============================================================================\s*// ☁️ NATIVE HTTPS UPSTASH FIX[\s\S]*?forcePullFromUpstash\(\);\s*",
    "",
    ms
)

# 2. Remove the leftover Upstash bandwidth saver interval referencing deleted svPlayerStats
ms = re.sub(
    r"// ============================================================================\s*// 🚀 UPSTASH BANDWIDTH SAVER[\s\S]*?\}, 15000\);\s*",
    "",
    ms
)

with open('multi_servers.js', 'w', encoding='utf-8') as f:
    f.write(ms)

print("✅ Removed leftover SammuVerse Upstash calls from multi_servers.js!")
