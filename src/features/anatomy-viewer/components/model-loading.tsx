import type { CSSProperties } from 'react';
import styles from './model-loading.module.css';

interface ModelLoadingProps {
  phase: 'loading' | 'ready' | 'error';
  progress: number;
  onRetry: () => void;
  onExit: () => void;
}

export function ModelLoading({ phase, progress, onRetry, onExit }: ModelLoadingProps) {
  const failed = phase === 'error';
  const value = phase === 'ready' ? 100 : Math.min(100, Math.max(0, progress));
  const message = value === 100 ? '正在绘制模型' : value ? '正在加载模型' : '正在准备模型';

  return (
    <div
      className={styles.stage}
      data-phase={phase}
      style={{ '--scan': value + '%' } as CSSProperties}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && phase === 'ready') {
          onExit();
        }
      }}
    >
      <div className={styles.figure} aria-hidden="true">
        <div className={styles.base} />
        <div className={styles.dots} />
        <img className={styles.body} src={import.meta.env.BASE_URL + 'standing-preview.png'} alt="" />
        {!failed && (
          <>
            <div className={styles.ticks} />
            <div className={styles.beam}><i /></div>
          </>
        )}
      </div>
      {failed ? (
        <div className={styles.retry} role="alert">
          <span>3D 加载失败，请检查网络或 WebGL 支持</span>
          <button type="button" onClick={onRetry}>重试</button>
        </div>
      ) : (
        <div className={styles.caption}>
          <span role="status">{message}</span>
          {value > 0 && <strong aria-hidden="true">{value}%</strong>}
          <progress max={100} value={value || undefined} aria-label="模型下载进度" />
        </div>
      )}
    </div>
  );
}
