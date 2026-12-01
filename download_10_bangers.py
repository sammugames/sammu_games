import subprocess, os

os.makedirs('public/songs', exist_ok=True)

SONGS = [
    "Expert Jatt Nawab Official Audio",
    "Tenu Lehenga Jass Manak Official Audio",
    "Tu Kitthe Challi Ae Punjabi Song Audio",
    "Morni Banke Guru Randhawa Badhaai Ho Audio",
    "Afghan Jalebi Ya Baba Phantom Audio",
    "Despacito Luis Fonsi Daddy Yankee Audio",
    "Amplifier Imran Khan Official Audio",
    "Kala Chashma Baar Baar Dekho Audio",
    "Malhari Bajirao Mastani Audio",
    "Proper Patola Diljit Dosanjh Badshah Audio"
]

for idx, q in enumerate(SONGS, 1):
    print(f"[{idx}/10] Downloading: {q}...")
    subprocess.run([
        "yt-dlp",
        "-f", "bestaudio[ext=webm]/bestaudio",
        "--extract-audio",
        "--audio-format", "opus",
        "--audio-quality", "64K",
        "--no-playlist",
        "-o", "public/songs/%(title)s.%(ext)s",
        f"ytsearch1:{q}"
    ])

print("✅ All 10 High-Ego-Boost Bangers added to public/songs/!")
