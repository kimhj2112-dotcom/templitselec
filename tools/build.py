# -*- coding: utf-8 -*-
"""templitselec 데이터 빌드

사용법
  python tools/build.py            # data/*.json + data/inbox/*.json -> data/data.js
  python tools/build.py --thumbs   # 위 작업 + 각 사이트의 대표 이미지(og:image)를 assets/thumbs/ 에 저장

- data/sites.json      처음부터 보이는 템플릿 사이트
- data/pool.json       '업데이트' 버튼을 누르면 몇 개씩 나오는 후보
- data/structures.json 대표 템플릿 구성
- data/inbox/*.json    제미나이·메타AI 수집 결과 (docs/GEMINI_TASK.md, docs/META_TASK.md 형식)
                       -> 새 사이트는 pool 뒤에, 새 구성은 structures 뒤에 붙는다.
"""
import glob, json, os, re, sys, urllib.request, urllib.parse, html
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
THUMBS = os.path.join(ROOT, "assets", "thumbs")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"

CATEGORIES = {
    "blog": ("블로그", "📝"), "longform": ("롱폼·대본", "🎬"), "shortform": ("숏폼", "📱"),
    "thumbnail": ("썸네일", "🖼️"), "carousel": ("캐러셀·인스타", "🗂️"), "thread": ("스레드", "🧵"),
    "script": ("대본·카피", "✍️"), "trend": ("트렌드·음원", "🔥"), "korean": ("한국 서비스", "🇰🇷"),
    "design": ("디자인·소스", "🎨"), "web": ("홈페이지·웹", "🖥️"), "designmd": ("DESIGN.md", "📐"),
}
FORMATS = {
    "blog": "블로그", "longform": "롱폼", "shortform": "숏폼",
    "carousel": "캐러셀", "threads": "스레드", "facebook": "페이스북", "homepage": "홈페이지",
}
# 제미나이·메타AI가 다른 이름을 써도 받아 주기
CAT_ALIAS = {"website": "web", "landing": "web", "homepage": "web", "design-md": "designmd", "reels": "shortform", "shorts": "shortform", "tiktok": "shortform", "threads": "thread",
             "facebook": "script", "copy": "script", "hook": "script", "audio": "trend", "music": "trend",
             "instagram": "carousel", "cardnews": "carousel", "youtube": "longform"}
# 분야만 있고 쓰는 곳(formats)이 없을 때
CAT_FORMATS = {"blog": ["blog"], "longform": ["longform"], "shortform": ["shortform"], "thumbnail": ["longform"],
               "carousel": ["carousel"], "thread": ["threads"], "script": ["longform", "shortform"],
               "trend": ["shortform"], "korean": ["blog", "carousel"], "design": ["shortform", "longform"],
               "web": ["homepage"], "designmd": ["homepage"]}
FMT_ALIAS = {"reels": "shortform", "shorts": "shortform", "tiktok": "shortform", "thread": "threads",
             "instagram": "carousel", "cardnews": "carousel", "youtube": "longform", "fb": "facebook",
             "landing": "homepage", "website": "homepage", "web": "homepage"}


def load(name, key):
    path = os.path.join(DATA, name)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f).get(key, [])


def slug(text):
    s = re.sub(r"https?://(www\.)?", "", text.lower())
    s = re.sub(r"[^a-z0-9가-힣]+", "-", s).strip("-")
    return s[:60] or "item"


def norm_url(u):
    return (u or "").strip().rstrip("/").replace("http://", "https://").replace("://www.", "://").lower()


def who_from(path, doc):
    by = (doc.get("collected_by") or "").lower()
    base = os.path.basename(path).lower()
    if "meta" in by or "meta" in base:
        return "메타AI"
    if "gemini" in by or "gemini" in base:
        return "제미나이"
    return doc.get("collected_by") or "수집"


def split_step(text):
    """'훅: 첫 3초…' 또는 '짧은 도입부 (문제 공감…)' 같은 문장 -> {label, detail}"""
    s = str(text).strip()
    c = s.find(":")
    if 0 < c <= 40 and "(" not in s[:c]:
        return {"label": s[:c].strip()[:32], "detail": s[c + 1:].strip()}
    m = re.match(r"^(.{2,30}?)\s*(?:\(|（|->|→| - |,)", s)
    if m:
        rest = s[len(m.group(1)):].strip()
        rest = re.sub(r"^\(([^()]*)\)$", r"\1", rest).strip(" -→>,")
        return {"label": m.group(1).strip(), "detail": rest}
    if len(s) <= 40:
        return {"label": s, "detail": ""}
    return {"label": s[:24] + "…", "detail": s}


FMT_WORDS = [("shortform", r"쇼츠|숏츠|숏폼|릴스|틱톡|reels?|shorts?|tiktok"), ("longform", r"유튜브|youtube|썸네일|thumbnail|롱폼|인트로|intro"),
             ("blog", r"블로그|blog"), ("carousel", r"카드뉴스|캐러셀|carousel|인스타"), ("threads", r"스레드|threads"),
             ("homepage", r"홈페이지|웹사이트|랜딩|website|landing|웹디자인")]


def guess_formats(s, cat):
    text = f"{s.get('name', '')} {s.get('desc', '')}".lower()
    found = [f for f, pat in FMT_WORDS if re.search(pat, text)]
    return found or CAT_FORMATS.get(cat, ["shortform"])


def read_inbox():
    """inbox 파일들 -> (sites, structures). 코드블록(```json)으로 붙여 넣은 파일도 받는다."""
    sites, structs = [], []
    for path in sorted(glob.glob(os.path.join(DATA, "inbox", "*.json"))):
        raw = open(path, encoding="utf-8").read()
        m = re.search(r"\{.*\}", raw, re.S)
        if not m:
            print(f"  ! JSON을 못 찾음: {os.path.basename(path)}")
            continue
        try:
            doc = json.loads(m.group(0))
        except json.JSONDecodeError as e:
            print(f"  ! JSON 오류 {os.path.basename(path)}: {e}")
            continue
        who = who_from(path, doc)
        batch = os.path.splitext(os.path.basename(path))[0]
        for s in doc.get("sites", []):
            url = (s.get("url") or "").strip()
            if not url.startswith(("http://", "https://")):
                continue
            cat = (s.get("category") or "design").split("|")[0].strip().lower()
            cat = CAT_ALIAS.get(cat, cat if cat in CATEGORIES else "design")
            fmts = s.get("formats") or ([s["format"]] if s.get("format") else [])
            fmts = [FMT_ALIAS.get(f, f) for f in fmts if FMT_ALIAS.get(f, f) in FORMATS] or guess_formats(s, cat)
            sites.append({
                "id": s.get("id") or slug(s.get("name") or url),
                "name": s.get("name") or url, "url": url, "category": cat, "formats": fmts,
                "desc": s.get("desc") or "", "free": s.get("free") or "",
                "found_via": who, "found_from": s.get("found_from") or "", "batch": batch,
            })
        for st in doc.get("structures", []):
            fmt = FMT_ALIAS.get((st.get("format") or "").lower(), (st.get("format") or "").lower())
            if fmt not in FORMATS or not st.get("steps"):
                continue
            steps = [x if isinstance(x, dict) else split_step(x) for x in st["steps"]]
            structs.append({
                "id": st.get("id") or slug(f"{who}-{st.get('name', '')}"), "format": fmt,
                "name": st.get("name") or "이름 없음", "for": st.get("for") or "",
                "steps": steps, "tip": st.get("tip") or "", "source_url": st.get("source_url") or "",
                "found_via": who, "batch": batch,
            })
    return sites, structs


def build(verbose=True):
    sites = load("sites.json", "sites")
    pool = load("pool.json", "sites")
    structures = load("structures.json", "structures")
    in_sites, in_structs = read_inbox()

    seen = {norm_url(s["url"]) for s in sites + pool}
    ids = {s["id"] for s in sites + pool}
    fresh = []
    for s in reversed(in_sites):  # 최근 inbox 파일이 먼저
        key = norm_url(s["url"])
        if key in seen:
            continue
        while s["id"] in ids:
            s["id"] += "-2"
        seen.add(key); ids.add(s["id"]); fresh.append(s)
    fresh.reverse()
    fresh.sort(key=lambda s: s.get("batch", ""), reverse=True)  # 새 수집분이 업데이트에 먼저 나오게
    pool = fresh + pool
    added = len(fresh)
    sids = {s["id"] for s in structures}
    for st in in_structs:
        if st["id"] not in sids:
            structures.append(st); sids.add(st["id"])

    thumbs = {}
    if os.path.isdir(THUMBS):
        for f in sorted(os.listdir(THUMBS)):  # 윈도우·리눅스 순서가 달라 매번 바뀌지 않게
            stem, ext = os.path.splitext(f)
            if ext.lower() in (".jpg", ".jpeg", ".png", ".webp", ".gif"):
                thumbs[stem] = f"assets/thumbs/{f}"

    out = {
        "built_at": date.today().isoformat(),
        "categories": {k: {"label": v[0], "icon": v[1]} for k, v in CATEGORIES.items()},
        "formats": FORMATS,
        "sites": sites, "pool": pool, "structures": structures, "thumbs": thumbs,
    }
    with open(os.path.join(DATA, "data.js"), "w", encoding="utf-8") as f:
        f.write("// python tools/build.py 가 만든 파일 — 직접 고치지 말고 data/*.json 을 고치세요\n")
        f.write("window.TL = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n")
    if verbose:
        print(f"사이트 {len(sites)} · 업데이트 후보 {len(pool)} (inbox에서 새로 {added}) · 구성 {len(structures)} · 이미지 {len(thumbs)}")
    return out


# ── 대표 이미지(og:image) 가져오기 ──────────────────────────────
def _get(url, limit=600_000, timeout=12):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ko,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(limit), r.headers.get("Content-Type", ""), r.geturl()


def find_og_image(page_url, timeout=12):
    body, ctype, final = _get(page_url, timeout=timeout)
    text = body.decode("utf-8", "ignore")
    for pat in (r'<meta[^>]+(?:property|name)=["\'](?:og:image(?::secure_url)?|twitter:image(?::src)?)["\'][^>]*>',):
        for tag in re.findall(pat, text, re.I):
            m = re.search(r'content=["\']([^"\']+)', tag, re.I)
            if m:
                return urllib.parse.urljoin(final, html.unescape(m.group(1).strip()))
    return None


def fetch_thumb(site, force=False, timeout=12):
    os.makedirs(THUMBS, exist_ok=True)
    existing = [f for f in os.listdir(THUMBS) if os.path.splitext(f)[0] == site["id"]]
    if existing and not force:
        return f"assets/thumbs/{existing[0]}"
    try:
        img = find_og_image(site["url"], timeout)
        if not img:
            return None
        data, ctype, _ = _get(img, limit=3_000_000, timeout=timeout)
        ext = {"image/png": ".png", "image/webp": ".webp", "image/gif": ".gif"}.get(ctype.split(";")[0].strip(), ".jpg")
        if len(data) < 800 or not ctype.startswith("image"):
            return None
        name = site["id"] + ext
        with open(os.path.join(THUMBS, name), "wb") as f:
            f.write(data)
        return f"assets/thumbs/{name}"
    except Exception as e:  # 막힌 사이트는 사이트에서 그림 카드로 대신 보여 줌
        print(f"  - {site['id']}: {type(e).__name__}")
        return None


def fetch_all_thumbs(items):
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(8) as ex:
        results = list(ex.map(fetch_thumb, items))
    ok = sum(1 for r in results if r)
    print(f"대표 이미지 {ok}/{len(items)}개 확보 (나머지는 그림 카드로 표시)")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    data = build(verbose=False)
    if "--thumbs" in sys.argv:
        fetch_all_thumbs(data["sites"] + data["pool"])
    build()
