# HANWHA UNIVERSE 개발 지침

- 작업 전에 README.md, Guide.md, Design.md, docs/parallel-development.md를 읽는다. 서비스·동작은 Guide, 공간·시각은 Design, 실행은 실제 코드와 README를 기준으로 한다.
- AI 맞춤형 부스의 API 가공, 근거 자료, HTML 소개자료를 작업할 때는 [Contenst-custom-guide.MD](Contenst-custom-guide.MD)도 먼저 읽는다.
- 사용자가 “난 3층 담당이야”라고 하면 담당 층은 `3f`다. 추가 정보가 충분하면 그 층만 바로 구현한다. 이슈 번호는 제공된 경우 연결한다.
- 각 층의 시작점은 `ai-expo/src/floors/<floorId>/index.js`다. 기본 부스는 `booths`에 `{ id, name, content }`를 넣으면 공통 배치·충돌·열기 UI가 자동 적용된다. 층별 에셋은 `ai-expo/public/floors/<floorId>/`에 둔다. 기존 숫자 경로 이관은 별도 통합 PR로 다룬다.
- 공통 설정·공간·타입·라우터·저장소·디자인 토큰·패키지 변경이 필요하면 통합 담당과 먼저 조율한다. 한 층에서 다른 층의 구현을 직접 import하지 않는다.
- `node --test tests/*.test.mjs`와 `npm --prefix ai-expo run build`를 실행한다. 개발 서버에서 `/?floor=3f`처럼 담당 층을 열고 부스 및 엘리베이터 왕복을 확인한다. 실행하지 못한 항목과 이유를 명시한다.
- 최신 main에서 작업 브랜치를 시작한다. 사용자가 GitHub 반영을 요청하면 작업 브랜치에 푸시한 뒤 main 대상 PR을 열고 팀 검토를 기다린다. 테스트에 실제 AI 키·개인정보를 쓰지 않는다.
