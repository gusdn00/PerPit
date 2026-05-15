# PerPit — AI 악보 생성 플랫폼

오디오 파일을 업로드하면 AI가 자동으로 악보를 생성해주는 서비스입니다. 멜로디 추출, 코드 감지, 악보 편곡까지 하나의 파이프라인으로 처리합니다.

---

## 서비스 개요

| 기능 | 설명 |
|---|---|
| 악보 생성 | MP3/WAV 업로드 → MusicXML 악보 자동 생성 |
| 악기 선택 | 피아노 / 기타 |
| 목적 선택 | 연주용 / 반주용 |
| 스타일 선택 | 팝 / 발라드 / 원곡 |
| 난이도 선택 | Easy / Normal |
| 리믹스 | 생성된 악보를 다른 난이도로 재생성 |
| 악보 뷰어 | 브라우저 내 악보 렌더링 + 오디오 재생 |
| 결제 | 카카오페이 토큰 충전 (악보 1장 = 3토큰) |
| 소셜 로그인 | 카카오 OAuth |

---

## 프로젝트 구조

```
PerPit_code/
├── Front/perpit_frontend/   # React 18 + Vite 프론트엔드
├── Back/perpit_backend/     # FastAPI 백엔드 (MySQL, S3, JWT)
└── AI/perpit_AI/            # AI 파이프라인 (YourMT3, music21, librosa)
```

---

## 시스템 아키텍처

```
[사용자]
   │
   ▼
[React 프론트엔드] ──── REST API ────▶ [FastAPI 백엔드]
                                              │
                                    ┌─────────┴──────────┐
                                    │                    │
                                  [MySQL]              [AWS S3]
                                    │
                                    ▼
                           [AI 서버 (FastAPI)]
                                    │
                    ┌───────────────┼──────────────────┐
                    ▼               ▼                  ▼
              [YourMT3]        [librosa]          [music21]
           (멜로디 추출)     (코드/BPM 감지)    (악보 생성)
                    │               │                  │
                    └───────────────┴──────────────────┘
                                    │
                            [MusicXML → S3]
                                    │
                         [백엔드 콜백 수신]
```

### 악보 생성 플로우

1. 프론트엔드에서 오디오 파일 + 옵션 업로드
2. 백엔드: 3토큰 차감 → AI 서버에 작업 요청 (202 즉시 응답)
3. AI 서버: 백그라운드에서 6단계 파이프라인 실행
4. AI 완료 시 MusicXML을 S3에 저장 → 백엔드 콜백 호출
5. 프론트엔드: 3초 간격으로 폴링 → 완료 감지 → 악보 뷰어 표시

---

## 기술 스택 요약

| 영역 | 기술 |
|---|---|
| 프론트엔드 | React 18, Vite, React Router v7, Recoil, Axios, OSMD |
| 백엔드 | FastAPI, SQLAlchemy 2.0, MySQL, JWT, boto3, Kakao Pay |
| AI | YourMT3 (Transformer), librosa, music21, TensorFlow 2.10 |
| 인프라 | AWS S3, Uvicorn, ffmpeg |

---

## 로컬 실행 방법

### 1. 백엔드

```bash
cd Back/perpit_backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. AI 서버

```bash
cd AI/perpit_AI
pip install -r requirements.txt
# ffmpeg 설치 필요
uvicorn src.api.server:app --host 0.0.0.0 --port 5001
```

### 3. 프론트엔드

```bash
cd Front/perpit_frontend
npm install
npm run dev
```

---

## 환경 변수

각 서비스별 `.env` 파일이 필요합니다. 자세한 내용은 각 디렉토리의 README를 참고하세요.

---

## 각 서비스 README

- [프론트엔드 README](Front/perpit_frontend/README.md)
- [백엔드 README](Back/perpit_backend/README.md)
- [AI README](AI/perpit_AI/README.md)

---

## 토큰 요금

| 상품 | 가격 |
|---|---|
| 10 토큰 | ₩1,000 |
| 30 토큰 | ₩2,500 |
| 50 토큰 | ₩4,000 |

악보 생성 1회당 3토큰 소모
