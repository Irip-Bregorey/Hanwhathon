# 개인 AI 동행과 팀 기능 연결

## 실행

저장소 루트에서 `npm --prefix ai-expo ci`와 `npm --prefix ai-expo run dev`를 실행합니다. 관람 화면 오른쪽 아래 **AI 동행**을 열고 관심 분야를 선택하거나 질문하세요. 분양을 마치면 기존 대화에 선택한 로봇 외형이 적용됩니다. 대화와 생성된 보고서는 현재 페이지에서 층과 부스를 오가는 동안 유지됩니다. 찜과 본 부스 기록은 같은 탭에서 새로고침해도 유지됩니다.

AI 연결 없이도 실제 부스 자료와 관람 기록으로 추천, 보고서, 공유 초안을 제공합니다. 선택형 AI는 기존 서버 전용 `EXPO_ROBOT_AI_ENABLED=true`, `OPENAI_API_KEY` 설정을 사용합니다. Vite 개발·미리보기는 기존 `/api/robot-guide` 경로를 사용합니다. 정적 배포에서는 같은 경로에 서버 핸들러를 연결해야 합니다. 설정을 켜면 추천 요청 텍스트가 모델로 전송됩니다. 모델은 관심 분야·미방문·추천 개수만 제안하며, 부스 선택과 보고서 범위는 앱이 계산합니다. 찜·도장·이용권 원본과 보고서는 모델에 전달하지 않습니다.

## 팀 기능 연결 지점

- **공통 찜과 도장**. `shell.js`에서 생성한 `journal`을 공통 방문 서비스 어댑터로 교체하세요. `hasFavorite(companyId)`, `toggleFavorite(companyId)`, `recordView(boothKey, { title, summary })`, `read()` 계약은 `visit-journal.js`에 있습니다. 읽기 결과는 `favorites: Set<companyId>`, `stamps: Map<boothKey, {title, summary, day}[]>`, `rewards: Map<boothKey, {description}>`입니다. `day`는 현지 날짜 `YYYY-MM-DD`입니다. 회사 ID는 `companyFor`, 부스 키는 `boothKey(floorId, booth)`를 사용합니다. 2F 사업부 여러 곳은 같은 회사 ID를 공유합니다. 팀 정책으로 실제 도장을 발급할 때는 인정된 기록만 `stamps`에 반환하고, `recordView`가 별도 도장을 중복 지급하지 않게 하세요. 현재 버전은 기업 부스에서 자료를 연 시점에 한 부스당 도장 하나를 기록합니다.
- **이용권**. 공통 이용권 서비스가 생기면 `rewards`에 확인된 보상 설명과 지급 조건을 넣으세요. 추천 카드에 자동으로 표시됩니다. 추천이나 채팅은 보상을 지급하지 않습니다. 기본 어댑터의 이용권 맵은 비어 있습니다.
- **퇴장**. 기존 퇴장 화면이 추가되면, 퇴장 완료 직전 보고서 단계에서 `document.dispatchEvent(new Event('hanwha:request-visit-report'))`를 호출하세요. 다른 모달을 사용한다면 모달이 닫힌 뒤 이벤트를 보내세요. 이 이벤트는 보고서를 열며 관람 세션을 종료하지 않습니다.
- **공유**. 초안은 사용자의 실제 찜과 당일 도장만 읽습니다. 자동 게시 기능이 생기면 별도의 확인 및 계정 연결 단계에서 이 초안을 받아 사용하세요. 공유 초안에는 대화, 면접 답변, 지원 계획을 넣지 않습니다.
