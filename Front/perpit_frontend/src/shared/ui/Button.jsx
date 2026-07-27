import React from 'react';
import './ui.css';

/**
 * variant: primary | accent | ghost | quiet
 * size: sm | md | lg
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) {
  const classes = [
    'pp-btn',
    `pp-btn--${variant}`,
    `pp-btn--${size}`,
    block ? 'pp-btn--block' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
