import React from 'react';
import { PiFileCode, PiFilePdf } from 'react-icons/pi';
import { Modal, Spinner } from '../../shared/ui';
import './library.css';

export default function DownloadModal({ sheet, onXml, onPdf, onClose, pdfLoading }) {
  return (
    <Modal
      open={Boolean(sheet)}
      onClose={onClose}
      title="어떤 형식으로 받을까요?"
      subtitle={sheet?.name}
      closable={!pdfLoading}
    >
      <div className="pp-format">
        <button type="button" className="pp-format__opt" onClick={onXml} disabled={pdfLoading}>
          <div className="pp-format__icon" aria-hidden="true"><PiFileCode /></div>
          <p className="pp-format__name">MusicXML</p>
          <p className="pp-format__desc">피날레·뮤즈스코어 같은 편집 프로그램에서 열 수 있어요</p>
        </button>

        <button type="button" className="pp-format__opt" onClick={onPdf} disabled={pdfLoading}>
          <div className="pp-format__icon" aria-hidden="true"><PiFilePdf /></div>
          <p className="pp-format__name">PDF</p>
          <p className="pp-format__desc">바로 인쇄하거나 공유하기 좋아요</p>
        </button>
      </div>

      {pdfLoading && (
        <p style={{
          display: 'flex', alignItems: 'center', gap: 8, marginTop: 'var(--sp-4)',
          fontSize: 'var(--fs-xs)', color: 'var(--c-text-muted)',
        }}>
          <Spinner /> PDF를 만들고 있어요. 악보가 길면 조금 걸릴 수 있어요.
        </p>
      )}
    </Modal>
  );
}
