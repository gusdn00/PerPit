# 기타 반주 알고리즘

코드 진행(C→Am→F→G)을 받아 기타 줄·프렛으로 짚고, 스타일별 리듬으로 쳐서 **TAB 악보(위: 오선보 / 아래: TAB)**를 만든다.

## 흐름

```
코드 진행
 └─ run.py:143  instrument=="2" → write_guitar_dual_staff_musicxml()
      ├─ ① _get_guitar_tab_notes(코드, 난이도)   : 어느 줄·프렛 (보이싱)
      ├─ ② _build_guitar_pattern_events(...)      : 어떤 리듬 (스타일 패턴)
      └─ ③ 마디로 잘라 MusicXML(오선보+TAB) 조립
```

## 코드 위치

| 무엇 | 파일 : 함수(행) |
|---|---|
| 진입점 | `src/io/guitar_tab_xml_writer.py` : `write_guitar_dual_staff_musicxml` (198) |
| ① 보이싱 | `src/arrange/arranger.py` : `_get_guitar_tab_notes` (160), 코드폼 `_GUITAR_TAB_SHAPES` (40) |
| ② 리듬 패턴 | `src/arrange/arranger.py` : `_build_guitar_pattern_events` (192) |
| ③ 마디 분할 | `src/io/guitar_tab_xml_writer.py` : `_split_events_by_measure` (124) |
| 발라드 템포·기타 분기 | `src/pipeline/run.py` : 123, 143 |

## ① 보이싱 (`_get_guitar_tab_notes`)

- 24개 major/minor 기타 폼(`_GUITAR_TAB_SHAPES`)에서 코드 조회 → 줄·프렛·midi로 변환.
- **Normal** = 모든 줄, **Easy** = 높은 4줄만.
- (버그 수정) Easy가 원래 낮은 3줄을 써서 3음이 빠져 major/minor가 안 갈렸음 → **높은 4줄**로 바꿔 3음 보존.

## ② 리듬 패턴 (`_build_guitar_pattern_events`)

2박 셀 패턴을 코드 길이만큼 반복. 이벤트 = `{beat, duration, tab_notes}` (여러 음=코드, 한 음=아르페지오).

| 스타일 | Easy | Normal |
|---|---|---|
| 락(1) | 다운+윗줄업(성기게) | 다운-업-다운-업(8분) |
| 발라드(2) | 아르페지오 성기게 | 아르페지오 촘촘 |
| 오리지널(3) | 2박당 1스트럼 | 매 박 스트럼 |

## ③ 악보 조립 (`write_guitar_dual_staff_musicxml`)

이벤트를 4박 마디로 자르고(빈 곳은 쉼표), 위=오선보 / 아래=TAB(6줄 EADGBE) 2단 스태프로 MusicXML 생성.

## 발라드 템포 (`run.py`)

발라드(style=2)면 `ctx.tempo *= 0.75` → 악보 빠르기만 느려짐(105→79).

## 옵션 값

악기: 피아노=1, 기타=2 / 난이도: Easy=1, Normal=2 / 스타일: 락=1, 발라드=2, 오리지널=3
