# PerPit Backend

FastAPI 기반의 PerPit 서비스 백엔드입니다. 사용자 인증, 악보 생성 작업 관리, 결제, AWS S3 연동을 담당합니다.

---

## 기술 스택

| 라이브러리 | 버전 | 용도 |
|---|---|---|
| FastAPI | 0.124.4 | 웹 프레임워크 |
| Uvicorn | 0.38.0 | ASGI 서버 |
| SQLAlchemy | 2.0.45 | ORM |
| PyMySQL | 1.1.2 | MySQL 드라이버 |
| Pydantic | 2.12.5 | 요청/응답 스키마 검증 |
| python-jose | 3.5.0 | JWT 인증 |
| bcrypt | 3.2.0 | 비밀번호 해싱 |
| boto3 | 1.42.16 | AWS S3 파일 업로드/다운로드 |
| httpx | 0.28.1 | 카카오페이 비동기 HTTP 요청 |

---

## 프로젝트 구조

```
perpit_backend/
├── main.py              # FastAPI 앱 생성, 라우터 등록, CORS 설정
├── database.py          # MySQL 연결 + SQLAlchemy 세션 관리
├── models.py            # ORM 모델 정의 (6개 테이블)
├── schemas.py           # Pydantic 스키마
├── crud.py              # 공통 DB 조회/생성 헬퍼
├── core/
│   └── security.py      # 비밀번호 해싱, JWT 생성/검증
└── api/
    ├── auth.py          # 인증 라우터 (/auth)
    ├── sheets.py        # 악보 라우터 (/create_sheets)
    └── payment.py       # 결제 라우터 (/payment)
```

---

## 데이터베이스 모델

### User
- `user_id`, `password` (bcrypt), `name`, `email`
- `token_balance`: 토큰 잔액
- `social_provider`, `social_id`: 카카오 소셜 로그인

### Sheet
- `job_id` (unique), `title`, `file_path` (S3 URL)
- `purpose`, `style`, `difficulty`, `instrument`
- `creator_id` → User FK

### MusicJob
- `job_id`, `user_id`, `title`
- `original_s3_path`, `result_s3_path`
- `status`: `pending` / `completed` / `failed`

### KakaoPayPayment
- `tid`, `partner_order_id`, `total_amount`
- `status`: `READY` / `APPROVED` / `CANCELED` / `FAILED`
- `next_redirect_pc_url`, `next_redirect_mobile_url`

### TokenTransaction
- `amount`, `transaction_type`: `CHARGE` / `GENERATION` / `PURCHASE`
- `payment_id` (nullable), `description`

### MySheet
- 복합 PK: `(user_id, sheet_sid)` — 사용자가 저장한 악보

---

## API 엔드포인트

### 인증 `/auth`

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/auth/signup` | 회원가입 (user_id, email 중복 검증) |
| POST | `/auth/login` | 로그인 → JWT 반환 |
| GET | `/auth/check-id` | ID 중복 확인 |
| POST | `/auth/kakao` | 카카오 OAuth 콜백 (신규 사용자 자동 생성) |
| GET | `/auth/profile` | 프로필 조회 (인증 필요) |

### 악보 `/create_sheets`

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/create_sheets` | 오디오 업로드 + AI 작업 시작 (3토큰 차감, 202 반환) |
| GET | `/create_sheets/{job_id}` | 작업 상태 폴링 |
| GET | `/create_sheets/{job_id}/view` | MusicXML presigned URL 반환 |
| POST | `/create_sheets/callback/ai-result` | AI 서버 완료 콜백 수신 |
| GET | `/create_sheets/mysheets` | 내 악보 목록 |
| GET | `/create_sheets/mysheets/{sid}/view` | 개별 악보 MusicXML |
| POST | `/create_sheets/mysheets/{sid}/remix` | 난이도 변경 재생성 |

### 결제 `/payment`

| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/payment/ready` | 카카오페이 결제 준비 |
| GET | `/payment/approve` | 결제 승인 (카카오 리다이렉트) |
| GET | `/payment/cancel` | 결제 취소 처리 |
| GET | `/payment/fail` | 결제 실패 처리 |
| GET | `/payment/history` | 토큰 거래 내역 |

---

## 토큰 요금

| 상품 | 가격 |
|---|---|
| 10 토큰 | ₩1,000 |
| 30 토큰 | ₩2,500 |
| 50 토큰 | ₩4,000 |

악보 생성 1회: **3토큰** (작업 시작 시 즉시 차감)

---

## 시작하기

### 사전 요구사항

- Python 3.8+
- MySQL 서버

### 설치 및 실행

```bash
# venv 활성화 (Windows)
.\venv\Scripts\activate

# 의존성 설치
pip install -r requirements.txt

# 개발 서버
uvicorn main:app --reload

# 프로덕션 (pm2)
pm2 start "venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000" --name perpit-backend-server

# pm2 로그 확인
pm2 logs perpit-backend-server --lines 30
```

### 환경 변수

`.env` 파일을 생성하세요.

```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=perpit
DB_USER=root
DB_PASSWORD=비밀번호

# JWT
SECRET_KEY=jwt_시크릿_키
ALGORITHM=HS256

# AWS S3
AWS_ACCESS_KEY_ID=액세스_키
AWS_SECRET_ACCESS_KEY=시크릿_키
AWS_REGION=ap-northeast-2
S3_BUCKET_NAME=버킷_이름

# Kakao OAuth
KAKAO_REST_API_KEY=카카오_REST_API_키
KAKAO_REDIRECT_URI=http://도메인/auth/kakao/callback

# Kakao Pay
KAKAOPAY_SECRET_KEY=카카오페이_시크릿_키
KAKAOPAY_CID=가맹점_코드

# AI Server
AI_SERVER_URL=http://ai서버주소:5001/create_sheets/ai
```

---

## 인증 방식

- `core/security.py`에서 JWT 생성 (24시간 만료, HS256)
- `APIKeyHeader` 의존성으로 Bearer 토큰 추출 및 검증
- 소셜 사용자는 `social_provider` + `social_id`로 식별, 비밀번호 없음

---

## 악보 생성 처리 흐름

```
POST /create_sheets
  ├─ 토큰 잔액 확인 (3토큰 이상)
  ├─ 3토큰 차감 + TokenTransaction 기록
  ├─ 오디오 파일 → S3 업로드
  ├─ MusicJob 생성 (status=pending)
  └─ AI 서버에 비동기 요청 (POST /create_sheets/ai)

POST /create_sheets/callback/ai-result  (AI 서버 → 백엔드)
  ├─ result_s3_path 업데이트
  └─ MusicJob status → completed / failed
```
