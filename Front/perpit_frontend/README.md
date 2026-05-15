# PerPit Frontend

React 18 + Vite 기반의 AI 악보 생성 서비스 프론트엔드입니다.

---

## 기술 스택

| 라이브러리 | 버전 | 용도 |
|---|---|---|
| React | 18.2.0 | UI 프레임워크 |
| Vite | 7.0.0 | 번들러 / 개발 서버 |
| React Router DOM | 7.6.3 | 클라이언트 사이드 라우팅 |
| Recoil | 0.7.7 | 전역 인증 상태 관리 |
| Axios | 1.10.0 | HTTP 클라이언트 (토큰 인터셉터 포함) |
| OpenSheetMusicDisplay | 1.9.3 | MusicXML 악보 렌더링 |
| osmd-audio-player | 0.7.0 | 악보 기반 오디오 재생 |
| jsPDF + html2canvas | 4.2.1 / 1.4.1 | PDF 내보내기 |
| react-icons | 5.5.0 | 아이콘 |

---

## 프로젝트 구조

```
src/
├── pages/
│   ├── Mainscreen.jsx          # 랜딩 페이지
│   ├── FileUpload.jsx          # 오디오 업로드 + 옵션 선택
│   ├── ConvertingPage.jsx      # 변환 진행 상태 (3초 폴링)
│   ├── SheetCompletePage.jsx   # 생성 완료 화면
│   ├── SheetViewerPage.jsx     # OSMD 악보 렌더러 + 재생
│   ├── MySheetsPage.jsx        # 내 악보 목록
│   ├── DifficultySelectModal.jsx # 리믹스 난이도 선택
│   ├── DownloadFormatModal.jsx # 다운로드 형식 선택 (PDF/MXL)
│   ├── Login.jsx               # 로컬 로그인
│   ├── Signup.jsx              # 회원가입
│   ├── Mypage.jsx              # 프로필 + 토큰 잔액
│   ├── DinoGame.jsx            # 마이페이지 미니게임
│   ├── KakaoCallback.jsx       # 카카오 OAuth 콜백 처리
│   ├── PaymentPage.jsx         # 토큰 구매
│   ├── PaymentSuccess.jsx      # 결제 완료
│   ├── PaymentCancel.jsx       # 결제 취소
│   ├── PaymentFail.jsx         # 결제 실패
│   ├── Header.jsx              # 상단 내비게이션
│   └── Sidebar.jsx             # 좌측 사이드바 (접기/펼치기)
├── styles/                     # 컴포넌트별 CSS
├── assets/                     # 이미지, 로고
├── App.jsx                     # 라우터 설정 + 레이아웃
├── axiosInstance.js            # Axios 인스턴스 (인터셉터)
├── authState.js                # Recoil 인증 Atom
└── main.jsx                    # 엔트리 포인트
```

---

## 시작하기

### 사전 요구사항

- Node.js 18+

### 설치 및 실행

```bash
npm install
npm run dev       # 개발 서버 (http://localhost:5173)
npm run build     # 프로덕션 빌드
npm run preview   # 빌드 결과 미리보기
npm run lint      # ESLint 검사
```

### 환경 변수

루트에 `.env` 파일을 생성하세요.

```env
VITE_KAKAO_JS_KEY=카카오_앱_JS_키
```

> `axiosInstance.js`의 `baseURL`은 현재 백엔드 서버 IP로 하드코딩되어 있습니다. 배포 환경에 맞게 수정하세요.

---

## 인증

- JWT 토큰을 `localStorage`의 `"Token"` 키에 저장
- `axiosInstance.js`가 모든 요청에 `Authorization: Bearer <token>` 헤더 자동 부착
- 401 응답 수신 시 토큰 삭제 후 `/login`으로 리다이렉트
- Recoil `isLoggedInState` atom으로 UI 로그인 상태 관리

### 카카오 소셜 로그인

Kakao JS SDK를 통해 OAuth를 처리합니다. 콜백은 `KakaoCallback.jsx`에서 처리 후 백엔드 `POST /auth/kakao`로 전달합니다.

---

## 악보 생성 플로우

```
FileUpload
  └─ POST /create_sheets (FormData: 파일 + 옵션)
       └─ 백엔드가 jobId 반환

ConvertingPage
  └─ GET /create_sheets/{jobId} (3초 폴링)
       └─ status === 'completed'

SheetCompletePage
  └─ GET /create_sheets/{jobId}/view → presigned S3 URL

SheetViewerPage
  └─ OSMD로 MusicXML 렌더링 + 재생
```

### API 파라미터 Enum

| 필드 | 값 |
|---|---|
| purpose | 1=반주용, 2=연주용 |
| style | 1=팝, 2=발라드, 3=원곡 |
| difficulty | 1=Easy, 2=Normal |
| instrument | 1=피아노, 2=기타 |

---

## 레이아웃 구조

- **사이드바**: `position: fixed` 좌측 (접힘 80px / 펼침 300px), CSS 형제 선택자로 헤더 오프셋 제어
- **헤더**: 사이드바 상태에 따라 위치 조정
- **콘텐츠**: `padding-left: 100px` 고정 (사이드바 동적 반응 없음)
- `App.jsx`에서 `<Sidebar />`와 `<Header />`를 `<Routes>` 외부에 렌더링하여 페이지 전환 시 유지
