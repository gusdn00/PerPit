import React from 'react';
import './ui.css';

export default function Chip({ selected = false, className = '', children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={['pp-chip', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
