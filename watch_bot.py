import os
import time
import glob
import signal
import subprocess

WATCH_EXTS = ("*.js", "*.html", ".env")
CHECK_SEC = 2
server_proc = None

def get_snapshot():
    snap = {}
    for ext in WATCH_EXTS:
        for f in glob.glob(ext):
            try:
                snap[f] = os.path.getmtime(f)
            except OSError:
                pass
    return snap

def kill_old_servers():
    global server_proc
    if server_proc and server_proc.poll() is None:
        server_proc.terminate()
        try:
            server_proc.wait(timeout=3)
        except Exception:
            server_proc.kill()
    out = subprocess.getoutput("ps -ef | grep 'node.*server.js' | grep -v grep")
    for line in out.splitlines():
        parts = line.split()
        if len(parts) > 1 and parts[1].isdigit():
            try:
                os.kill(int(parts[1]), signal.SIGKILL)
            except Exception:
                pass

def start_server():
    global server_proc
    kill_old_servers()
    time.sleep(0.5)
    logf = open("server.log", "w")
    server_proc = subprocess.Popen(
        ["node", "server.js"],
        stdout=logf,
        stderr=logf,
        start_new_session=True
    )
    print(f"🚀 [{time.strftime('%H:%M:%S')}] Sammu Games Server started (PID {server_proc.pid})")

if __name__ == "__main__":
    print("🤖 Python Auto-Update & Watchdog Bot Active!")
    last_snap = get_snapshot()
    start_server()

    while True:
        time.sleep(CHECK_SEC)
        curr_snap = get_snapshot()

        # 1. Auto-restart if any .js / .html / .env file was edited or added
        if curr_snap != last_snap:
            changed = [k for k in curr_snap if curr_snap.get(k) != last_snap.get(k)]
            print(f"🔄 Update detected ({', '.join(changed) or 'file change'}) -> Restarting server...")
            last_snap = curr_snap
            start_server()
            continue

        # 2. Auto-restart if the server ever crashed
        if server_proc and server_proc.poll() is not None:
            print("⚠️ Server stopped unexpectedly -> Auto-restarting...")
            start_server()
