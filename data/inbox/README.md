# inbox — 제미나이 · 메타AI 수집 결과 넣는 곳

- 파일 이름: `YYYY-MM-DD-gemini.json`, `YYYY-MM-DD-meta.json` (이름에 gemini/meta가 있으면 출처 배지가 붙어요)
- 형식: `docs/GEMINI_TASK.md`, `docs/META_TASK.md` 의 JSON. 답변을 ```json 코드블록째 붙여 넣어도 괜찮아요.
- `python tools/build.py --thumbs` 를 돌리면 새 사이트는 **업데이트 후보**로, 새 구성은 **템플릿 구성**에 붙어요.
- 서버(`python tools/server.py`)를 켜 두었다면 빌드 없이 **업데이트** 버튼만 눌러도 반영돼요.
