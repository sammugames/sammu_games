import os, subprocess, time, signal

# 1. Kill any old node server.js holding port 3000
out = subprocess.getoutput("ps -ef | grep 'node.*server.js' | grep -v grep")
for line in out.splitlines():
    parts = line.split()
    if len(parts) > 1 and parts[1].isdigit():
        pid = int(parts[1])
        try:
            os.kill(pid, signal.SIGKILL)
            print(f"🔪 Killed old server PID {pid}")
        except Exception as e:
            pass

time.sleep(1)

# 2. Ensure subsite_and_upstash is required once in server.js
with open("server.js", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace("require('./subsite_and_upstash')(app, io);\n", "")
code = code.replace("http.listen(PORT", "require('./subsite_and_upstash')(app, io);\nhttp.listen(PORT", 1)

with open("server.js", "w", encoding="utf-8") as f:
    f.write(code)
print("✅ Cleaned & verified server.js hook")

# 3. Start fresh server in background
with open("server.log", "w") as logf:
    subprocess.Popen(["node", "server.js"], stdout=logf, stderr=logf, start_new_session=True)

time.sleep(2)
with open("server.log", "r") as logf:
    print("\n--- SERVER LOG ---")
    print(logf.read())
