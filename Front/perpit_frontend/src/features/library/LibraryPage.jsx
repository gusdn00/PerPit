import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PiArrowsClockwise, PiDownloadSimple, PiMagnifyingGlass, PiMusicNotesSimple, PiTrash,
} from 'react-icons/pi';
import { Badge, Button, Card, Chip, EmptyState, Modal, Spinner } from '../../shared/ui';
import { INSTRUMENT, labelOf } from '../../shared/lib/sheetOptions';
import useToast from '../../shared/hooks/useToast';
import RemixModal from './RemixModal';
import DownloadModal from './DownloadModal';
import exportPdf from './exportPdf';
import axiosInstance from '../../axiosInstance';
import './library.css';

const FILTERS = [
  { value: 'all', label: '전체' },
  { value: 1, label: '피아노' },
  { value: 2, label: '기타' },
];

export default function LibraryPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [sheets, setSheets] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [remixTarget, setRemixTarget] = useState(null);
  const [remixLoading, setRemixLoading] = useState(false);
  const [downloadTarget, setDownloadTarget] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let alive = true;
    axiosInstance.get('/create_sheets/mysheets')
      .then((res) => { if (alive) setSheets(res.data?.data ?? []); })
      .catch(() => {
        if (alive) { setSheets([]); toast.error('악보 목록을 불러오지 못했습니다.'); }
      });
    return () => { alive = false; };
  }, [toast]);

  const visible = useMemo(() => {
    if (!sheets) return [];
    const q = query.trim().toLowerCase();
    return sheets.filter((s) => {
      const byFilter = filter === 'all' || s.instrument === filter;
      const byQuery = !q || (s.name ?? '').toLowerCase().includes(q);
      return byFilter && byQuery;
    });
  }, [sheets, filter, query]);

  const open = (sheet) => navigate(`/sheet/${sheet.sid}`, { state: { title: sheet.name } });

  const remix = async (options) => {
    setRemixLoading(true);
    try {
      const res = await axiosInstance.post(
        `/create_sheets/mysheets/${remixTarget.sid}/remix`,
        options
      );
      const jobId = res.data?.jobId ?? res.data?.job_id;
      setRemixTarget(null);
      if (jobId) navigate(`/preview/${jobId}`, { state: { title: remixTarget.name } });
      else toast.error('작업 번호를 받지 못했습니다.');
    } catch {
      toast.error('다시 만들기 요청에 실패했습니다.');
    } finally {
      setRemixLoading(false);
    }
  };

  const downloadXml = () => {
    const a = document.createElement('a');
    a.href = downloadTarget.link;
    a.download = `${downloadTarget.name || 'sheet'}.musicxml`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setDownloadTarget(null);
  };

  const downloadPdf = async () => {
    setPdfLoading(true);
    try {
      await exportPdf(downloadTarget);
      setDownloadTarget(null);
    } catch (err) {
      toast.error(`PDF 생성에 실패했습니다. ${err.message ?? ''}`);
    } finally {
      setPdfLoading(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await axiosInstance.delete(`/create_sheets/mysheets/${deleteTarget.sid}`);
      setSheets((list) => list.filter((s) => s.sid !== deleteTarget.sid));
      toast.success('악보를 삭제했어요.');
      setDeleteTarget(null);
    } catch {
      toast.error('삭제에 실패했습니다.');
    } finally {
      setDeleting(false);
    }
  };

  if (sheets === null) {
    return (
      <div className="pp-container pp-library" style={{ textAlign: 'center', padding: 'var(--sp-8) 0' }}>
        <Spinner large />
      </div>
    );
  }

  return (
    <div className="pp-container pp-library">
      <div className="pp-library__head">
        <h1 className="pp-library__title">내 악보</h1>
        <div className="pp-library__filters">
          {FILTERS.map((f) => (
            <Chip key={f.value} selected={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.label}
            </Chip>
          ))}
        </div>
        <div className="pp-library__search">
          <PiMagnifyingGlass aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="제목 검색"
            aria-label="악보 제목 검색"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<PiMusicNotesSimple />}
          title={sheets.length === 0 ? '아직 만든 악보가 없어요' : '조건에 맞는 악보가 없어요'}
          body={sheets.length === 0
            ? '음원을 올리면 몇 분 안에 첫 악보가 만들어져요.'
            : '필터나 검색어를 바꿔보세요.'}
          action={sheets.length === 0
            ? <Button variant="primary" onClick={() => navigate('/')}>악보 만들러 가기</Button>
            : null}
        />
      ) : (
        <div className="pp-library__grid">
          {visible.map((sheet) => (
            <Card key={sheet.sid}>
              <div
                className="pp-sheettile__thumb"
                onClick={() => open(sheet)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') open(sheet); }}
                aria-label={`${sheet.name} 열기`}
              >
                <PiMusicNotesSimple aria-hidden="true" />
              </div>

              {/* Only rendered if the server starts returning these — the
                  list endpoint currently sends neither. */}
              {(sheet.difficulty != null || sheet.created_at) && (
                <div className="pp-sheettile__meta">
                  {sheet.difficulty != null && <Badge level={sheet.difficulty} />}
                  {sheet.created_at && (
                    <span className="pp-sheettile__date pp-num">
                      {new Date(sheet.created_at).toLocaleDateString('ko-KR')}
                    </span>
                  )}
                </div>
              )}

              <p className="pp-sheettile__name">{sheet.name || '제목 없음'}</p>
              <p className="pp-sheettile__sub">{labelOf(INSTRUMENT, sheet.instrument) || ' '}</p>

              <div className="pp-sheettile__actions">
                <button className="pp-iconbtn" onClick={() => setDownloadTarget(sheet)} aria-label="다운로드">
                  <PiDownloadSimple />
                </button>
                <button className="pp-iconbtn" onClick={() => setRemixTarget(sheet)} aria-label="다시 만들기">
                  <PiArrowsClockwise />
                </button>
                <button
                  className="pp-iconbtn pp-iconbtn--danger"
                  onClick={() => setDeleteTarget(sheet)}
                  aria-label="삭제"
                >
                  <PiTrash />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <RemixModal
        sheet={remixTarget}
        onConfirm={remix}
        onClose={() => setRemixTarget(null)}
        loading={remixLoading}
      />

      <DownloadModal
        sheet={downloadTarget}
        onXml={downloadXml}
        onPdf={downloadPdf}
        onClose={() => setDownloadTarget(null)}
        pdfLoading={pdfLoading}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="악보를 삭제할까요?"
        subtitle={deleteTarget?.name}
        closable={!deleting}
        actions={[
          <Button key="c" variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>취소</Button>,
          <Button key="d" variant="accent" onClick={remove} disabled={deleting}>
            {deleting ? '삭제 중...' : '삭제'}
          </Button>,
        ]}
      >
        <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--c-text-muted)' }}>
          삭제한 악보는 되돌릴 수 없어요.
        </p>
      </Modal>
    </div>
  );
}
