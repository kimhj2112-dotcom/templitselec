# -*- coding: utf-8 -*-
"""templitselec 로컬 서버  →  http://localhost:8030

사용법:  python tools/server.py  [포트]

- 사이트 파일을 그대로 보여 주고
- GET  /api/update?seen=id1,id2&n=6   inbox를 다시 읽어 아직 안 본 템플릿을 n개 돌려줌 (대표 이미지도 그때 가져옴)
- GET  /api/collected                 보관함(data/collected.json) 읽기
- POST /api/collect  {"items":[...]}  보관함 저장
서버 없이 index.html 을 바로 열어도 업데이트는 동작한다(data/data.js 안의 후보 사용, 이미지 실시간 수집만 빠짐).
"""
import json, os, sys, webbrowser
from concurrent.futures import ThreadPoolExecutor
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B  # noqa: E402

COLLECTED = os.path.join(B.DATA, "collected.json")
FAILED = set()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=B.ROOT, **kw)

    def log_message(self, fmt, *args):
        if "/api/" in (args[0] if args else ""):
            super().log_message(fmt, *args)

    def _json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        if self.path.endswith((".js", ".json", ".html", "/")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/update":
            q = parse_qs(u.query)
            seen = set(",".join(q.get("seen", [""])).split(","))
            n = max(1, min(20, int((q.get("n") or ["6"])[0])))
            data = B.build(verbose=False)  # 새로 넣은 inbox 파일 반영
            fresh = [s for s in data["pool"] if s["id"] not in seen][:n]
            thumbs = {s["id"]: data["thumbs"][s["id"]] for s in fresh if s["id"] in data["thumbs"]}
            todo = [s for s in fresh if s["id"] not in data["thumbs"] and s["id"] not in FAILED]
            with ThreadPoolExecutor(6) as ex:
                for s, t in zip(todo, ex.map(lambda x: B.fetch_thumb(x, timeout=6), todo)):
                    if t:
                        thumbs[s["id"]] = t
                    else:
                        FAILED.add(s["id"])  # 막힌 사이트는 서버를 끌 때까지 다시 시도하지 않음
            if thumbs:
                B.build(verbose=False)
            left = len([s for s in data["pool"] if s["id"] not in seen]) - len(fresh)
            return self._json({"items": fresh, "thumbs": thumbs, "remaining": left,
                               "structures": data["structures"]})
        if u.path == "/api/collected":
            items = []
            if os.path.exists(COLLECTED):
                items = json.load(open(COLLECTED, encoding="utf-8")).get("items", [])
            return self._json({"items": items})
        return super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path != "/api/collect":
            return self._json({"error": "not found"}, 404)
        length = int(self.headers.get("Content-Length") or 0)
        try:
            doc = json.loads(self.rfile.read(length) or b"{}")
            items = doc.get("items", [])
            assert isinstance(items, list)
        except Exception:
            return self._json({"error": "잘못된 JSON"}, 400)
        with open(COLLECTED, "w", encoding="utf-8") as f:
            json.dump({"items": items}, f, ensure_ascii=False, indent=1)
        return self._json({"ok": True, "count": len(items)})


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    port = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].isdigit() else 8030
    B.build()
    url = f"http://localhost:{port}/"
    print(f"templitselec 서버: {url}  (끄려면 Ctrl+C)")
    if "--no-open" not in sys.argv:
        webbrowser.open(url)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()


if __name__ == "__main__":
    main()
