# 1F 타임 트래블과 드림 월

저장소 루트에서 `npm --prefix ai-expo ci`와 `npm --prefix ai-expo run dev`를 실행합니다. 1F 로비 맨 뒤 벽의 **한화의 역사와 미래** 보드 또는 상단의 전시 열기 버튼에서 두 체험을 선택할 수 있습니다.

- TIME TRAVEL 원고와 공식 출처는 `ai-expo/src/floors/1f/experiences/history.ts`에서 편집합니다. 미션의 상황과 선택지는 가상 시나리오이며 연혁은 선택 후 공개합니다.
- DREAM WALL은 같은 디바이스와 주소의 브라우저 저장 공간을 사용합니다. 작성 후 **승인 요청**으로 대기열을 만들고 **데모 승인함**에서 승인 또는 거절할 수 있습니다. **데모 별 즉시 띄우기**로 비행 애니메이션을 바로 시연합니다. 가상 예시 12건은 메시지를 열 때 표시됩니다.
- 1F 통합 체험은 기존 Vite 앱 한 개로 실행합니다. 모바일 브라우저에서도 같은 부스 UI를 사용합니다. 이 브라우저 데모의 승인함은 운영 관리자 인증이나 기기 간 실시간 동기화를 제공하지 않습니다. 모바일 QR 전용 등록과 운영 Supabase는 별도 키오스크 작업본의 선택 사항입니다.

기본 검증은 `node --test tests/*.test.mjs`와 `npm --prefix ai-expo run build`입니다. 관리형 Windows에서 Vite의 esbuild 설정 로더가 제한되면 빌드 명령에 `-- --configLoader native`를 붙입니다.
