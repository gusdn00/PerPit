import React from 'react';
import { DIFFICULTY_LABEL, difficultyKey } from '../lib/difficulty';
import './ui.css';

export default function Badge({ level, children, className = '', ...rest }) {
  const key = difficultyKey(level) ?? 'normal';
  return (
    <span className={['pp-badge', `pp-badge--${key}`, className].filter(Boolean).join(' ')} {...rest}>
      {children ?? DIFFICULTY_LABEL[key]}
    </span>
  );
}
