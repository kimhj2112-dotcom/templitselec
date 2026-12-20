# 메타AI 작업 지시서 — templitselec 템플릿 자료 수집 (인스타그램 · 스레드 · 페이스북)

> EGO 브라우저에서 meta.ai 를 열고 아래 내용을 붙여 넣으세요. 나온 JSON을 `data/inbox/YYYY-MM-DD-meta.json` 으로 저장 → `python tools/build.py --thumbs`

```text
웹 검색을 사용해서 Instagram, Threads, Facebook에서 크리에이터들이 많이 공유하는 "콘텐츠 템플릿 자료 사이트"와 "템플릿 구성"을 조사해 줘.

1) 릴스·쇼츠·카드뉴스·캐러셀·블로그 글을 만들 때 크리에이터들이 추천하는 템플릿 사이트 (예: CapCut 템플릿, Canva, 미리캔버스, 훅 문구 모음 사이트, 릴스 트렌드 오디오 정리 사이트 등). 한국 크리에이터 추천도 포함.
2) Instagram/Threads/Facebook에서 많이 쓰이는 대표 템플릿 구성 (예: 캐러셀 10장 구성, 릴스 3초 훅 구조, 스레드 글 구조, 페이스북 광고 카피 구조)을 3~5개 단계별로.

주소는 실제로 확인된 https:// 주소만 써 줘. 결과는 아래 JSON 하나로만 출력해 줘(코드블록).
{"sites":[{"name":"","url":"https://...","category":"shortform|carousel|thread|design|script|trend|korean","desc":"한국어 한 줄 설명","free":"무료|부분무료|유료","found_from":"어떤 플랫폼/게시물에서 추천됐는지"}],
 "structures":[{"format":"reels|carousel|threads|facebook","name":"","steps":["",""],"tip":"","source_url":"https://..."}]}
sites는 15개 이상.
```
