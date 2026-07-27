import React from 'react';
import './ui.css';

export default function Spinner({ large = false, label = '불러오는 중' }) {
  return (
    <span
      className={['pp-spinner', large ? 'pp-spinner--lg' : ''].filter(Boolean).join(' ')}
      role="status"
      aria-label={label}
    />
  );
}
