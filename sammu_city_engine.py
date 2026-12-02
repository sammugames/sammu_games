import sys, json, os, random, time

DB_FILE = 'sammu_city.json'

DEFAULT_DB = {
    "players": {},
    "gangs": {},
    "turfs": {
        "downtown": {"name": "🏙️ Downtown Plaza", "ownerGang": None, "income": 40},
        "empire": {"name": "🏢 Empire District", "ownerGang": None, "income": 75},
        "turf": {"name": "⚔️ Bloodline Turf", "ownerGang": None, "income": 100},
        "highway": {"name": "🏎️ Neon Highway", "ownerGang": None, "income": 60}
    },
    "activeEvent": None
}

PROPERTIES = {
    "neon_cafe": {"name": "☕ Neon Cafe", "cost": 300, "rate": 25},
    "cyber_arcade": {"name": "🕹️ Cyber Arcade", "cost": 700, "rate": 65},
    "phonk_club": {"name": "🎧 Phonk VIP Club", "cost": 1500, "rate": 150},
    "gold_vault": {"name": "🏦 Skyline Gold Vault", "cost": 3500, "rate": 380}
}

def load_db():
    if os.path.exists(DB_FILE):
        try:
            with open(DB_FILE, 'r', encoding='utf-8') as f:
                data = json.load(f)
                for k, v in DEFAULT_DB.items():
                    if k not in data:
                        data[k] = v
                return data
        except Exception:
            pass
    return json.loads(json.dumps(DEFAULT_DB))

def save_db(db):
    with open(DB_FILE, 'w', encoding='utf-8') as f:
        json.dump(db, f, indent=2)

def ensure_player(db, uname, is_creator=False):
    key = uname.strip().lower()
    if key not in db["players"]:
        db["players"][key] = {
            "username": uname.strip(),
            "avatar": "mahavishnu" if is_creator else "citizen_biker",
            "gang": None,
            "props": [],
            "kills": 0,
            "maxHp": 250 if is_creator else 100,
            "lastCollect": time.time()
        }
    p = db["players"][key]
    if is_creator:
        p["maxHp"] = 250
    elif p["avatar"] == "mahavishnu":
        p["avatar"] = "citizen_biker"
        p["maxHp"] = 100
    return p

def handle_action(payload):
    db = load_db()
    act = payload.get("action")
    uname = payload.get("username", "Player").strip()
    is_creator = bool(payload.get("isCreator", False))
    p = ensure_player(db, uname, is_creator)
    key = uname.lower()

    if act == "init":
        save_db(db)
        return {"ok": True, "player": p, "gangs": db["gangs"], "turfs": db["turfs"], "props": PROPERTIES}

    elif act == "setAvatar":
        av = payload.get("avatar", "citizen_biker")
        if av == "mahavishnu" and not is_creator:
            return {"ok": False, "msg": "🔱 Mahavishnu OP+ is locked strictly to the Creator!"}
        p["avatar"] = av
        p["maxHp"] = 250 if av == "mahavishnu" else (130 if av == "moon_medic" else 115)
        save_db(db)
        return {"ok": True, "player": p, "msg": f"Equipped {av.upper()}!"}

    elif act == "createGang":
        gname = str(payload.get("gangName", "")).strip()[:16]
        gtag = str(payload.get("gangTag", "")).strip().upper()[:4]
        if len(gname) < 2 or len(gtag) < 2:
            return {"ok": False, "msg": "Gang name & 2-4 letter tag required!"}
        if p["gang"]:
            return {"ok": False, "msg": "Leave your current gang first!"}
        gid = gtag.lower()
        if gid in db["gangs"]:
            return {"ok": False, "msg": f"Tag [{gtag}] is already taken!"}
        db["gangs"][gid] = {"id": gid, "name": gname, "tag": gtag, "leader": uname, "members": [uname], "max": 4}
        p["gang"] = gid
        save_db(db)
        return {"ok": True, "player": p, "gangs": db["gangs"], "msg": f"🏴‍☠️ Created Gang [{gtag}] {gname} (1/4)!"}

    elif act == "joinGang":
        gid = str(payload.get("gangId", "")).strip().lower()
        g = db["gangs"].get(gid)
        if not g:
            return {"ok": False, "msg": "Gang not found!"}
        if p["gang"]:
            return {"ok": False, "msg": "Already in a gang!"}
        if len(g["members"]) >= 4:
            return {"ok": False, "msg": f"Gang [{g['tag']}] is full (4/4 max)!"}
        g["members"].append(uname)
        p["gang"] = gid
        save_db(db)
        return {"ok": True, "player": p, "gangs": db["gangs"], "msg": f"🤝 Joined [{g['tag']}] {g['name']} ({len(g['members'])}/4)!"}

    elif act == "leaveGang":
        gid = p["gang"]
        if gid and gid in db["gangs"]:
            g = db["gangs"][gid]
            g["members"] = [m for m in g["members"] if m.lower() != key]
            if not g["members"]:
                del db["gangs"][gid]
            elif g["leader"].lower() == key:
                g["leader"] = g["members"][0]
        p["gang"] = None
        save_db(db)
        return {"ok": True, "player": p, "gangs": db["gangs"], "msg": "Left gang."}

    elif act == "buyProp":
        pid = payload.get("propId")
        prop = PROPERTIES.get(pid)
        if not prop:
            return {"ok": False, "msg": "Invalid property!"}
        if pid in p["props"]:
            return {"ok": False, "msg": "You already own this business!"}
        p["props"].append(pid)
        save_db(db)
        return {"ok": True, "player": p, "cost": prop["cost"], "msg": f"🏢 Purchased {prop['name']} (+{prop['rate']}🪙/min)!"}

    elif act == "collect":
        now = time.time()
        mins = min(60.0, max(0.0, (now - p.get("lastCollect", now)) / 60.0))
        base_rate = sum(PROPERTIES[x]["rate"] for x in p["props"] if x in PROPERTIES)
        if p["gang"]:
            for t in db["turfs"].values():
                if t.get("ownerGang") == p["gang"]:
                    base_rate += t["income"]
        mult = 1.5 if p["avatar"] == "mahavishnu" else (1.15 if p["avatar"] == "milly_queen" else 1.0)
        earned = int(base_rate * mins * mult)
        p["lastCollect"] = now
        save_db(db)
        return {"ok": True, "earned": earned, "rate": int(base_rate * mult)}

    elif act == "captureTurf":
        tid = payload.get("turfId")
        if tid not in db["turfs"] or not p["gang"]:
            return {"ok": False, "msg": "Join a 4-player Gang first to capture districts!"}
        db["turfs"][tid]["ownerGang"] = p["gang"]
        save_db(db)
        g = db["gangs"].get(p["gang"], {})
        return {"ok": True, "turfs": db["turfs"], "msg": f"⚔️ [{g.get('tag','GANG')}] captured {db['turfs'][tid]['name']}!"}

    elif act == "worldEvent":
        events = [
            {"id": "armored_van", "title": " armored Bank Van spotted in Downtown! (+350🪙)", "reward": 350, "x": 450, "y": 320},
            {"id": "airdrop", "title": "📦 Cyber Supply Drop landed on Neon Highway! (+250🪙)", "reward": 250, "x": 820, "y": 540},
            {"id": "golden_crate", "title": "👑 Royal Tribute Crate spawned in Empire District! (+300🪙)", "reward": 300, "x": 760, "y": 220}
        ]
        ev = random.choice(events)
        db["activeEvent"] = ev
        save_db(db)
        return {"ok": True, "event": ev}

    return {"ok": False, "msg": "Unknown action"}

if __name__ == "__main__":
    raw = sys.argv[1] if len(sys.argv) > 1 else '{"action":"init","username":"Samaksh","isCreator":true}'
    print(json.dumps(handle_action(json.loads(raw))))
