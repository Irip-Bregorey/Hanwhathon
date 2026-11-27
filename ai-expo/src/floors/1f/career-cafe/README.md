
# BENSON CAREER CAFÉ

한화 유니버스 1층에 연결되는 질문·답변 카페입니다. 전시 앱의 Vite 개발 서버와 미리보기는 같은 포트의 `/career-cafe/`에서 데모를 제공합니다. 카페는 Node.js 24 이상과 내장 SQLite를 사용합니다.

## 로컬 실행

저장소 루트에서 전시 서버를 실행합니다.

```powershell
npm --prefix ai-expo ci
npm --prefix ai-expo run dev
```

1층 상단 또는 BENSON CAREER CAFÉ 부스에서 카페를 열 수 있습니다. 카페만 별도로 실행하려면 아래 명령을 사용합니다.

```powershell
cd ai-expo/src/floors/1f/career-cafe
Copy-Item .env.example .env
npm run dev
```

[전시 서버의 카페](http://127.0.0.1:5173/career-cafe/) · [독립 카페 서버](http://127.0.0.1:4174/)

## 데모 계정

개발 환경의 우측 프로필 메뉴에서 **신입사원 A**, **신입사원 B**, **HR 관리자**를 전환합니다. 신입사원 A로 공개·비공개 질문을 작성합니다. 신입사원 B로 전환하면 다른 사람의 공개 질문만 볼 수 있습니다. HR 관리자로 질문에 답변한 뒤 A로 돌아와 답변 상태와 알림을 확인하세요. 새 데이터는 SQLite에 저장됩니다. 초기 질문과 FAQ에는 데모 표시가 붙습니다.

## 환경변수

| 변수 | 기본값 및 동작 |
| --- | --- |
| `PORT` | 4174 |
| `APP_ORIGIN` | 개발에서는 요청의 HTTP 호스트를 사용합니다. 지정한 경우 브라우저에서 같은 호스트로 열어야 합니다. 운영은 HTTPS origin이 필수입니다. |
| `DATABASE_PATH` | `./cafe.sqlite`. 운영은 별도 DB를 사용합니다. |
| `UNIVERSE_URL` | 카페에서 유니버스로 돌아갈 주소. 비어 있으면 버튼이 비활성화됩니다. |
| `COUNSELING_URL` | 공식 인사상담 페이지 주소 |
| `NODE_ENV` | CLI 기본값은 development. production에서는 데모 로그인과 데이터 초기화가 비활성화됩니다. |
| `VITE_CAREER_CAFE_URL` | 별도 카페 서버 또는 정적 배포에서 사용할 카페 주소입니다. `ai-expo/.env.local`에 설정할 수 있습니다. |

## 테스트

```powershell
npm --prefix ai-expo/src/floors/1f/career-cafe test
node --test tests/*.test.mjs
npm --prefix ai-expo run build
```

## 운영 연결과 브랜드 자산

- 승인된 캐릭터와 로고 PNG는 [brand/README.md](brand/README.md) 경로에 추가합니다. 기본 화면에는 임시 캐릭터 표시와 텍스트 워드마크가 나타납니다.
- 실제 한화 SSO는 연결 전입니다. `createCafe({ adapter })`에서 서버의 `resolveUserId(req)`가 검증된 SSO 세션을 읽고 미리 등록된 `users.id`를 반환하도록 연결합니다. 역할은 서버에서 DB를 조회합니다. 운영에서는 HTTPS 리버스 프록시와 별도 데이터 디렉터리를 사용합니다.
- PostgreSQL 전환은 별도 마이그레이션이 필요합니다. 현재 요청 속도 제한은 단일 서버 프로세스 기준입니다.
