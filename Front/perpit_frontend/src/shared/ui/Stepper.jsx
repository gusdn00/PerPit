import React from 'react';
import './ui.css';

export default function Stepper({ steps, current }) {
  return (
    <nav className="pp-stepper" aria-label="진행 단계">
      {steps.map((label, i) => {
        const state = i < current ? 'is-done' : i === current ? 'is-active' : '';
        return (
          <React.Fragment key={label}>
            {i > 0 && <span className="pp-stepper__line" aria-hidden="true" />}
            <span
              className={['pp-stepper__item', state].filter(Boolean).join(' ')}
              aria-current={i === current ? 'step' : undefined}
            >
              <span className="pp-stepper__num" aria-hidden="true">{i + 1}</span>
              {label}
            </span>
          </React.Fragment>
        );
      })}
    </nav>
  );
}
