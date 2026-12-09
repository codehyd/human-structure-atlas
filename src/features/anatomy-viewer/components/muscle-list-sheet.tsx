import { useEffect, useRef, type ReactNode } from 'react';
import { isNativeDialogOpen } from '../native-dialog';
import styles from './muscle-list-sheet.module.css';

export const MUSCLE_SEARCH_INPUT_ID = 'muscle-search-input';

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

function focusableElements(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.offsetParent !== null || element === document.activeElement,
  );
}

interface MuscleListSheetProps {
  open: boolean;
  onClose: () => void;
  onNavigateBack?: () => void;
  allowEscapeClose?: boolean;
  children: ReactNode;
}

export function MuscleListSheet({
  open,
  onClose,
  onNavigateBack,
  allowEscapeClose = true,
  children,
}: MuscleListSheetProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  const onNavigateBackRef = useRef(onNavigateBack);
  const allowEscapeCloseRef = useRef(allowEscapeClose);

  onCloseRef.current = onClose;
  onNavigateBackRef.current = onNavigateBack;
  allowEscapeCloseRef.current = allowEscapeClose;

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const frame = requestAnimationFrame(() => {
      document.getElementById(MUSCLE_SEARCH_INPUT_ID)?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isNativeDialogOpen()) {
          return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();

        if (!allowEscapeCloseRef.current) {
          if (onNavigateBackRef.current) {
            onNavigateBackRef.current();
          }

          return;
        }

        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || !sheetRef.current) {
        return;
      }

      const elements = focusableElements(sheetRef.current);

      if (elements.length === 0) {
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !sheetRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }

        return;
      }

      if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="关闭肌肉列表面板"
        onClick={onClose}
      />
      <section
        ref={sheetRef}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label="肌肉列表"
      >
        <header className={styles.header}>
          <h2 className={styles.title}>肌肉列表</h2>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
          >
            关闭
          </button>
        </header>
        <div className={styles.body}>{children}</div>
      </section>
    </>
  );
}