with open('server.js', 'r', encoding='utf-8') as f:
    s = f.read()

s = s.replace('"🐍 Python Bot"', '"Sammu\'s Bot"').replace('"🐍 Arcade Bot"', '"Sammu\'s Bot"')

with open('server.js', 'w', encoding='utf-8') as f:
    f.write(s)

print("✅ Merged Python Bot & Arcade Bot into Sammu's Bot!")
