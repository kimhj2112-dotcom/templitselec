# 제미나이 작업 지시서 — templitselec 템플릿 자료 수집 (유튜브 · 웹검색)

> 아래 박스 안 내용을 gemini.google.com 에 그대로 붙여 넣으세요. 나온 JSON을 `data/inbox/YYYY-MM-DD-gemini.json` 으로 저장 → `python tools/build.py --thumbs`
> 이미 사이트에 있는 주소(data/sites.json, data/pool.json)는 빼 달라고 덧붙이면 중복이 줄어요.

```text
Google 검색과 YouTube 검색을 사용해 줘 (사용자가 명시적으로 요청하는 거야).

나는 블로그 글, 유튜브 롱폼, 숏폼(쇼츠/릴스/틱톡)을 만들 때 참고할 "템플릿 자료"를 모으는 사이트를 만들고 있어.

1) 템플릿 자료를 모을 수 있는 사이트를 찾아 줘. 분야별로: 블로그 글 구성/템플릿, 유튜브 롱폼 대본·썸네일 템플릿, 숏폼 영상 템플릿(CapCut, Canva 등), 썸네일·디자인 템플릿, 대본/훅 문구 모음, 한국 서비스(미리캔버스, 망고보드, 네이버 블로그 등) 포함. 유튜브 영상 설명란에서 자주 추천되는 사이트도 포함.
2) 블로그 / 롱폼 / 숏폼 각각에 대해 많이 참조되는 "대표적인 템플릿 구성"(예: 훅-문제-해결-CTA 같은 단계 구조)을 3~4개씩 정리해 줘. 출처가 된 글이나 영상 링크도.

주소는 지어내지 말고 검색으로 확인된 https:// 주소만 써 줘. 결과는 아래 JSON 하나로만 출력해 줘(코드블록).
{"sites":[{"name":"","url":"https://...","category":"blog|longform|shortform|thumbnail|script|design|korean","desc":"한국어 한 줄 설명","free":"무료|부분무료|유료","found_from":"검색어 또는 영상 제목"}],
 "structures":[{"format":"blog|longform|shortform","name":"","steps":["",""],"tip":"","source_url":"https://..."}]}
sites는 25개 이상.
```
