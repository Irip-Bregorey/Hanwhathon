# 2F 사업부별 9개 부스

회사 2개 부스를 사용자 지정 사업부 9개 부스로 전환했다. 명칭·배정은 사용자 입력을 따르며 회사의 공식 조직도나 사업부별 독점 소관을 확정하는 자료가 아니다. 사업 설명은 공개된 회사 사업 범위에 한정한다.

| 회사 | 부스 ID | 이름 | 전시 모형 | 마지막 장 체험 |
| --- | --- | --- | --- | --- |
| 한화에어로스페이스 | aerospace-ls | LS 사업부 | 지상 플랫폼·차체·바퀴 | 지상 플랫폼 모듈 연결 |
| 한화에어로스페이스 | aerospace-pgm | PGM 사업부 | 정밀 모듈과 검증 링 | 품질 기록 연결 퍼즐 |
| 한화에어로스페이스 | aerospace-mro | MRO 사업부 | 엔진과 지원 기록 | 엔진 지원 이력 찾기 |
| 한화에어로스페이스 | aerospace-air-space | 항공/우주 사업부 | 항공엔진·발사체 | 가상 물로켓 발사 |
| 한화시스템 | systems-de | DE 사업부 | 센서·처리·화면 | 센서 정보 연결 |
| 한화시스템 | systems-space | 우주 사업부 | 위성·관측 장비 | 위성 지도 관측 퍼즐 |
| 한화시스템 | systems-air | 항공 사업부 | 항공전자 표시 패널 | 항공전자 표시 매칭 |
| 한화시스템 | systems-naval | 해양 사업부 | 선체·센서·연결 | 함정 정보망 연결 |
| 한화시스템 | systems-mro | MRO 사업부 | 교육·부품·기록 지원 모듈 | 수명주기 지원 카드 찾기 |

## 배치와 공통 기능

- `src/floors/2f/index.js`의 기존 decorate 확장에서 방의 부스 레지스트리에 9개를 등록한다. `createSharedRoom`이 반환한 실제 부스 배열에 9개가 들어가는지 테스트했다.
- 공통 6개 화이트박스 자동 배치는 변경하지 않았다. 2F는 화이트박스 초기 부스가 없고, `divisions.js`에서 명시적으로 정의한 전용 평면도를 사용한다.
- X = −10, −3, 4 / Z = −7, 0, 7의 3×3 배치. 책상 3.5×2m, 가로 책상 사이 3.5m·세로 사이 5m. 동쪽 X=14 엘리베이터 접근 통로를 유지한다.
- 책상과 공중 배너의 네 면에 회사·사업부 이름을 표시한다. 각 부스의 주황 하이라이트·빛기둥은 공통 interaction 콜백으로 제어한다.
- 이동·접근·착석·1초 지연·PPT·닫기·엘리베이터 코드는 복제하거나 수정하지 않았다. 다른 층 구현을 import하지 않는다.
- 고유 사업부 소개·전시 관찰·용어·회사 공통 FAQ·방문 목적·체험의 6장으로 구성한다.

## 원고와 공식 근거

단일 사업부 원고: `ai-expo/public/floors/2f/divisions.json`. 회사 공통·네 유형 원고: 기존 `companies.json` 및 회사별 Markdown. 사업부 소개와 회사 공통 유형 원고를 구분해 표시한다. 사업부별 내부 직무·인수인계·실제 조직 구조로 해석될 문구는 넣지 않았다.

공식 원문 확인일은 2026-11-26. 기존 회사별 원문·주장표에 더해 다음 사업 상세를 직접 읽었다. 수치·제원·운용법은 전시하지 않는다.

| 구분 | 근거 | 사용 범위 |
| --- | --- | --- |
| Aero LS·PGM·MRO | [그룹 프로필 2024](https://www.hanwha.com/profile/en/hanwha_businesses/aerospace-mechatronics.html) Hanwha Aerospace Defense·Aviation·MRO | 지상 플랫폼·정밀 유도 사업 범주, 항공 가스터빈 조립·정비 등 공개 소개. 2024 자료의 계획을 현재 성과로 사용하지 않음 |
| Aero 항공/우주 | [공식 회사 소개](https://www.hanwhaaerospace.com/kor/whoweare/about.do) Air·Space | 항공엔진·부품 및 누리호 체계종합 |
| Systems DE | [감시·정찰 사업](https://www.hanwhasystems.com/kr/business/defense/isr.do) 레이다·전자광학 | 센서·전자 시스템 개요 |
| Systems 우주 | [우주 사업](https://www.hanwhasystems.com/kr/business/defense/space/space_index.do) | EO·IR·SAR와 관측 원리. 가상 광학 퍼즐은 SAR 관측과 구분 |
| Systems 항공 | [항공 사업](https://www.hanwhasystems.com/kr/business/defense/space/avonics_index.do) 항공전자 및 제품 소개 | 컴퓨터·시현·계통통합 개요. 조종석·계기 판독 교육 아님 |
| Systems 해양 | [해양시스템 사업](https://www.hanwhasystems.com/kr/business/defense/naval.do) CMS·통합기관제어 | 공개 사업 개요와 여러 계통의 정보 연결. 페이지 내 공급 척수 표현이 달라 숫자는 보류 |
| Systems MRO | [통합체계지원·MRO](https://www.hanwhasystems.com/kr/business/defense/support.do) | 교육·수리부속·기술지원 등 공개 지원 요소 |

잘못 추정한 `/defense/air/air_index.do` 형태의 주소는 사용하지 않았다. 공식 메뉴에서 확인한 `space/avonics_index.do`의 본문을 읽어 연결했다. 별도 접근한 동적 Aero Land/Protect 페이지의 미노출 본문은 신규 주장 근거로 집계하지 않았다.

## 이벤트와 원고 화면

- 7개 카드 체험은 서로 다른 질문·선택지·오답 피드백·결과 해설을 갖는다. `sequenceStep`은 진행 판정만 공유하고 실제 카드 내용은 각 사업부 원고에 둔다.
- 항공/우주는 기존 물로켓, 우주는 기존 지도 퍼즐을 각각 해당 사업부에 연결한다. 각 사업부 마지막 장의 URL은 회사 ID와 사업부 ID를 함께 전달한다.
- 회사와 맞지 않는 사업부 ID는 오류 안내로 처리한다. 미지정 회사 URL의 기존 두 이벤트는 이전 링크 호환용으로 유지한다.
- 모든 이벤트는 시작·조작·완료·결과·재시도·소개로 복귀를 제공한다. 실제 제작·정비·무기 운용 절차나 개인정보·통계 전송 없음.
- `/floors/2f/review.html`에서 회사·사업부·관점을 선택한다. 선택한 사업부 소개 뒤에 **회사 공통** 네 유형 원고가 나온다. 입장권 발급이나 세션 저장 기능은 아니다.

## 검수 결과

- `node --test tests/*.test.mjs`: **27/27 통과**. 실제 공통 방 구성 함수에서 9개 등록, 36개 접근면 raycast·충돌 여유·빛기둥 상태·엘리베이터 통로 확인. 이벤트 UI 모듈에서 9개 각각 오답·완료·재시도·복귀 호출 확인.
- `npm.cmd --prefix ai-expo run build`: 성공. public 이벤트·원고 JS 문법 검사 통과.
- 실제 브라우저·모바일·3D 프레임 확인은 브라우저 접근 호스트 사용 불가로 미검수. 기하/DOM 검사는 실제 화면 검수로 표기하지 않는다.
- 입장권 자동 연동·공통 팝업 내부 이벤트 실행은 이전 PR과 동일하게 통합 대기. 본 변경은 2층 경로와 관련 테스트·문서에 한정한다.
