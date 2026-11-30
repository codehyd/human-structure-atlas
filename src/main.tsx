import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { StructureId } from './anatomy';
import { muscleCatalogEntries } from './anatomy/terminology';
import { NamePanel } from './features/anatomy-viewer/components/name-panel';
import { TopBar } from './features/anatomy-viewer/components/top-bar';
import { ViewportStructureLabel } from './features/anatomy-viewer/components/viewport-structure-label';
import { mountAnatomyScene, type AnatomyViewerHandle } from './features/anatomy-viewer/scene';
import './styles.css';

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewerHandle | null>(null);
  const [hoveredId, setHoveredId] = useState<StructureId | null>(null);
  const [selectedId, setSelectedId] = useState<StructureId | null>(null);
  const [focusId, setFocusId] = useState<StructureId | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const element = hostRef.current;

    if (!element) {
      return undefined;
    }

    const handle = mountAnatomyScene(element, {
      onHover: (structureId) => {
        setHoveredId(structureId);
      },
      onSelect: (structureId) => {
        setSelectedId(structureId);
      },
    });

    viewerRef.current = handle;

    return () => {
      handle.dispose();
      viewerRef.current = null;
    };
  }, []);

  const hoverFromPanel = (structureId: StructureId | null) => {
    viewerRef.current?.setHoveredStructure(structureId);
    setHoveredId(structureId);
  };

  const selectFromPanel = (structureId: StructureId | null) => {
    viewerRef.current?.setSelectedStructure(structureId);
    setSelectedId(structureId);
    setFocusId(structureId);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <TopBar onReset={() => viewerRef.current?.resetCamera()} />
      <div className="flex min-h-0 flex-1">
        <NamePanel
          entries={muscleCatalogEntries}
          query={query}
          hoveredId={hoveredId}
          selectedId={selectedId}
          focusId={focusId}
          onQueryChange={setQuery}
          onHover={hoverFromPanel}
          onSelect={selectFromPanel}
          onFocusChange={setFocusId}
        />
        <main className="relative min-h-0 min-w-0 flex-1">
          <div ref={hostRef} className="absolute inset-0 [&_canvas]:block" />
          <ViewportStructureLabel viewerRef={viewerRef} hoveredId={hoveredId} selectedId={selectedId} />
        </main>
      </div>
      <footer className="shrink-0 border-t border-atlas-border px-4 py-2.5 text-xs leading-snug text-atlas-credit">
        肌肉与骨骼网格来自 BodyParts3D / DBCLS（CC BY 4.0，见 LSDB 2026-11-26 通知）与 Z-Anatomy（Gauthier
        Kervyn，CC BY-SA 4.0），经 Body Explorer cd2a6391 减面、对齐导出。
        {' '}
        <a className="text-inherit" href={`${import.meta.env.BASE_URL}model-attribution.txt`}>
          模型署名详情
        </a>
      </footer>
    </div>
  );
}

const root = document.getElementById('root');

if (root) {
  createRoot(root).render(<App />);
}
