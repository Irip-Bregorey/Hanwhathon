# 방문 유형 입장권 계약 검토안

1F 리셉션에서 발급한 방문 유형을 4F 한화손해보험과 ROOF의 맞춤 안내에서 사용한다.

| ID | 표시 이름 |
| --- | --- |
| `customer` | 고객 |
| `visitor` | 일반 대중(방문객) |
| `jobseeker` | 취업준비생 |
| `new-hire` | 신규입사자 |

- 모든 표준 층이 하나의 공통 모듈에서 `getVisitorType()`으로 유형을 읽는다. 1F 리셉션은 `setVisitorType(id)`로 발급·변경한다. 등록된 ID만 쓸 수 있다.
- `sessionStorage`의 `hanwha-universe:visitor-type` 한 키에 ID만 저장한다. 엘리베이터와 같은 탭의 새로고침에서 이어진다. 브라우저가 저장을 차단하면 현재 페이지의 메모리에서만 유지한다.
- 키가 없거나 알려지지 않은 값이면 `null`이다. 미선택이면 공통 소개와 1F 리셉션 안내를 보여준다. 유효한 유형의 원고가 준비되지 않은 부스도 공통 소개를 사용한다.
- 부스에는 공통 `slides`, 선택적 `slidesByVisitorType`, 선택적 `activity`를 등록한다. 공통 셸이 모달을 열 때 현재 유형을 읽으며, 기존 럭키드로우는 실험 부스에 그대로 연결한다.
- 공통 셸에서 유형을 표시하고, 1F 리셉션에서만 변경 UI를 제공한다. 입장권에는 방문 유형만 기록한다. 포토부스의 이름과 사진은 카드 제작 중 브라우저 메모리에서 처리한다.

## 층에서 사용하는 인터페이스

- `slidesByVisitorType[id]`의 슬라이드를 공통 슬라이드 앞에 표시한다. 기존 슬라이드의 `chapter`, `title`, `summary`, `points`, 선택적 `source` 형태를 사용한다.
- `activity`에 마지막 장의 `slide`, 사용자 조작을 시작하는 `startLabel`, DOM을 반환하는 `render({ visitorTicket, returnToSlides, closeBooth })`를 제공한다. `visitorTicket`의 `types`, `getType()`, `issue(id)`를 리셉션에서 사용한다.
- 층의 `decorate` 콜백은 `addKioskInteraction(group, booth, kioskSize, accent, firstMesh)`로 기존 4F 부스 상호작용을 재사용할 수 있다. `firstMesh`는 해당 부스 메시를 그리기 전 그룹의 자식 수다.

검토 범위에는 공통 부스 외형과 접근 흐름 재사용, 로비 시설 배치, 이벤트 열기와 복귀, 1F에서 4F로 이어지는 콘텐츠 전환이 포함된다.
