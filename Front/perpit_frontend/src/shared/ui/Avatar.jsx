import React from 'react';
import './ui.css';

function initials(name) {
  if (!name) return '?';
  const trimmed = name.trim();
  // Hangul names read better as the last two characters of the given name.
  if (/[가-힣]/.test(trimmed)) return trimmed.slice(-2);
  return trimmed
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export default function Avatar({ name, className = '', ...rest }) {
  return (
    <span
      className={['pp-avatar', className].filter(Boolean).join(' ')}
      title={name || undefined}
      {...rest}
    >
      {initials(name)}
    </span>
  );
}
