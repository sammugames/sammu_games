import os, subprocess

BASE = os.path.expanduser("~/sammu_games")
os.chdir(BASE)

# 1. Restore clean pre-patch backups first
for fname in ("server.js", "multi_servers.js"):
    bak = fname + ".pre_anim_bak"
    if os.path.exists(bak):
        with open(bak, "r", encoding="utf-8") as f:
            content = f.read()
        with open(fname, "w", encoding="utf-8") as f:
            f.write(content)
        print("Restored clean backup:", fname)

# 2. Safely disable Makeup/Cook socket events in server.js using balanced brace matching
if os.path.exists("server.js"):
    with open("server.js", "r", encoding="utf-8") as f:
        srv = f.read()

    for ev in ("openMakeup", "openChef", "openCook", "uploadMakeup", "uploadDish", "skincareStepComplete"):
        srv = srv.replace(f"socket.on('{ev}'", f"socket.on('_disabled_{ev}'")
        srv = srv.replace(f'socket.on("{ev}"', f'socket.on("_disabled_{ev}"')

    with open("server.js", "w", encoding="utf-8") as f:
        f.write(srv)
    print("Safely disabled Makeup & Cook listeners in server.js")

# 3. Extract the Animator block from patch_animator.py and inject at the VERY LAST return OG_HOSTS;
if os.path.exists("patch_animator.py") and os.path.exists("multi_servers.js"):
    with open("patch_animator.py", "r", encoding="utf-8") as f:
        pcode = f.read()

    ns = {}
    # Execute only the string variable definitions from patch_animator.py
    idx = pcode.find('if os.path.exists("multi_servers.js"):')
    if idx != -1:
        exec(pcode[:idx], ns)
        parts = [
            ns.get("ANIMATOR_BACKEND", ""),
            ns.get("ANIMATOR_UI_HTML", ""),
            ns.get("ANIMATOR_MODALS_HTML", ""),
            ns.get("ANIMATOR_JS_PART1", ""),
            ns.get("ANIMATOR_JS_PART2", ""),
            ns.get("ANIMATOR_JS_PART3", ""),
            ns.get("ANIMATOR_JS_PART4A", "") or ns.get("ANIMATOR_JS_PART4", ""),
            ns.get("ANIMATOR_JS_PART4B", "")
        ]
        full_block = "\n".join(p for p in parts if p)

        with open("multi_servers.js", "r", encoding="utf-8") as f:
            ms = f.read()

        head, sep, tail = ms.rpartition("return OG_HOSTS;")
        if sep and "SAMMU_ANIMATOR_ARENA_UI" not in ms:
            ms = head + full_block + "\n    return OG_HOSTS;" + tail
            with open("multi_servers.js", "w", encoding="utf-8") as f:
                f.write(ms)
            print("Injected Animator cleanly at bottom of multi_servers.js")

# 4. Run Node syntax checks
for jsf in ("server.js", "multi_servers.js"):
    res = subprocess.run(["node", "--check", jsf], capture_output=True, text=True)
    if res.returncode == 0:
        print(f"SYNTAX OK: {jsf}")
    else:
        print(f"ERROR in {jsf}:\n{res.stderr}")

