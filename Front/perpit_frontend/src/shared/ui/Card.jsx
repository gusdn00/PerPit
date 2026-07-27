import React from 'react';
import './ui.css';

export default function Card({
  flush = false,
  interactive = false,
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'pp-card',
    flush ? 'pp-card--flush' : '',
    interactive ? 'pp-card--interactive' : '',
    className,
  ].filter(Boolean).join(' ');

  return <div className={classes} {...rest}>{children}</div>;
}
