import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import {
  PiArrowLeft, PiBookmarkSimple, PiDownloadSimple, PiMetronome,
  PiMusicNotes, PiPause, PiPlay, PiStop, PiLock, PiLockOpen, PiSlidersHorizontal,
} from 'react-icons/pi';
import { Button, Spinner } from '../../shared/ui';
import useToast from '../../shared/hooks/useToast';
import useSheetPlayer from './useSheetPlayer';
import { keyNameFor } from '../../shared/lib/musicxml';
import axiosInstance from '../../axiosInstance';
import './viewer.css';

/* Two entry points share this screen:
 *  /sheet/:sid        a saved sheet
 *  /preview/:jobId    a sheet that was just generated but not saved yet
 * The old build routed both through localStorage, which is why the
 * complete → viewer hand-off silently broke. */
export default function ViewerPage({ mode = 'sheet' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const scrollRef = useRef(null);

  const [xmlText, setXmlText] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const title = location.state?.title ?? '악보';

  useEffect(() => {
    if (!sheetOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setSheetOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (mode === 'preview') {
          const meta = await axiosInstance.get(`/create_sheets/${id}/view`);
          const url = meta.data?.view_url;
          if (!url) throw new Error('no view url');
          const file = await axios.get(url, { responseType: 'text' });
          if (alive) setXmlText(file.data);
        } else {
          const res = await axiosInstance.get(`/create_sheets/mysheets/${id}/view`, {
            responseType: 'text',
          });
          if (alive) setXmlText(res.data);
        }
      } catch {
        if (alive) setLoadError('악보를 불러오지 못했습니다.');
      }
    })();
    return () => { alive = false; };
  }, [id, mode]);

  const { containerRef, state, actions } = useSheetPlayer({
    xmlText,
    scrollTargetRef: scrollRef,
  });

  const save = async () => {
    setSaving(true);
    try {
      await axiosInstance.post(`/create_sheets/${id}/add`);
      setSaved(true);
      toast.success('내 악보에 저장했어요.');
    } catch {
      toast.error('저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const download = async () => {
    try {
      const url = mode === 'preview'
        ? (await axiosInstance.get(`/create_sheets/${id}/view`)).data?.view_url
        : `${axiosInstance.defaults.baseURL}/create_sheets/mysheets/${id}/view`;
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title}.musicxml`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      toast.error('다운로드 링크를 가져오지 못했습니다.');
    }
  };

  const error = loadError ?? state.error;
  if (error) {
    return (
      <div className="pp-viewer__center">
        <p style={{ fontSize: 'var(--fs-body)', fontWeight: 'var(--fw-bold)' }}>{error}</p>
        <Button variant="ghost" onClick={() => navigate('/library')}>내 악보로 가기</Button>
      </div>
    );
  }

  if (!xmlText) {
    return (
      <div className="pp-viewer__center">
        <Spinner large label="악보 불러오는 중" />
        <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--c-text-muted)' }}>악보를 불러오는 중이에요</p>
      </div>
    );
  }

  const busy = !state.ready || state.reloading;
  const progress = state.totalMeasures > 0
    ? Math.min((state.measure / state.totalMeasures) * 100, 100)
    : 0;

  return (
    <div className="pp-viewer">
      <div className="pp-viewer__top">
        <button className="pp-viewer__back" onClick={() => navigate(-1)} aria-label="뒤로">
          <PiArrowLeft />
        </button>
        <h1 className="pp-viewer__title">{title}</h1>

        <div className="pp-viewer__tools">
          {mode === 'preview' && (
            <Button variant="ghost" size="sm" onClick={save} disabled={saving || saved}>
              <PiBookmarkSimple aria-hidden="true" />
              {saved ? '저장됨' : saving ? '저장 중...' : '내 악보에 저장'}
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={download}>
            <PiDownloadSimple aria-hidden="true" />
            다운로드
          </Button>
        </div>

        <button
          className="pp-viewer__settings-btn"
          onClick={() => setSheetOpen(true)}
          aria-label="악보 설정 열기"
          aria-expanded={sheetOpen}
        >
          <PiSlidersHorizontal />
        </button>
      </div>

      <div className="pp-viewer__body">
        <div className="pp-viewer__scroll" ref={scrollRef}>
          {busy && (
            <div className="pp-viewer__overlay">
              <Spinner />
              {state.reloading ? '악보 갱신 중' : '악보 그리는 중'}
            </div>
          )}
          <div className="pp-viewer__paper">
            <div ref={containerRef} />
          </div>
        </div>

        {sheetOpen && (
          <div
            className="pp-viewer__scrim"
            onClick={() => setSheetOpen(false)}
            role="presentation"
          />
        )}

        <aside
          className={`pp-viewer__rail${sheetOpen ? ' is-open' : ''}`}
          aria-label="악보 설정"
        >
          <div className="pp-rail__group">
            <span className="pp-rail__label">Tempo</span>
            <div className="pp-rail__row">
              <button className="pp-rail__adj" onClick={() => actions.changeBpm(state.bpm - 1)} disabled={busy} aria-label="템포 내리기">−</button>
              <span className="pp-rail__value">{state.bpm}</span>
              <button className="pp-rail__adj" onClick={() => actions.changeBpm(state.bpm + 1)} disabled={busy} aria-label="템포 올리기">+</button>
            </div>
            <input
              className="pp-rail__slider"
              type="range" min={50} max={200} step={1}
              value={state.bpm}
              onChange={(e) => actions.changeBpm(Number(e.target.value))}
              disabled={busy}
              aria-label="템포"
            />
          </div>

          {!state.isTab && (
            <div className="pp-rail__group">
              <span className="pp-rail__label">Key</span>
              <div className="pp-rail__row">
                <button className="pp-rail__adj" onClick={() => actions.shiftKey(-1)} disabled={busy} aria-label="반음 내리기">♭</button>
                <span className="pp-rail__value">{keyNameFor(state.originalFifths, state.transpose)}</span>
                <button className="pp-rail__adj" onClick={() => actions.shiftKey(1)} disabled={busy} aria-label="반음 올리기">♯</button>
              </div>
              {state.transpose !== 0 && (
                <p style={{ marginTop: 6, textAlign: 'center', fontSize: 'var(--fs-badge)', color: 'var(--c-accent)' }} className="pp-num">
                  {state.transpose > 0 ? `+${state.transpose}` : state.transpose}
                </p>
              )}
            </div>
          )}

          <div className="pp-rail__group">
            <span className="pp-rail__label">Tools</span>
            <button
              className={`pp-rail__toggle ${state.metronomeOn ? 'is-on' : ''}`}
              onClick={actions.toggleMetronome}
              aria-pressed={state.metronomeOn}
            >
              <PiMetronome aria-hidden="true" /> 메트로놈
            </button>
            <button
              className={`pp-rail__toggle ${state.solfegeOn ? 'is-on' : ''}`}
              onClick={actions.toggleSolfege}
              disabled={busy || state.isTab}
              aria-pressed={state.solfegeOn}
              title={state.isTab ? 'TAB 악보에서는 쓸 수 없어요' : undefined}
            >
              <PiMusicNotes aria-hidden="true" /> 계이름
            </button>
            <button
              className={`pp-rail__toggle ${state.autoScroll ? 'is-on' : ''}`}
              onClick={actions.toggleAutoScroll}
              aria-pressed={state.autoScroll}
            >
              {state.autoScroll ? <PiLock aria-hidden="true" /> : <PiLockOpen aria-hidden="true" />}
              자동 스크롤
            </button>
          </div>

          {/* The top bar has no room for these on mobile, so they live here. */}
          <div className="pp-rail__group pp-rail__done">
            <span className="pp-rail__label">File</span>
            {mode === 'preview' && (
              <Button variant="ghost" size="sm" block onClick={save} disabled={saving || saved}>
                <PiBookmarkSimple aria-hidden="true" />
                {saved ? '저장됨' : saving ? '저장 중...' : '내 악보에 저장'}
              </Button>
            )}
            <Button
              variant="primary" size="sm" block onClick={download}
              style={{ marginTop: 'var(--sp-2)' }}
            >
              <PiDownloadSimple aria-hidden="true" /> 다운로드
            </Button>
            <Button
              variant="quiet" size="sm" block onClick={() => setSheetOpen(false)}
              style={{ marginTop: 'var(--sp-3)' }}
            >
              닫기
            </Button>
          </div>
        </aside>
      </div>

      <div className="pp-viewer__transport">
        <button className="pp-transport__btn" onClick={actions.togglePlay} disabled={busy} aria-label={state.isPlaying ? '일시정지' : '재생'}>
          {state.isPlaying ? <PiPause /> : <PiPlay />}
        </button>
        <button className="pp-transport__btn pp-transport__btn--ghost" onClick={actions.stop} disabled={busy} aria-label="정지">
          <PiStop />
        </button>
        <div className="pp-transport__track">
          <div className="pp-transport__fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="pp-transport__count">
          {state.measure} / {state.totalMeasures} 마디
        </span>
      </div>
    </div>
  );
}
