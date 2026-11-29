import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { StructureId } from './anatomy';
import { formatMusclePrimaryLabel, muscleCatalogById, muscleCatalogEntries } from './anatomy/terminology';
import { NamePanel } from './features/anatomy-viewer/components/name-panel';
import { StructureLabel } from './features/anatomy-viewer/components/structure-label';
import { TopBar } from './features/anatomy-viewer/components/top-bar';
import { mountAnatomyScene, type AnatomyViewerHandle } from './features/anatomy-viewer/scene';
import './styles.css';

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewerHandle | null>(null);
  const [hoveredId, setHoveredId] = useState<StructureId | null>(null);
  const [selectedId, setSelectedId] = useState<StructureId | null>(null);
  const [focusId, setFocusId] = useState<StructureId | null>(null);
  const [query, setQuery] = useState('');
  const [label, setLabel] = useState({ text: '', left: 0, top: 0, flip: false, visible: false });

  const updateLabel = useCallback(() => {
    const viewer = viewerRef.current;
    const activeId = hoveredId ?? selectedId;

    if (!viewer || !activeId) {
      setLabel((current) => (current.visible ? { ...current, visible: false } : current));
      return;
    }

    const entry = muscleCatalogById.get(activeId);
    const point = viewer.getStructureScreenPoint(activeId);

    if (!entry || !point) {
      setLabel((current) => (current.visible ? { ...current, visible: false } : current));
      return;
    }

    setLabel({
      text: formatMusclePrimaryLabel(entry),
      left: point.x + (point.flip ? -12 : 12),
      top: point.y,
      flip: point.flip,
      visible: true,
    });
  }, [hoveredId, selectedId]);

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

  useEffect(() => {
    let frame = 0;

    const tick = () => {
      updateLabel();
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [updateLabel]);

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
    <div className="atlas-app">
      <TopBar onReset={() => viewerRef.current?.resetCamera()} />
      <div className="atlas-main">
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
        <main className="atlas-viewport">
          <div ref={hostRef} className="atlas-viewport-host" />
          <StructureLabel
            text={label.text}
            left={label.left}
            top={label.top}
            flip={label.flip}
            visible={label.visible}
          />
        </main>
      </div>
      <footer className="atlas-credit">
        肌肉与骨骼网格来自 BodyParts3D / DBCLS（CC BY 4.0，见 LSDB 2026-11-26 通知）与 Z-Anatomy（Gauthier
        Kervyn，CC BY-SA 4.0），经 Body Explorer cd2a6391 减面、对齐导出。
      </footer>
    </div>
  );
}

const root = document.getElementById('root');

if (root) {
  createRoot(root).render(<App />);
}