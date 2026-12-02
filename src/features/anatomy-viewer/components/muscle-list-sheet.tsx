import { useEffect, useRef, type ReactNode } from 'react';
import styles from './muscle-list-sheet.module.css';

export const MUSCLE_SEARCH_INPUT_ID = 'muscle-search-input';

interface MuscleListSheetProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function MuscleListSheet({ open, onClose, children }: MuscleListSheetProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const frame = requestAnimationFrame(() => {
      document.getElementById(MUSCLE_SEARCH_INPUT_ID)?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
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
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label="肌肉列表"
      >
        <header className={styles.header}>
          <h2 className={styles.title}>肌肉列表</h2>
          <button
            ref={closeRef}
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