import React from 'react';
import './ui.css';

export default function EmptyState({ icon, title, body, action }) {
  return (
    <div className="pp-emptystate">
      {icon && <div className="pp-emptystate__icon" aria-hidden="true">{icon}</div>}
      {title && <p className="pp-emptystate__title">{title}</p>}
      {body && <p className="pp-emptystate__body">{body}</p>}
      {action}
    </div>
  );
}
