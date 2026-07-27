import React, { useCallback, useId, useRef, useState } from 'react';
import { PiCloudArrowUp, PiMusicNotesSimple, PiX } from 'react-icons/pi';
import Button from './Button';
import './ui.css';

/* Mirrors the server: Back/perpit_backend/api/sheets.py accepts only
 * .mp3 and .wav, and the AI pipeline rejects anything else again. */
const ACCEPT = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave'];

function validate(file) {
  if (!file) return '파일을 찾을 수 없습니다.';
  const okType = ACCEPT.includes(file.type) || /\.(mp3|wav)$/i.test(file.name);
  if (!okType) return 'MP3 또는 WAV 파일만 올릴 수 있습니다.';
  return null;
}

export default function Dropzone({ file, onFile, onError, disabled = false }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const accept = useCallback((picked) => {
    const problem = validate(picked);
    if (problem) { onError?.(problem); return; }
    onError?.(null);
    onFile(picked);
  }, [onFile, onError]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const picked = e.dataTransfer.files?.[0];
    if (picked) accept(picked);
  };

  const open = () => { if (!disabled) inputRef.current?.click(); };

  const clear = (e) => {
    e.stopPropagation();
    onFile(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const classes = [
    'pp-dropzone',
    dragging ? 'is-dragging' : '',
    disabled ? 'is-disabled' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classes}
      onClick={open}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="오디오 파일 업로드"
      aria-disabled={disabled}
    >
      <span className="pp-dropzone__icon" aria-hidden="true">
        {file ? <PiMusicNotesSimple /> : <PiCloudArrowUp />}
      </span>

      {file ? (
        <span className="pp-dropzone__file">
          {file.name}
          <PiX
            role="button"
            aria-label="선택한 파일 지우기"
            onClick={clear}
            style={{ cursor: 'pointer' }}
          />
        </span>
      ) : (
        <>
          <span className="pp-dropzone__title">파일을 업로드하거나 끌어다 놓으세요</span>
          <span className="pp-dropzone__hint">MP3 또는 WAV</span>
        </>
      )}

      <Button variant="primary" size="md" onClick={(e) => { e.stopPropagation(); open(); }} disabled={disabled}>
        {file ? '다른 파일 선택' : '오디오 파일 선택'}
      </Button>

      <input
        id={inputId}
        ref={inputRef}
        className="pp-dropzone__input"
        type="file"
        accept=".mp3,.wav,audio/mpeg,audio/wav"
        onChange={(e) => { const p = e.target.files?.[0]; if (p) accept(p); }}
      />
    </div>
  );
}
