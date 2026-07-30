"""
run_demo.py - 시연용 파이프라인 (하드코딩)

실제 AI 처리 없이, 업로드된 mp3 **파일명으로 곡을 판별**하고
사용자가 고른 옵션(용도/스타일/난이도)에 맞는 **미리 만든 악보 XML**을 반환한다.

지원 곡(3): 그녀는 예뻤다 / 외톨이야 / blueming  (기타 악보 36개, outputs/demo/sheets/)

옵션 코드:
  instrument "1"=피아노, "2"=기타
  purpose    "1"=반주,   "2"=연주
  style      "1"=락,     "2"=발라드, "3"=오리지널
  difficulty "1"=Easy,   "2"=Normal

악보 파일명 규칙: {곡}_{악기}_{용도}_{스타일}_{난이도}.musicxml
"""

from pathlib import Path
import shutil
import unicodedata

_SHEET_DIR = Path(__file__).parent.parent.parent / "outputs" / "demo" / "sheets"

# 정규화(공백제거·소문자·NFC)된 판별 키 → 악보 파일 접두사
_SONG_KEYS = {
    "그녀는예뻤다": "그녀는예뻤다",
    "외톨이야": "외톨이야",
    "blueming": "blueming",
}
_INSTRUMENT = {"1": "피아노", "2": "기타"}
_PURPOSE = {"1": "반주", "2": "연주"}
_STYLE = {"1": "락", "2": "발라드", "3": "오리지널"}
_DIFF = {"1": "Easy", "2": "Normal"}

# 매칭 실패 시 최종 폴백(데모가 절대 안 죽게)
_FALLBACK = "그녀는예뻤다_기타_연주_오리지널_Normal.musicxml"


def _norm(s) -> str:
    return unicodedata.normalize("NFC", str(s)).replace(" ", "").lower()


def _detect_song(*candidates) -> str | None:
    """파일명/제목 등에서 3곡 중 하나를 찾는다(공백·대소문자·자모정규화 무시)."""
    for c in candidates:
        if not c:
            continue
        stem = _norm(Path(str(c)).stem)
        for key, prefix in _SONG_KEYS.items():
            k = _norm(key)
            if k and (k in stem or stem in k):
                return prefix
    return None


def run_pipeline(args: dict, out_dir: Path) -> str:
    instrument = str(args.get("instrument", "2"))
    purpose = str(args.get("purpose", "2"))
    style = str(args.get("style", "3"))
    difficulty = str(args.get("difficulty", "2"))

    # 곡 판별: 원본 파일명 → 제목 → 저장 경로 순으로 시도
    song = _detect_song(args.get("filename"), args.get("title"), args.get("file"))

    out_dir.mkdir(parents=True, exist_ok=True)
    dst = out_dir / "score.xml"

    src = None
    if song:
        name = (
            f"{song}_{_INSTRUMENT.get(instrument,'기타')}"
            f"_{_PURPOSE.get(purpose,'연주')}_{_STYLE.get(style,'오리지널')}"
            f"_{_DIFF.get(difficulty,'Normal')}.musicxml"
        )
        cand = _SHEET_DIR / name
        if cand.exists():
            src = cand
            print(f"[Demo] 곡='{song}' 옵션 매칭 → {name}")
        else:
            print(f"[Demo] 곡='{song}' 이지만 해당 조합 악보 없음: {name}")

    if src is None:
        src = _SHEET_DIR / _FALLBACK
        print(f"[Demo] 폴백 사용 → {_FALLBACK} (곡 판별 실패 또는 조합 없음)")

    shutil.copy2(src, dst)
    print(f"[Demo] {src.name} → {dst}")
    return str(dst)
