'use client';

import { useEffect } from 'react';

export function Modal({ isOpen, onClose, title, titleId, size = 'md', children, hideHeader = false }) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const sizeClass = size === 'sm' ? 'modal-box--sm' : size === 'lg' ? 'modal-box--lg' : '';

  return (
    <div
      className={`modal-overlay ${isOpen ? 'open' : ''}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`modal-box ${sizeClass}`.trim()}>
        {!hideHeader && (
          <div className="modal-header">
            <h3 id={titleId} className="modal-title">
              {title}
            </h3>
            <button className="modal-close" type="button" onClick={onClose} aria-label="Tutup">
              <i className="ri-close-line" aria-hidden="true" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
