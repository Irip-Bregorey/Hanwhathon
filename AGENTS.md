# HANWHA UNIVERSE 개발 지침

- 작업 전에 README.md, Guide.md, Design.md, docs/parallel-development.md를 읽는다. 서비스·동작은 Guide, 공간·시각은 Design, 실행은 실제 코드와 README를 기준으로 한다.
- 시작 전에 이슈 번호, 담당 층, 수정 경로, 검증 방법을 확인한다. 층 코드는 `src/floors/<floorId>/`, 목표 콘텐츠는 `content/target/<floorId>/`, 층 에셋은 `public/floors/<floorId>/`에 둔다. 기존 숫자 경로 이관은 별도 통합 PR로 다룬다.
- 공통 설정·공간·타입·라우터·저장소·디자인 토큰·패키지 변경이 필요하면 통합 담당과 먼저 조율한다. 한 층에서 다른 층의 구현을 직접 import하지 않는다.
- `node --test tests/floor-contract.test.mjs`를 실행한다. 앱이 생기면 README에 실제로 존재하는 명령으로 테스트와 빌드를 실행하고 담당 층을 브라우저에서 확인한다. 실행하지 못한 항목과 이유를 PR에 명시한다.
- 최신 main에서 이슈별 브랜치를 시작하고 main을 대상으로 PR을 낸다. 본인 PR의 병합은 팀 리뷰 후 진행한다. 테스트에 실제 AI 키·개인정보를 쓰지 않는다.
