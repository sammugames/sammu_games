import os, shutil, time, datetime

DB_FILES = ['servers_db.json', 'sammuverse_stats.json', 'sammu_economy.json', 'ai_banks_cache.json']
os.makedirs('backups', exist_ok=True)

def backup_dbs():
    ts = datetime.datetime.now().strftime('%Y%m%d_%H%M')
    copied = 0
    for f in DB_FILES:
        if os.path.exists(f):
            shutil.copy2(f, f'backups/{ts}_{f}')
            copied += 1
    # Keep only the latest 20 backup files so phone storage stays clean
    all_b = sorted(os.listdir('backups'))
    for old in all_b[:-20]:
        os.remove(os.path.join('backups', old))
    print(f'[{ts}] 🛡️ Backed up {copied} database files safely.')

if __name__ == '__main__':
    print('🐍 Sammu Games Python Guardian active (Backing up every 30 mins)...')
    while True:
        backup_dbs()
        time.sleep(1800)
