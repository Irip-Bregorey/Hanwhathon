# 부스 전문 AI 가이드

부스 정보 화면의 **AI에게 물어보기**에서 현재 부스 전용 대화를 엽니다. 쉬운 설명과 상황 체험은 일반 방문객에게, 직무체험과 모의면접은 취업준비생에게 먼저 표시됩니다. 세션 안에서는 같은 부스로 돌아와 대화를 계속할 수 있습니다. 채팅을 닫으면 기존 부스 정보 화면으로 돌아갑니다.

## 서버 설정

로컬은 저장소 루트에서 `npm --prefix ai-expo ci`, `npm --prefix ai-expo run dev`로 실행합니다. 서버 환경 변수 또는 `ai-expo/.env.local`에 아래 값을 설정한 뒤 서버를 다시 시작하세요. Node.js는 프로젝트의 최신 LTS 환경을 사용하세요. 서버 카탈로그는 1F 자료와 함께 TypeScript 원고도 읽습니다.

```dotenv
EXPO_BOOTH_AI_ENABLED=true
OPENAI_API_KEY=서버용_키
OPENAI_MODEL=gpt-4.1-mini
```

Vite 개발 서버와 미리보기에서 `/api/booth-specialist`가 지원됩니다. 정적 배포에서는 같은 주소에 `server/booth-specialist.js`의 핸들러와 `src/booth-catalog.js`를 읽는 서버를 별도로 연결해야 합니다. 키에는 `VITE_` 접두사를 붙이지 마세요. 기본 상태에서는 외부 요청을 보내지 않습니다. 켜면 해당 부스의 자료와 질문, 현재 체험의 최근 대화가 서버에서 모델로 전달됩니다. 개인 연락처 등 식별 정보를 입력하지 마세요.

## 자료와 체험을 추가하는 곳

- 부스 ID와 소개는 `src/floors/<층>/index.js`가 사용합니다. 2F 사업부는 `src/floors/2f/divisions.js`, 3F는 `src/floors/3f/booths.js`에서도 구성합니다.
- 부스의 `slides`, `slidesByVisitorType`에 제목, 요약, 설명 카드와 공식 출처를 추가하면 챗봇이 현재 방문 유형에 맞는 자료를 읽습니다. 서버는 같은 자료에서 유효한 인용 ID와 링크를 확인합니다.
- 상황 체험, 직무체험, 모의면접의 생성 규칙은 `server/booth-specialist.js`, 첫 추천 질문과 난이도는 `src/content/booth-specialist.js`에 있습니다. 모의면접과 과제는 체험용입니다.
- 적용한 맞춤 소개와 인용한 설명 자료는 기존 `journal.recordView` 경로로 기록합니다. 챗봇을 여는 동작과 응답 실패는 새 자료를 기록하지 않습니다. 같은 날 같은 자료는 중복 기록되지 않습니다. 이용권 지급 조건이 있는 공통 기능이 추가되면 인증된 체험 완료 이벤트를 기존 지급 서비스에 연결하세요.
