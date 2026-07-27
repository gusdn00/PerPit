import React, { useCallback, useMemo, useState } from 'react';
import { PiCheckCircle, PiInfo, PiWarningCircle } from 'react-icons/pi';
import { ToastContext } from './toastContext';
import './ui.css';

const ICON = {
  success: <PiCheckCircle />,
  error: <PiWarningCircle />,
  info: <PiInfo />,
};

let seq = 0;

/* Replaces alert() across the app — alert blocks the main thread and cannot
 * be styled, which made every error look like a browser fault rather than
 * part of the product. */
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message, tone = 'info', ms = 3200) => {
    const id = ++seq;
    setToasts((list) => [...list, { id, message, tone }]);
    setTimeout(() => dismiss(id), ms);
    return id;
  }, [dismiss]);

  const api = useMemo(() => ({
    toast: push,
    success: (m, ms) => push(m, 'success', ms),
    error: (m, ms) => push(m, 'error', ms ?? 4200),
    info: (m, ms) => push(m, 'info', ms),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pp-toaster" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div key={t.id} className={`pp-toast pp-toast--${t.tone}`} role="status">
            <span aria-hidden="true" style={{ display: 'flex', fontSize: 18 }}>{ICON[t.tone]}</span>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
