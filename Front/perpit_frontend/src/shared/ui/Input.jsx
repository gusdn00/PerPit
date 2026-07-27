import React, { useId } from 'react';
import './ui.css';

export default function Input({ label, error, className = '', id, ...rest }) {
  const auto = useId();
  const inputId = id ?? auto;

  return (
    <label className="pp-field" htmlFor={inputId}>
      {label && <span className="pp-field__label">{label}</span>}
      <input
        id={inputId}
        className={['pp-input', className].filter(Boolean).join(' ')}
        aria-invalid={error ? 'true' : undefined}
        {...rest}
      />
      {error && <span className="pp-field__error" role="alert">{error}</span>}
    </label>
  );
}
