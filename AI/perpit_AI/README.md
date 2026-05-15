# PerPit AI

오디오 파일(MP3/WAV)을 MusicXML 악보로 변환하는 AI 파이프라인 서버입니다.  
YourMT3(Transformer 기반 멀티트랙 전사), librosa(코드 감지), music21(악보 생성)을 연결한 6단계 파이프라인으로 동작합니다.

---

## 기술 스택

| 라이브러리 | 버전 | 용도 |
|---|---|---|
| FastAPI + Uvicorn | — | HTTP 서버 (비동기) |
| YourMT3 | external | 멜로디 MIDI 추출 (Transformer 모델) |
| TensorFlow / Keras | 2.10.1 / 2.10.0 | YourMT3 의존성 |
| librosa | 0.11.0 | 코드 진행 + BPM 감지 |
| music21 | 9.9.1 | MusicXML 악보 생성 |
| pretty_midi / mido | 0.2.11 / 1.3.3 | MIDI 파일 처리 |
| soundfile | 0.13.1 | WAV I/O |
| ffmpeg | (시스템) | 오디오 포맷 변환 |

---

## 프로젝트 구조

```
perpit_AI/
├── src/
│   ├── api/
│   │   └── server.py              # FastAPI 엔드포인트 (POST /create_sheets/ai)
│   ├── audio/
│   │   └── preprocess.py          # ffmpeg 기반 표준 WAV 변환
│   ├── transcription/
│   │   └── yourmt3_extractor.py   # YourMT3 모델 로드/추론/멜로디 병합
│   ├── chord/
│   │   └── chords_extract.py      # librosa 코드 진행 + BPM 추출
│   ├── arrange/
│   │   └── arranger.py            # music21 악보(Score) 생성 (750+ 줄)
│   ├── pipeline/
│   │   ├── run.py                 # 파이프라인 전체 흐름 연결
│   │   ├── context.py             # 중간 결과 저장 dataclass
│   │   └── validate.py            # 입력 파라미터 검증
│   ├── io/
│   │   ├── musicxml_postprocess.py # 후처리 (빈 마디 제거)
│   │   └── guitar_tab_xml_writer.py # 기타 탭 MusicXML 생성
│   └── utils/
│       └── callback.py            # 완료/실패 결과를 백엔드로 전송
├── uploads/                       # 업로드된 오디오 임시 저장
├── outputs/                       # 결과물 ({job_id}/ 단위)
├── run.py                         # 단독 실행 (테스트용)
├── requirements.txt
└── handover.md                    # 상세 인수인계 문서
```

---

## 파이프라인 (6단계)

```
POST /create_sheets/ai
  └─ 파일 저장 → 202 즉시 응답 → 백그라운드 처리 시작

Step 1: preprocess_audio()
  MP3/WAV → 표준 WAV (16kHz, mono, 16-bit, ffmpeg)
  → outputs/{job_id}/audio/input_standard.wav

Step 2: transcribe_audio()  ← YourMT3
  표준 WAV → 멀티트랙 MIDI → 멜로디 병합 MIDI
  → outputs/{job_id}/midi/{이름}_melody.mid

Step 3: extract_chords()  ← librosa
  표준 WAV → 코드 진행 리스트 + BPM
  → [{"chord": "C", "start": 0.0, "end": 2.5, ...}, ...], 120.0

Step 4: arrange()  ← music21
  멜로디 MIDI + 코드 + BPM + 옵션 → music21.Score

Step 5: MusicXML 저장
  → outputs/{job_id}/score.xml

Step 6: callback()
  score.xml → POST http://백엔드주소:8000/create_sheets/callback/ai-result
```

---

## 악보 생성 규칙

### 입력 파라미터

| 파라미터 | 값 | 설명 |
|---|---|---|
| `instrument` | 1=피아노, 2=기타 | 출력 악기 |
| `purpose` | 1=반주용, 2=연주용 | 악보 구성 방식 |
| `style` | 1=팝, 2=발라드, 3=원곡 | 반주 패턴 스타일 |
| `difficulty` | 1=Easy, 2=Normal | 음표 양자화 + 보이싱 복잡도 |

### 악보 구성

| instrument | purpose | 오른손 | 왼손 |
|---|---|---|---|
| 피아노 (1) | 연주용 (2) | 멜로디 (YourMT3 MIDI) | 코드 반주 |
| 피아노 (1) | 반주용 (1) | 코드 보이싱 | 베이스라인 |
| 기타 (2) | 무관 | 코드 스트로크 패턴 | 없음 |

### 스타일별 반주 패턴

| 스타일 | 패턴 | velocity | 리듬 |
|---|---|---|---|
| 팝 (1) | 파워코드 | 110 | 2박 단위 |
| 발라드 (2) | 아르페지오 | 60 | 0.5박 단위 |
| 원곡 (3) | 블록코드 | 80 | 1박 단위 |

### 난이도별 양자화

| 난이도 | 음표 그리드 | 보이싱 |
|---|---|---|
| Easy (1) | 8분음표 | 근음 + 3음 |
| Normal (2) | 16분음표 | 근음 + 3음 + 5음 |

---

## 멜로디 병합 전략 (YourMT3)

YourMT3가 출력하는 멀티트랙 MIDI에서 단일 멜로디를 추출합니다.

1. `Singing Voice` 트랙이 있는 구간 → 보컬 노트 사용
2. 보컬 없는 구간 (인트로/간주) → 우선순위 높은 악기 트랙으로 채움
   - 우선순위: `Synth Lead > Piano > Guitar > Reed > Pipe > Brass > Strings > Organ > Synth Pad`
   - `Bass`, `Drums` 완전 제외
3. 보컬이 전혀 없으면 (순수 연주곡) → 우선순위 1위 트랙 단독 사용
4. 같은 시간대 겹침 판정: 50ms 버킷 단위

---

## 설치 방법 (GPU 서버)

### 1. Python 패키지

```bash
# CUDA 환경에서 (CPU 버전 torch 사용 금지)
pip install torch torchaudio
pip install fastapi uvicorn python-multipart
pip install soundfile librosa music21 pretty_midi mido
pip install huggingface_hub requests
```

### 2. ffmpeg 설치

```bash
# Ubuntu/Debian
sudo apt install ffmpeg
ffmpeg -version  # 확인
```

### 3. YourMT3 설치

```bash
git clone https://huggingface.co/spaces/mimbres/YourMT3 ~/YourMT3
pip install lightning>=2.2.1 transformers==4.45.1 numpy==1.26.4 \
  python-dotenv mido deprecated wandb
```

### 4. 체크포인트 다운로드 (~2GB)

```python
from huggingface_hub import hf_hub_download

hf_hub_download(
    repo_id='mimbres/YourMT3',
    repo_type='space',
    filename='amt/logs/2024/ptf_mc13_256_all_cross_v6_xk5_amp0811_edr005_attend_c_full_plus_2psn_nl26_sb_b26r_800k/checkpoints/model.ckpt',
    local_dir='/home/{user}/YourMT3',
)
```

### 5. 서버 실행

```bash
cd perpit_AI
uvicorn src.api.server:app --host 0.0.0.0 --port 5001
```

---

## 환경 변수

```env
YOURMT3_DIR=/home/user/YourMT3          # YourMT3 클론 경로 (기본: ~/YourMT3)
YOURMT3_MODEL=YPTF+Multi (PS)           # 모델 선택
BACKEND_CALLBACK_URL=http://백엔드주소:8000/create_sheets/callback/ai-result
```

---

## 테스트

### 코드 추출 + 편곡만 테스트 (YourMT3 없이)

```python
from pathlib import Path
from src.chord.chords_extract import extract_chords
from src.arrange.arranger import arrange

chords, bpm = extract_chords(Path("sample.wav"))
score = arrange(
    melody_midi_path=None,
    chords=chords,
    bpm=bpm,
    instrument="1",   # 피아노
    purpose="1",      # 반주용
    style="1",        # 팝
    difficulty="2",   # Normal
    title="테스트",
)
score.write("musicxml", "test_output.xml")
```

### 전체 파이프라인 테스트

```python
from pathlib import Path
from src.pipeline.run import run_pipeline

result = run_pipeline(
    args={
        "file": "sample.mp3",
        "title": "테스트",
        "instrument": "1",
        "purpose": "2",
        "style": "2",
        "difficulty": "2",
    },
    out_dir=Path("outputs/test_job"),
)
```

### API 테스트

```bash
curl -X POST http://localhost:5001/create_sheets/ai \
  -F "job_id=test001" \
  -F "title=테스트곡" \
  -F "instrument=1" \
  -F "purpose=2" \
  -F "style=2" \
  -F "difficulty=2" \
  -F "file=@sample.mp3"
```

---

## 주의사항

1. **YourMT3 체크포인트 경로**: `yourmt3_extractor.py`에서 `os.chdir(yourmt3_dir)`로 워킹 디렉토리를 변경하여 처리. 건드리지 말 것.
2. **GPU 권장**: YourMT3 추론은 CPU에서 메모리 부족 발생 가능. CUDA 환경 권장.
3. **GPU precision 자동 전환**: CUDA → bf16, CPU → float32 강제.
4. **콜백 URL**: `src/utils/callback.py`의 `BACKEND_CALLBACK_URL`이 기본 `http://127.0.0.1:8000/...`로 하드코딩되어 있음. 배포 시 수정 필요.
