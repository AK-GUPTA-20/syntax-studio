import React, { useEffect, useId, useRef } from 'react';
import { X, AlertTriangle, Info } from 'lucide-react';
import { Button } from './Button';

const MODAL_SIZE_CLASSES = {
  sm: 'w-full max-w-md',
  md: 'w-full max-w-lg',
  lg: 'w-full max-w-2xl',
  xl: 'w-full max-w-4xl',
  full: 'w-full max-w-6xl',
};

const SHEET_SIZE_CLASSES = {
  sm: 'w-screen max-w-sm',
  md: 'w-screen max-w-md',
  lg: 'w-screen max-w-xl',
  xl: 'w-screen max-w-2xl',
};

function useNativeDialogSync({
  dialogRef,
  open,
  onClose,
  closeOnBackdrop,
  closeOnEscape,
}) {
  const pressedOutsideRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const openRef = useRef(open);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          try {
            dialog.showModal();
          } catch {
            dialog.setAttribute('open', '');
          }
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open || dialog.hasAttribute('open')) {
      if (typeof dialog.close === 'function') {
        try {
          dialog.close();
        } catch {
          dialog.removeAttribute('open');
        }
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [dialogRef, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (e) => {
      // Ignore bubbling 'cancel' events from nested controls such as <input type="file">
      if (e.target !== dialog) return;
      if (!closeOnEscape) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      onCloseRef.current?.();
    };

    const handleClose = (e) => {
      if (e.target !== dialog) return;
      dialog.returnValue = '';
      if (openRef.current) {
        onCloseRef.current?.();
      }
    };

    const isOutside = (e) => {
      if (e.clientX === 0 && e.clientY === 0) return false;
      const rect = dialog.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return false;
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const handlePointerDown = (e) => {
      pressedOutsideRef.current = closeOnBackdrop && isOutside(e);
    };

    const handlePointerUp = (e) => {
      if (closeOnBackdrop && pressedOutsideRef.current && isOutside(e)) {
        pressedOutsideRef.current = false;
        onCloseRef.current?.();
      } else {
        pressedOutsideRef.current = false;
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dialogRef, closeOnBackdrop, closeOnEscape]);
}

/**
 * Accessible Modal built on the native top-layer <dialog> element.
 */
export function Modal({
  open = false,
  onClose,
  title,
  description,
  ariaLabel,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  footer,
  className = '',
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useNativeDialogSync({
    dialogRef,
    open,
    onClose,
    closeOnBackdrop,
    closeOnEscape,
  });

  const closedByAttr = closeOnEscape ? 'closerequest' : 'none';

  return (
    <dialog
      ref={dialogRef}
      closedby={closedByAttr}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel || 'Dialog' : undefined}
      aria-describedby={description ? descId : undefined}
      className={`ss-dialog ${MODAL_SIZE_CLASSES[size] || MODAL_SIZE_CLASSES.md}`}
    >
      {open && (
        <div
          className={`ss-dialog-panel bg-surface border border-border rounded-2xl shadow-elevated overflow-hidden flex flex-col max-h-[calc(100dvh-2rem)] ${className}`}
        >
          {(title || showCloseButton) && (
            <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6 border-b border-border bg-surface">
              <div className="min-w-0">
                {title && (
                  <h2
                    id={titleId}
                    className="font-display text-lg font-bold text-ink tracking-tight"
                  >
                    {title}
                  </h2>
                )}
                {description && (
                  <p id={descId} className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
                    {description}
                  </p>
                )}
              </div>
              {showCloseButton && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="min-h-[36px] min-w-[36px] -mr-1.5 -mt-1 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-canvas-subtle transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          <div className="p-5 sm:p-6 overflow-y-auto flex-1">{children}</div>

          {footer && (
            <div className="px-5 py-3.5 sm:px-6 border-t border-border bg-canvas-subtle/70 flex flex-wrap items-center justify-end gap-2.5">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

/**
 * Accessible ConfirmDialog with safe-action autofocus for destructive confirmations.
 */
export function ConfirmDialog({
  open = false,
  onClose,
  onConfirm,
  title = 'Confirm action',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger', // 'danger' | 'primary'
  loading = false,
  children,
}) {
  const isDanger = variant === 'danger';

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      size="sm"
      closeOnBackdrop={!loading}
      closeOnEscape={!loading}
      showCloseButton={!loading}
      title={title}
      footer={
        <>
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={loading}
            autoFocus={isDanger}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={isDanger ? 'danger' : 'primary'}
            size="sm"
            onClick={onConfirm}
            loading={loading}
            autoFocus={!isDanger}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
            isDanger
              ? 'bg-red-50 border-red-200 text-red-700 dark:bg-[#EF6E6E]/15 dark:border-[#EF6E6E]/35 dark:text-[#EF6E6E]'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-[#5FC8C8]/15 dark:border-[#5FC8C8]/35 dark:text-[#5FC8C8]'
          }`}
          aria-hidden="true"
        >
          {isDanger ? <AlertTriangle className="w-5 h-5" /> : <Info className="w-5 h-5" />}
        </div>
        <div className="space-y-1.5 text-sm text-ink-muted leading-relaxed">
          {description && <p>{description}</p>}
          {children}
        </div>
      </div>
    </Modal>
  );
}

/**
 * Accessible SlideOverSheet drawer built on native top-layer <dialog>.
 */
export function SlideOverSheet({
  open = false,
  onClose,
  title,
  description,
  ariaLabel,
  side = 'right', // 'right' | 'left'
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  footer,
  className = '',
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useNativeDialogSync({
    dialogRef,
    open,
    onClose,
    closeOnBackdrop,
    closeOnEscape,
  });

  const closedByAttr = closeOnEscape ? 'closerequest' : 'none';

  const sideMargin = side === 'left' ? 'mr-auto ml-0' : 'ml-auto mr-0';

  return (
    <dialog
      ref={dialogRef}
      data-variant="sheet"
      closedby={closedByAttr}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel || 'Details panel' : undefined}
      aria-describedby={description ? descId : undefined}
      className={`ss-dialog ${sideMargin} ${SHEET_SIZE_CLASSES[size] || SHEET_SIZE_CLASSES.md}`}
    >
      {open && (
        <div
          className={`ss-dialog-panel h-[100dvh] w-full bg-surface border-border ${
            side === 'left' ? 'border-r' : 'border-l'
          } shadow-elevated flex flex-col ${className}`}
        >
          <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6 border-b border-border bg-surface">
            <div className="min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="font-display text-lg font-bold text-ink tracking-tight"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p id={descId} className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="min-h-[36px] min-w-[36px] -mr-1.5 -mt-1 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-canvas-subtle transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:focus-visible:outline-[#E8A33D]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto flex-1">{children}</div>

          {footer && (
            <div className="px-5 py-3.5 sm:px-6 border-t border-border bg-canvas-subtle/70 flex flex-wrap items-center justify-end gap-2.5">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

export const Dialog = Modal;
export default Modal;
