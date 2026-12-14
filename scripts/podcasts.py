"""Builds sol-podcasts.json: latest episodes from Spanish-learning podcast RSS feeds. Run daily by GitHub Actions."""
import json, re, sys, urllib.request, xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
SHOWS = [
  ("duolingo","Duolingo Spanish Podcast","A2–B1","True stories told in easy Spanish with English narration. Perfect for your level.","https://anchor.fm/s/fc714074/podcast/rss"),
  ("dreaming","Dreaming Spanish Podcast","A1–A2","Relaxed beginner chats. All in Spanish, spoken slowly and clearly.","https://rss.buzzsprout.com/2404122.rss"),
  ("simplestories","Simple Stories in Spanish","A2","Short, simple stories told slowly. Great for listening practice.","https://rss.buzzsprout.com/849883.rss"),
  ("simplenews","Simple Spanish News","A2","Real news in A2-level Spanish.","https://anchor.fm/s/106ca3e40/podcast/rss"),
  ("falsebeginners","Spanish for False Beginners","A1–A2","Slow, clear Spanish for people who know the basics.","https://rss.buzzsprout.com/2437041.rss"),
  ("coffeebreak","Coffee Break Spanish","A1–B1","A teacher and a student work through Spanish step by step, in English and Spanish.","https://feeds.acast.com/public/shows/985e7c00-8945-4e0d-a4da-b93049180ce1"),
  ("españolistos","Españolistos","A2–B1","Fun conversations about everyday topics between two Spanish speakers.","https://feeds.soundcloud.com/users/soundcloud:users:250273737/sounds.rss"),
  ("easyspanish","Easy Spanish Podcast","A2–B1","Everyday conversations from the Easy Spanish team.","https://feeds.fireside.fm/easyspanish/rss"),
  ("intermediate","Intermediate Spanish Podcast","B1","All-Spanish episodes on culture and life for intermediate learners.","https://rss.buzzsprout.com/2381323.rss"),
  ("notesinspanish","Notes in Spanish Inspired Beginners","A2","A Spanish woman and an English man chat about life in Spain.","https://rss.libsyn.com/shows/19057/destinations/14862.xml"),
  ("hoyhablamos","Hoy Hablamos","B1","A short daily podcast, entirely in Spanish, about language and culture.","https://www.hoyhablamos.com/category/podcast/feed/"),
  ("unlimited","Unlimited Spanish","B1","Stories and grammar in natural Spanish from Spain.","https://rss.libsyn.com/shows/73741/destinations/320894.xml"),
]
NS = {"itunes":"http://www.itunes.com/dtds/podcast-1.0.dtd"}
def txt(e, p):
    x = e.find(p, NS); return (x.text or "").strip() if x is not None and x.text else ""
out = []
for sid, name, level, blurb, url in SHOWS:
    try:
        req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0 (podcast reader)"})
        root = ET.fromstring(urllib.request.urlopen(req, timeout=40).read())
        ch = root.find("channel")
        img = ch.find("itunes:image", NS); img = img.get("href") if img is not None else ""
        eps = []
        for it in ch.findall("item"):
            enc = it.find("enclosure")
            if enc is None or not enc.get("url"): continue
            desc = re.sub(r"<[^>]+>", " ", txt(it, "itunes:summary") or txt(it, "description"))
            desc = re.sub(r"\s+", " ", desc).strip()[:220]
            try: date = parsedate_to_datetime(txt(it, "pubDate")).strftime("%Y-%m-%d")
            except Exception: date = ""
            eps.append({"t": txt(it, "title"), "d": date, "dur": txt(it, "itunes:duration"), "u": enc.get("url"), "s": desc})
            if len(eps) >= 30: break
        if eps: out.append({"id": sid, "name": name, "level": level, "blurb": blurb, "img": img, "eps": eps})
        print(f"{name}: {len(eps)}", file=sys.stderr)
    except Exception as e:
        print(f"{name}: FAILED {e}", file=sys.stderr)
json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else "sol-podcasts.json", "w"), ensure_ascii=False)
