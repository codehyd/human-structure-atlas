import { useEffect, useState } from 'react';

/** 窄屏或横屏矮视口：侧栏改为可关闭底部面板，模型占主区域 */
export function isCompactLayoutViewport(width: number, height: number): boolean {
  if (width < 560) {
    return true;
  }

  if (height < 520 && width < 960) {
    return true;
  }

  return false;
}

export function useCompactLayout(): boolean {
  const [compact, setCompact] = useState(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return isCompactLayoutViewport(window.innerWidth, window.innerHeight);
  });

  useEffect(() => {
    const update = () => {
      setCompact(isCompactLayoutViewport(window.innerWidth, window.innerHeight));
    };

    update();
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('resize', update);
    };
  }, []);

  return compact;
}
