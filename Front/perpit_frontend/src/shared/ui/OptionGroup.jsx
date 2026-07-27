import React from 'react';
import Chip from './Chip';
import './ui.css';

/** options: [{ value, label }] — single select rendered as chips. */
export default function OptionGroup({ label, options, value, onChange, disabled = false }) {
  return (
    <div className="pp-optgroup" role="group" aria-label={label}>
      <span className="pp-optgroup__label">{label}</span>
      <div className="pp-optgroup__list">
        {options.map((opt) => (
          <Chip
            key={opt.value}
            selected={value === opt.value}
            onClick={() => onChange(opt.value)}
            disabled={disabled}
          >
            {opt.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}
