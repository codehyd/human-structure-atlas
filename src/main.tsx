import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { StructureId } from './anatomy';
import { muscleCatalogEntries } from './anatomy/terminology';
import { MuscleListSheet } from './features/anatomy-viewer/components/muscle-list-sheet';
import { NamePanel } from './features/anatomy-viewer/components/name-panel';
import { TopBar } from './features/anatomy-viewer/components/top-bar';
import { useCompactLayout } from './features/anatomy-viewer/components/use-compact-layout';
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
  const [muscleListOpen, setMuscleListOpen] = useState(false);
  const muscleListToggleRef = useRef<HTMLButtonElement>(null);
  const compact = useCompactLayout();

  const closeMuscleList = useCallback(() => {
    setMuscleListOpen(false);
    requestAnimationFrame(() => {
      muscleListToggleRef.current?.focus();
    });
  }, []);

  const toggleMuscleList = useCallback(() => {
    setMuscleListOpen((open) => !open);
  }, []);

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

  const namePanel = (
    <NamePanel
      entries={muscleCatalogEntries}
      query={query}
      hoveredId={hoveredId}
      selectedId={selectedId}
      focusId={focusId}
      layout={compact ? 'sheet' : 'sidebar'}
      panelId="muscle-list-panel"
      onQueryChange={setQuery}
      onHover={hoverFromPanel}
      onSelect={selectFromPanel}
      onFocusChange={setFocusId}
    />
  );

  const shellInert = compact && muscleListOpen;

  return (
    <div className="flex h-full min-h-0 max-w-full flex-col overflow-x-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col" inert={shellInert ? true : undefined}>
        <TopBar
          compact={compact}
          muscleListOpen={muscleListOpen}
          muscleListToggleRef={muscleListToggleRef}
          onReset={() => viewerRef.current?.resetCamera()}
          onToggleMuscleList={toggleMuscleList}
        />
        <div className="flex min-h-0 min-w-0 flex-1">
          {!compact ? namePanel : null}
          <main className="relative min-h-0 min-w-0 flex-1">
            <div ref={hostRef} className="absolute inset-0 [&_canvas]:block" />
            <ViewportStructureLabel viewerRef={viewerRef} hoveredId={hoveredId} selectedId={selectedId} />
          </main>
        </div>
        <footer
          className={[
            'shrink-0 border-t border-atlas-border py-2.5 text-xs leading-snug text-atlas-credit',
            'pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]',
            'pb-[max(0.625rem,env(safe-area-inset-bottom))]',
          ].join(' ')}
        >
          肌肉与骨骼网格来自 BodyParts3D / DBCLS（CC BY 4.0，见 LSDB 2026-11-26 通知）与 Z-Anatomy（Gauthier
          Kervyn，CC BY-SA 4.0），经 Body Explorer cd2a6391 减面、对齐导出。
          {' '}
          <a className="text-inherit" href={`${import.meta.env.BASE_URL}model-attribution.txt`}>
            模型署名详情
          </a>
        </footer>
      </div>
      {compact ? (
        <MuscleListSheet open={muscleListOpen} onClose={closeMuscleList}>
          {namePanel}
        </MuscleListSheet>
      ) : null}
    </div>
  );
}

const root = document.getElementById('root');

if (root) {
  createRoot(root).render(<App />);
}
