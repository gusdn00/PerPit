import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PiMusicNoteSimple } from 'react-icons/pi';
import {
  Button, Card, Dropzone, Input, Modal, OptionGroup, Spinner, Stepper,
} from '../../shared/ui';
import useSession from '../../shared/hooks/useSession';
import useToast from '../../shared/hooks/useToast';
import useSheetJob from './useSheetJob';
import {
  DEFAULT_OPTIONS, DIFFICULTY, INSTRUMENT, PURPOSE, SHEET_COST, STYLE,
} from '../../shared/lib/sheetOptions';
import axiosInstance from '../../axiosInstance';
import './create.css';

const STEPS = ['옵션 선택', '생성 중', '완료'];

const STAGES = ['멜로디 추출', '코드 감지', '악보 생성'];

function Waveform() {
  // Decorative stand-in until the API returns real peak data.
  const bars = useMemo(
    () => Array.from({ length: 48 }, (_, i) => 14 + Math.abs(Math.sin(i * 0.7)) * 34),
    []
  );
  return (
    <div className="pp-create__waveform" aria-hidden="true">
      {bars.map((h, i) => <span key={i} className="pp-create__bar" style={{ height: h }} />)}
    </div>
  );
}

function formatSize(bytes) {
  if (!bytes) return '';
  // Anything under a megabyte reads as "0.0 MB", so switch units.
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function CreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { isLoggedIn, balance, refreshBalance } = useSession();

  const [file, setFile] = useState(location.state?.presetFile ?? null);
  const [title, setTitle] = useState(
    location.state?.presetFile?.name?.replace(/\.[^.]+$/, '') ?? ''
  );
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [submitting, setSubmitting] = useState(false);
  const [jobId, setJobId] = useState(null);
  const [needTokens, setNeedTokens] = useState(false);
  const [stage, setStage] = useState(0);

  const { status, progress, result } = useSheetJob(jobId);

  useEffect(() => {
    if (!isLoggedIn) navigate('/login', { replace: true, state: { from: '/create' } });
  }, [isLoggedIn, navigate]);

  // Stages are a readability device: the API reports a single opaque status,
  // so advance them off the progress figure rather than inventing telemetry.
  useEffect(() => {
    setStage(progress > 66 ? 2 : progress > 33 ? 1 : 0);
  }, [progress]);

  useEffect(() => {
    if (status === 'completed' && result) {
      refreshBalance();
      navigate(`/preview/${jobId}`, { replace: true, state: { title } });
    }
    if (status === 'failed') {
      toast.error('악보 생성에 실패했습니다. 다른 음원으로 다시 시도해보세요.');
      setJobId(null);
    }
  }, [status, result, jobId, navigate, refreshBalance, title, toast]);

  const setOption = (key) => (value) => setOptions((o) => ({ ...o, [key]: value }));

  const submit = async () => {
    if (!file) { toast.error('음원 파일을 먼저 올려주세요.'); return; }
    if (!title.trim()) { toast.error('곡 제목을 입력해주세요.'); return; }
    if (balance !== null && balance < SHEET_COST) { setNeedTokens(true); return; }

    setSubmitting(true);
    const form = new FormData();
    form.append('file', file);
    form.append('title', title.trim());
    form.append('instrument', options.instrument);
    form.append('purpose', options.purpose);
    form.append('style', options.style);
    form.append('difficulty', options.difficulty);

    try {
      const res = await axiosInstance.post('/create_sheets', form);
      const id = res.data?.jobId;
      if (!id) { toast.error('작업 번호를 받지 못했습니다.'); return; }
      setJobId(id);
    } catch (err) {
      const code = err?.response?.status;
      const msg = err?.response?.data?.detail ?? err?.response?.data?.message ?? '';
      if (code === 402 || /token|balance|credit/i.test(msg)) setNeedTokens(true);
      else toast.error('악보 생성 요청에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  /* ---- Step 2: generating ---- */
  if (jobId) {
    return (
      <div className="pp-container pp-create">
        <Stepper steps={STEPS} current={1} />
        <div className="pp-gen">
          <Spinner large label="악보 생성 중" />
          <h1 className="pp-gen__title">악보를 만들고 있어요</h1>
          <p className="pp-gen__desc">
            음원을 분석해 악보로 옮기는 중입니다.<br />
            보통 수십 초, 길면 <span className="pp-num">1~2</span>분 정도 걸려요.
          </p>

          <div className="pp-gen__track">
            <div className="pp-gen__fill" style={{ width: `${progress}%` }} />
          </div>

          <div className="pp-gen__stages">
            {STAGES.map((s, i) => (
              <span
                key={s}
                className={`pp-gen__stage ${i === stage ? 'is-active' : i < stage ? 'is-done' : ''}`}
              >
                {s}
              </span>
            ))}
          </div>

          <p className="pp-gen__aside">
            창을 닫아도 작업은 계속돼요. 완성된 악보는 내 악보에서 볼 수 있어요.
          </p>
        </div>
      </div>
    );
  }

  /* ---- Step 1: options ---- */
  const low = balance !== null && balance < SHEET_COST;

  return (
    <div className="pp-container pp-create">
      <Stepper steps={STEPS} current={0} />

      <div className="pp-create__grid">
        <Card className="pp-create__filecard">
          {file ? (
            <>
              <Waveform />
              <p className="pp-create__filename">{file.name}</p>
              <p className="pp-create__filesize pp-num">{formatSize(file.size)}</p>
              <Button
                variant="ghost"
                size="sm"
                block
                style={{ marginTop: 'var(--sp-3)' }}
                onClick={() => setFile(null)}
              >
                파일 바꾸기
              </Button>
            </>
          ) : (
            <Dropzone file={file} onFile={setFile} onError={(m) => m && toast.error(m)} />
          )}
        </Card>

        <div>
          <Input
            label="곡 제목"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예: 월광 소나타 3악장"
            maxLength={50}
          />
          <OptionGroup label="악기" options={INSTRUMENT} value={options.instrument} onChange={setOption('instrument')} />
          <OptionGroup label="목적" options={PURPOSE} value={options.purpose} onChange={setOption('purpose')} />
          <OptionGroup label="스타일" options={STYLE} value={options.style} onChange={setOption('style')} />
          <OptionGroup label="난이도" options={DIFFICULTY} value={options.difficulty} onChange={setOption('difficulty')} />
        </div>
      </div>

      <div className="pp-create__foot">
        <p className={`pp-create__cost ${low ? 'pp-create__cost--low' : ''}`}>
          <strong className="pp-num">{SHEET_COST}</strong>토큰 소모
          {balance !== null && <> · 잔액 <span className="pp-num">{balance}</span>토큰</>}
        </p>
        <div className="pp-create__actions">
          <Button variant="ghost" onClick={() => navigate('/')}>취소</Button>
          <Button variant="primary" onClick={submit} disabled={submitting || !file}>
            {submitting ? '요청 중...' : '악보 만들기'}
          </Button>
        </div>
      </div>

      <Modal
        open={needTokens}
        onClose={() => setNeedTokens(false)}
        title="토큰이 부족해요"
        subtitle={`악보 1장에 ${SHEET_COST}토큰이 필요해요.`}
        actions={[
          <Button key="c" variant="ghost" onClick={() => setNeedTokens(false)}>나중에</Button>,
          <Button key="g" variant="accent" onClick={() => navigate('/billing')}>충전하러 가기</Button>,
        ]}
      >
        <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--c-text-muted)' }}>
          <PiMusicNoteSimple style={{ verticalAlign: '-2px' }} aria-hidden="true" />{' '}
          현재 잔액은 <span className="pp-num">{balance ?? 0}</span>토큰이에요.
        </p>
      </Modal>
    </div>
  );
}
