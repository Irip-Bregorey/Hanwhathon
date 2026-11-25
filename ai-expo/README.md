# 한화 계열사 소개 데모

이 문서의 2~6층 데모는 `/legacy.html`에서 실행됩니다. 기본 주소에는 공동 개발용 HANWHA UNIVERSE가 열립니다. 공동 개발은 [저장소 README](../README.md)를 참고하세요.

Three.js로 만든 로컬 3D 전시입니다. 1층 로비에서 2~6층 전시로 이동합니다. 6층 옥상에는 도시 전망과 누리호 발사 시연이 있습니다. 전시 체험은 데모용 예시입니다. [한화 계열사 목록](https://www.hanwha.com/companies.do)

## 실행

Windows에서는 이 폴더의 **Start-Expo.cmd**를 두 번 클릭합니다. Node.js 20.19+ 또는 22.12+가 필요합니다. 처음 실행할 때 의존성이 없다면 설치합니다. 새 서버를 시작한 경우 터미널 창을 닫으면 서버가 종료됩니다.

터미널에서는 이 README가 있는 프로젝트 폴더에서 실행합니다.

```powershell
npm ci
npm run dev
```

브라우저에서 [기존 AI 박람회](http://127.0.0.1:5173/legacy.html)를 엽니다. WebGL 2가 필요합니다. 배포 빌드를 로컬에서 확인하려면 `npm run build` 후 `npm run preview`를 실행합니다. 이 데모의 전시 안내는 서버 API를 사용합니다.

층별 제작과 검수 기준은 [Guide.md](Guide.md)에 있습니다.

## 이용 방법

만 나이와 방문 목적을 입력한 다음 로비에 입장합니다. WASD 또는 방향키로 이동하고, 마우스를 드래그해 시점을 돌립니다. NPC나 엘리베이터 가까이에서 화면 버튼 또는 E 키를 누릅니다. 옥상에서는 발사대에 다가가 누리호 발사 시연 버튼을 누릅니다.

일반 방문객은 만 19세 미만이면 쉽게 보기, 만 19세 이상이면 자세히 보기로 시작합니다. 고객은 쉽게 보기, 채용 방문객과 신규입사자는 자세히 보기로 시작합니다. 선택한 설명 수준은 탭 세션에 유지됩니다. 일반 방문객의 연령 구분만 방문 목적과 함께 저장되며 만 나이 원문은 저장되지 않습니다.

## 전시 자료 수정

| 층 | NPC 소개·FAQ·설명 카드 | 카드뉴스 PNG |
| --- | --- | --- |
| 1층 로비 | `content/expo-guide.md` | |
| 2층 한화생명 | `content/floor-2/guide.md` | `content/floor-2/cards/` |
| 3층 한화오션 | `content/floor-3/guide.md` | `content/floor-3/cards/` |
| 4층 한화시스템 | `content/floor-4/guide.md` | `content/floor-4/cards/` |
| 5층 한화손보 | `content/floor-5/guide.md` | `content/floor-5/cards/` |
| 6층 한화에어로스페이스 · 옥상 | `content/floor-6/guide.md` | `content/floor-6/cards/` |

층 제목은 `## 3층 한화오션`처럼 쓰고 바로 다음에 한 줄 소개를 둡니다. 설명 카드는 `### 카드 · 제목` 아래에 `- 쉽게:`와 `- 자세히:`를 씁니다. FAQ는 `### FAQ · 질문` 아래에 `- 유사 표현:`, `- 핵심어:`, `- 답변:`을 씁니다. 유사 표현과 핵심어는 세로줄(`|`)로 구분합니다. 필드 하나는 한 줄에 입력합니다. 파일을 저장하고 NPC 창을 다시 열면 반영됩니다.

카드뉴스를 교체하려면 해당 층의 `cards/`에서 같은 파일명으로 덮어씁니다. 추가할 때는 `slide-04.png`처럼 `slide-번호.png` 형식으로 저장합니다. 권장 크기는 1280×720입니다. NPC 창을 다시 열고 **카드뉴스**를 선택하면 서버가 디렉터리를 읽어 숫자 순으로 표시합니다. 개발과 미리보기 모두 별도의 목록 갱신이나 재빌드가 필요 없습니다. 테스트 PNG를 다시 채우려면 Windows PowerShell에서 `.\scripts\generate-test-cards.ps1`을 실행합니다. 기존 파일은 보존합니다.

배포 빌드는 `npm run build` 후 프로젝트 폴더에서 `npm run preview`로 확인합니다. 안내 API가 런타임에 `content/`를 읽으므로 프로젝트에서 미리보기 서버를 실행해야 합니다. 로비의 이용 방법은 `src/content/lobby.js`에서, 실내 구조와 안내판은 `src/floors/room.js`에서, 옥상 모델은 `src/floors/roof.js`에서 편집할 수 있습니다.

의견은 현재 브라우저의 로컬 저장소 `ai-expo-feedback`에 층 번호, 질문, 답변, 의견과 함께 기록됩니다. 해당 사이트의 브라우저 데이터에서 확인하거나 지울 수 있습니다.

## 선택 사항 · 외부 AI

준비된 안내와 FAQ, 의견 저장은 API 키 없이 작동합니다. 자료에서 답을 찾지 못한 경우 외부 AI 버튼을 표시하려면 프로젝트 루트에서 `.env.example`을 `.env.local`로 복사하고 `EXPO_AI_ENABLED=true`와 `OPENAI_API_KEY` 값을 설정한 뒤 서버를 다시 시작합니다. `OPENAI_MODEL`은 선택 사항이며 기본값은 `gpt-4.1-mini`입니다. 방문자가 외부 AI 버튼을 눌렀을 때만 OpenAI Responses API에 질문이 전송됩니다.

## 층별 테스트 질문

| 층 | 질문 |
| --- | --- |
| 1층 로비 | 엘리베이터는 어떻게 이용하나요? |
| 2층 한화생명 | 보험이 무엇인가요? |
| 3층 한화오션 | 선박에 대해 알려줘 |
| 4층 한화시스템 | 센서 정보는 어떻게 화면에 표시되나요? |
| 5층 한화손보 | 보험이 무엇인가요? |
| 6층 한화에어로스페이스 · 옥상 | 누리호 발사 시연은 어떻게 하나요? |

입장과 층 이동 시간은 HUD에 표시됩니다. 개발자 도구에서는 `performance.getEntriesByType('measure').filter(({ name }) => name.startsWith('expo:'))`로 같은 페이지의 측정 기록을 확인할 수 있습니다.
