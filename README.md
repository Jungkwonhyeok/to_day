# To-Day | 할 일 캘린더

날짜별로 할 일을 저장·관리하는 캘린더 웹 앱입니다.  
관리자는 비밀번호로 관리자 모드를 켜고, **사적** / **공적** 일정을 나누어 관리할 수 있습니다.

## 기능

- **캘린더**: 월별 보기, 이전/다음 달 이동, 날짜 클릭 시 해당 날 일정 목록 표시
- **일반 사용자**: 공적 일정만 조회
- **관리자**: 비밀번호 입력 후 로그인 → 일정 추가/수정/삭제, 사적·공적 구분
  - **공적**: 모든 접속자가 볼 수 있음
  - **사적**: 관리자만 볼 수 있음
- **반응형**: PC·태블릿·모바일에서 모두 사용 가능

## 사용 기술

- HTML, CSS, JavaScript
- Firebase (Firestore)

## 실행 방법

1. Firebase 콘솔에서 프로젝트 **to-day-bfb48**에 **Firestore Database**를 만들었는지 확인합니다.
2. `index.html`을 브라우저에서 엽니다.  
   로컬 서버를 쓰면 좋습니다. 예:  
   `npx serve .` 또는 `python -m http.server 8000`
3. **기본 관리자 비밀번호**: `admin123`  
   (Firestore `config/admin` 문서에 `password` 필드를 넣으면 그 값으로 바꿀 수 있습니다.)

## Firestore 구조

- **컬렉션 `events`**  
  - `date`: `"YYYY-MM-DD"`
  - `title`: 일정 제목
  - `type`: `"public"` | `"private"`
  - `createdAt`: 서버 타임스탬프
- **컬렉션 `config`** (선택)  
  - 문서 ID: `admin`  
  - 필드: `password` (관리자 비밀번호)

## Firestore 보안 규칙 예시

개발·테스트 시에는 아래처럼 열어 둘 수 있습니다.  
운영 시에는 [Firebase 인증](https://firebase.google.com/docs/auth)을 붙이고, 규칙을 읽기/쓰기 조건에 맞게 조정하는 것을 권장합니다.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /events/{docId} {
      allow read, write: if true;
    }
    match /config/{docId} {
      allow read, write: if true;
    }
  }
}
```

## 프로젝트 구조

```
to_day/
├── index.html   # 진입 HTML
├── styles.css   # 스타일 (반응형 포함)
├── app.js       # 캘린더·Firebase·관리자 로직
└── README.md
```
