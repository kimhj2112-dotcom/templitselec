# templitselec · 템플릿 셀렉

블로그 · 유튜브 롱폼 · 숏폼 · 캐러셀 · 스레드 · 페이스북 광고 · **홈페이지**를 만들 때 **참고할 템플릿 자료 사이트**와 **대표 템플릿 구성**을 모은 사이트.
디자인과 데이터 흐름은 skillallabout(`C:\Users\T470\skillallabout`) 를 이어받았어요.

- 🔗 **템플릿 사이트**: 링크 · 설명 · 대표 이미지(og:image, 없으면 그림 카드) · 무료 여부 · 형식/분야 필터 · 검색
- 🧩 **템플릿 구성**: 하우투 글, H.I.C.C. 대본, 3초 훅 숏폼, 10장 캐러셀, AIDA 광고 등 — 단계별 그림 + 복사
- ⟳ **업데이트**: 누를 때마다 아직 안 본 자료가 회차별로 '새로 들어온' 탭에 쌓임
- ★ **보관함**: 마음에 드는 사이트·구성을 담아 링크/마크다운/JSON으로 내보내기

## 실행
```
python tools/server.py        # http://localhost:8030 (업데이트 시 inbox 재읽기 + 이미지 실시간 수집, 보관함 파일 저장)
```
`index.html` 을 바로 열어도 동작합니다 (업데이트는 `data/data.js` 안의 후보에서).

## 자료 추가
1. 제미나이: `docs/GEMINI_TASK.md` → 결과를 `data/inbox/YYYY-MM-DD-gemini.json`
2. 메타AI(EGO 브라우저): `docs/META_TASK.md` → `data/inbox/YYYY-MM-DD-meta.json`
3. 홈페이지 디자인: `docs/HOMEPAGE_TASK.md` (getdesign.md 참고) → `data/inbox/YYYY-MM-DD-homepage-*.json`
4. `python tools/build.py --thumbs`

※ 같은 날 두 번째 수집은 파일 이름을 `YYYY-MM-DDb-...` 처럼 지으면 업데이트에 먼저 나와요.

직접 고칠 때는 `data/sites.json`(처음부터 보임) · `data/pool.json`(업데이트 후보) · `data/structures.json`(구성).
