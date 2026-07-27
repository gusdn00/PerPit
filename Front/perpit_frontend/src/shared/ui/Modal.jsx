import React, { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { PiX } from 'react-icons/pi';
import './ui.css';

/* Replaces the two hand-rolled overlays the old pages each had.
 * Adds what those were missing: ESC to close, focus moved into the dialog,
 * focus returned on close, and body scroll lock. */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  wide = false,
  closable = true,
  children,
  actions,
}) {
  const boxRef = useRef(null);
  const returnFocusRef = useRef(null);

  const close = useCallback(() => { if (closable) onClose?.(); }, [closable, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    returnFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);

    const timer = setTimeout(() => {
      const focusable = boxRef.current?.querySelector(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      (focusable ?? boxRef.current)?.focus();
    }, 0);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      clearTimeout(timer);
      returnFocusRef.current?.focus?.();
    };
  }, [open, close]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="pp-modal__backdrop" onClick={close} role="presentation">
      <div
        ref={boxRef}
        className={['pp-modal', wide ? 'pp-modal--wide' : ''].filter(Boolean).join(' ')}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
      >
        {(title || closable) && (
          <div className="pp-modal__head">
            <div>
              {title && <h2 className="pp-modal__title">{title}</h2>}
              {subtitle && <p className="pp-modal__sub">{subtitle}</p>}
            </div>
            {closable && (
              <button type="button" className="pp-modal__close" onClick={close} aria-label="닫기">
                <PiX />
              </button>
            )}
          </div>
        )}

        {children}

        {actions && <div className="pp-modal__actions">{actions}</div>}
      </div>
    </div>,
    document.body
  );
}
