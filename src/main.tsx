import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { mountAnatomyScene, type AnatomyLoadInfo, type AnatomyViewerHandle } from './features/anatomy-viewer/scene';
import './styles.css';

export function App() {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<AnatomyViewerHandle | null>(null);
  const [message, setMessage] = useState('正在加载肌肉和骨骼');

  useEffect(() => {
    const element = host.current;

    if (!element) {
      return undefined;
    }

    const handle = mountAnatomyScene(element, {
      onReady: (info) => {
        console.info(
          JSON.stringify({
            triangles: info.triangleCount,
            boundsTreeMs: Math.round(info.boundsTreeMs),
            heightFill: Number(info.heightFill.toFixed(3)),
            fovDeg: info.fovDeg,
          }),
        );
        setMessage(formatReady(info));
      },
      onError: (error) => {
        setMessage(error.message);
      },
    });
    viewer.current = handle;

    return () => {
      handle.dispose();
      viewer.current = null;
    };
  }, []);

  return (
    <div className="viewer">
      <div ref={host} className="viewer-host" />
      <button type="button" className="reset" onClick={() => viewer.current?.resetCamera()}>
        重置视角
      </button>
      <p className="status">{message}</p>
      <p className="credit">
        肌肉与骨骼网格来自 BodyParts3D / DBCLS 与 Z-Anatomy（Gauthier Kervyn），经 Body Explorer cd2a6391 减面导出。
      </p>
    </div>
  );
}

function formatReady(info: AnatomyLoadInfo): string {
  const gaps = info.armpit.map((gap) => formatGap(gap)).join('；');
  return `可拾取 ${info.selectableCount}，骨骼 ${info.boneCount}，正面 ${info.frontAxis}。${gaps}`;
}

function formatGap(gap: AnatomyLoadInfo['armpit'][number]): string {
  const label = gap.side === 'left' ? '左腋窝' : '右腋窝';

  if (!gap.measured) {
    return `${label}未能测量`;
  }

  const median = Math.round(gap.medianGapMeters * 1000);
  const narrow = Math.round(gap.minGapMeters * 1000);
  const note = gap.sufficient ? '' : '，间隙不足';
  return `${label}中位 ${median} mm，最窄 ${narrow} mm${note}`;
}

const root = document.getElementById('root');

if (root) {
  createRoot(root).render(<App />);
}
