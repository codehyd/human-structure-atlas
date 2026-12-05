import { useEffect, useRef, type RefObject } from 'react';
import { isNativeDialogOpen } from '../native-dialog';
import styles from './model-attribution-dialog.module.css';

interface ModelAttributionDialogProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

export function ModelAttributionDialog({ open, onClose, returnFocusRef }: ModelAttributionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const attributionUrl = `${import.meta.env.BASE_URL}model-attribution.txt`;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return undefined;
    }

    if (open) {
      dialog.showModal();
      return undefined;
    }

    if (dialog.open) {
      dialog.close();
    }

    return undefined;
  }, [open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const trapEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !isNativeDialogOpen()) {
        return;
      }

      event.stopImmediatePropagation();
    };

    window.addEventListener('keydown', trapEscape, { capture: true });

    return () => {
      window.removeEventListener('keydown', trapEscape, { capture: true });
    };
  }, [open]);

  const handleClose = () => {
    onClose();
    requestAnimationFrame(() => {
      returnFocusRef?.current?.focus();
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="model-attribution-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          handleClose();
        }
      }}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id="model-attribution-title" className={styles.title}>
            模型署名
          </h2>
          <button type="button" className={styles.closeButton} onClick={handleClose}>
            关闭
          </button>
        </header>
        <div className={styles.body}>
          <p>
            肌肉与骨骼网格经{' '}
            <a href="https://github.com/JohanBellander/BodyExplorer/tree/cd2a6391">Body Explorer cd2a6391</a>{' '}
            减面、对齐、导出。
          </p>
          <p>
            BodyParts3D / DBCLS，{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。
          </p>
          <p>
            Z-Anatomy，Gauthier Kervyn，{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>。
          </p>
          <p>本图谱提供中文名称、搜索与模型高亮，不修改原始网格的几何与许可条款。</p>
          <p>
            <a href={attributionUrl}>完整模型署名与版本记录</a>
          </p>
        </div>
      </div>
    </dialog>
  );
}