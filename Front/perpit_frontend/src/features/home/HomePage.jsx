import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PiMusicNotesSimple, PiWaveform, PiSlidersHorizontal, PiFilePdf,
} from 'react-icons/pi';
import { Badge, Card, Dropzone } from '../../shared/ui';
import useSession from '../../shared/hooks/useSession';
import { INSTRUMENT, SHEET_COST, labelOf } from '../../shared/lib/sheetOptions';
import axiosInstance from '../../axiosInstance';
import './home.css';

const RECENT_LIMIT = 3;

function RecentSheets({ isLoggedIn }) {
  const [sheets, setSheets] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoggedIn) { setSheets([]); return; }
    let alive = true;
    axiosInstance.get('/create_sheets/mysheets')
      .then((res) => { if (alive) setSheets(res.data?.data ?? []); })
      .catch(() => { if (alive) setSheets([]); });
    return () => { alive = false; };
  }, [isLoggedIn]);

  if (!isLoggedIn) return null;

  if (sheets === null) {
    return (
      <section className="pp-section">
        <div className="pp-section__head"><h2 className="pp-section__title">최근 악보</h2></div>
        <div className="pp-sheetgrid">
          {Array.from({ length: RECENT_LIMIT }).map((_, i) => (
            <div key={i} className="pp-skeleton" style={{ height: 200 }} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="pp-section">
      <div className="pp-section__head">
        <h2 className="pp-section__title">최근 악보</h2>
        {sheets.length > 0 && <Link to="/library" className="pp-section__more">전체 보기</Link>}
      </div>

      {sheets.length === 0 ? (
        <p className="pp-empty">아직 만든 악보가 없어요. 위에 음원을 올려 첫 악보를 만들어보세요.</p>
      ) : (
        <div className="pp-sheetgrid">
          {sheets.slice(0, RECENT_LIMIT).map((sheet) => (
            <Card
              key={sheet.sid}
              interactive
              onClick={() => navigate(`/sheet/${sheet.sid}`, { state: { title: sheet.name } })}
            >
              <div className="pp-sheetcard__thumb" aria-hidden="true">
                <PiMusicNotesSimple />
              </div>
              {/* The list endpoint returns sid, name, link and instrument only.
                  These two render if the server ever starts sending them. */}
              {(sheet.difficulty != null || sheet.created_at) && (
                <div className="pp-sheetcard__meta">
                  {sheet.difficulty != null && <Badge level={sheet.difficulty} />}
                  {sheet.created_at && (
                    <span className="pp-sheetcard__date pp-num">
                      {new Date(sheet.created_at).toLocaleDateString('ko-KR')}
                    </span>
                  )}
                </div>
              )}
              <p className="pp-sheetcard__name">{sheet.name || '제목 없음'}</p>
              {labelOf(INSTRUMENT, sheet.instrument) && (
                <p className="pp-sheetcard__sub">{labelOf(INSTRUMENT, sheet.instrument)}</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

const FEATURES = [
  { icon: <PiWaveform />, title: '멜로디 자동 추출', body: '음원에서 멜로디와 코드를 분리해 인식합니다.' },
  { icon: <PiSlidersHorizontal />, title: '난이도 조절', body: '연주용과 반주용, 쉬운 버전을 골라 만듭니다.' },
  { icon: <PiFilePdf />, title: 'PDF · MusicXML', body: '브라우저에서 바로 보고 원하는 형식으로 받습니다.' },
];

export default function HomePage() {
  const { isLoggedIn, balance } = useSession();
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Picking a file is the start of the flow — hand it straight to the
  // option step instead of making the user click through a landing CTA.
  useEffect(() => {
    if (!file) return;
    if (!isLoggedIn) {
      navigate('/login', { state: { from: '/', reason: 'upload' } });
      return;
    }
    navigate('/create', { state: { presetFile: file } });
  }, [file, isLoggedIn, navigate]);

  return (
    <div className="pp-home pp-container">
      <section className="pp-hero">
        <h1 className="pp-hero__title">Turn your audio into your own sheet!</h1>
        <p className="pp-hero__sub">
          오디오 파일을 업로드하면 AI가 전문 악보를 몇 초 만에 생성합니다.
        </p>
      </section>

      <div className="pp-home__zone">
        <Dropzone file={file} onFile={setFile} onError={setError} />
        {error && <p className="pp-home__error" role="alert">{error}</p>}
        {isLoggedIn && balance !== null && (
          <p className="pp-home__cost">
            악보 <span className="pp-num">1</span>장에 <span className="pp-num">{SHEET_COST}</span>토큰 ·
            현재 잔액 <span className="pp-num">{balance}</span>토큰
          </p>
        )}
      </div>

      {isLoggedIn ? (
        <RecentSheets isLoggedIn={isLoggedIn} />
      ) : (
        <div className="pp-features">
          {FEATURES.map((f) => (
            <div key={f.title}>
              <div className="pp-feature__icon" aria-hidden="true">{f.icon}</div>
              <p className="pp-feature__title">{f.title}</p>
              <p className="pp-feature__body">{f.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
