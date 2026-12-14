"""Generates natural neural-voice MP3s for every Spanish string in Sol.
Usage: python make_audio.py strings.json outdir
strings.json: [[text, voice], ...]. Files are named by a 64-bit FNV-1a hash of the audio key (see akey),
which the app computes the same way. Existing files are skipped, so it is safe to re-run."""
import asyncio, json, os, sys, re
import edge_tts

LBL = r"^[A-ZÁÉÍÓÚÑ][A-Za-z0-9_áéíóúñ]+: "

def spoken(t):
    return re.sub(LBL, "", t.split("|")[0].strip())

def akey(t):
    t = spoken(t)
    t = re.sub(r"[\"“”«»]", "", t)
    return re.sub(r"\s+", " ", t).strip().lower()

def fnv64(s):
    h = 0xcbf29ce484222325
    for b in s.encode("utf-8"):
        h ^= b
        h = (h * 0x100000001b3) & 0xFFFFFFFFFFFFFFFF
    return format(h, "016x")

async def one(sem, text, voice, path, stats):
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, voice, rate="-8%").save(path + ".tmp")
                os.replace(path + ".tmp", path); stats["ok"] += 1; return
            except Exception as e:
                await asyncio.sleep(2 + attempt * 3)
        stats["fail"].append(text)

async def main():
    items = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
    jobs, keys = {}, {}
    for text, voice in items:
        k = akey(text)
        if not k or k in keys: continue
        keys[k] = fnv64(k)
        p = os.path.join(out, keys[k] + ".mp3")
        if not os.path.exists(p): jobs[p] = (spoken(text), voice)
    print(f"{len(keys)} clips, {len(jobs)} to make", flush=True)
    sem = asyncio.Semaphore(8); stats = {"ok": 0, "fail": []}
    tasks = [one(sem, t, v, p, stats) for p, (t, v) in jobs.items()]
    for i in range(0, len(tasks), 200):
        await asyncio.gather(*tasks[i:i + 200]); print(f"  {min(i + 200, len(tasks))}/{len(tasks)}", flush=True)
    have = sorted(h for h in keys.values() if os.path.exists(os.path.join(out, h + ".mp3")))
    json.dump(have, open(os.path.join(out, "index.json"), "w"))
    print("done", stats["ok"], "failed", len(stats["fail"]), stats["fail"][:5])

asyncio.run(main())
