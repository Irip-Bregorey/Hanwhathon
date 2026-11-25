# Hanwhathon 팀 협업 가이드

다섯 명이 같은 GitHub 저장소를 각자의 PC에 복제합니다. 각자 로그인한 GPT나 Codex에서 자기 작업 폴더를 열고, 맡은 변경을 브랜치에 올립니다. GitHub는 코드와 문서를 공유하는 데 사용하며, 다음 사람이 알아야 할 결정은 이슈나 PR에 남깁니다.

## 작업 나누기

아래는 README의 기획을 바탕으로 한 첫 분업 예시입니다. 구현을 시작하기 전에 입력·출력 형식과 공통 파일 담당자를 합의합니다.

| 담당 예시 | 작업 범위 |
| --- | --- |
| 1 | 공통 화면과 기능 연결 |
| 2 | 한화 역사·기업문화 자료와 출처 |
| 3 | 핵심가치·팀빌딩 콘텐츠 |
| 4 | 팀 미션·발표 준비 기능 |
| 5 | 퀴즈·회고 기능과 통합 점검 |

작업마다 GitHub 이슈에 담당자, 수정 범위, 완료 조건을 적습니다. 같은 파일이나 공통 인터페이스를 건드릴 일이 있으면 이슈에서 작업 순서를 먼저 맞춥니다.

## 처음 한 번

GitHub 초대를 수락하고 각자 GitHub에 로그인합니다. 저장소의 **Code → HTTPS**에서 복제 주소를 확인합니다. 아래 주소의 `OWNER`를 저장소 소유자로 바꿉니다.

```powershell
git clone https://github.com/OWNER/Hanwhathon.git
cd Hanwhathon
```

Git에서 작성자 설정을 요구하면 이 폴더에서 `git config user.name "내 이름"`과 `git config user.email "내 GitHub 커밋 이메일"`을 실행합니다. 코딩 도구에는 해당 폴더를 열고 GitHub 이슈 번호와 수정 범위를 전달합니다.

## 작업마다 반복

아래는 이슈 12번의 예입니다. 작업을 시작할 때 작업 폴더가 깨끗한지 `git status`로 확인합니다.

```powershell
git switch main
git pull --ff-only
git switch -c feat/12-quiz
# 작업 후 변경 내용을 확인하고 이번 작업의 파일만 스테이징
git status --short
git diff
# 아래 경로를 실제로 수정한 파일 경로로 바꿉니다.
git add -- '수정한-파일-경로'
git diff --staged
git commit -m "Add training quiz"
git push -u origin feat/12-quiz
```

GitHub에서 `main`을 대상으로 PR을 열고, 관련 이슈(예를 들어 `Closes #12`), 변경 내용, 확인 방법을 적습니다. 팀원 한 명이 검토한 뒤 PR을 병합합니다. 충돌이 표시되면 작업 브랜치에서 최신 `main`을 병합하고, 겹친 파일의 담당자와 수정 내용을 확인한 뒤 다시 올립니다.

팀에서는 `main`에 직접 푸시하지 않기로 합의합니다. API 키와 개인 설정은 각 PC에서 관리하고, 연수 자료는 공유 권한이 있는 범위에서 올립니다.
