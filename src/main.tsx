import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { StructureId } from './anatomy';
import { muscleCatalogById } from './anatomy/terminology';
import type { PanelRegion } from './anatomy/terminology';
import { ModelAttributionDialog } from './features/anatomy-viewer/components/model-attribution-dialog';
import { MuscleBrowserPanel } from './features/anatomy-viewer/components/muscle-browser-panel';
import { MuscleListSheet } from './features/anatomy-viewer/components/muscle-list-sheet';
import { TopBar } from './features/anatomy-viewer/components/top-bar';
import { useCompactLayout } from './features/anatomy-viewer/components/use-compact-layout';
import { ViewportAttributionButton } from './features/anatomy-viewer/components/viewport-attribution-button';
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
  const [activeRegion, setActiveRegion] = useState<PanelRegion | null>(null);
  const [rememberedRegion, setRememberedRegion] = useState<PanelRegion | null>(null);
  const [positionExpanded, setPositionExpanded] = useState(false);
  const [attributionOpen, setAttributionOpen] = useState(false);
  const [muscleListOpen, setMuscleListOpen] = useState(false);
  const muscleListToggleRef = useRef<HTMLButtonElement>(null);
  const sidebarAttributionRef = useRef<HTMLButtonElement>(null);
  const viewportAttributionRef = useRef<HTMLButtonElement>(null);
  const compact = useCompactLayout();

  const rememberRegionForSelection = useCallback((structureId: StructureId | null) => {
    if (!structureId) {
      return;
    }

    const entry = muscleCatalogById.get(structureId);

    if (entry) {
      setRememberedRegion(entry.panelRegion);
    }
  }, []);

  const closeMuscleList = useCallback(() => {
    setMuscleListOpen(false);
    requestAnimationFrame(() => {
      muscleListToggleRef.current?.focus();
    });
  }, []);

  const toggleMuscleList = useCallback(() => {
    setMuscleListOpen((open) => {
      const next = !open;

      if (next && selectedId) {
        const entry = muscleCatalogById.get(selectedId);

        if (entry) {
          setActiveRegion(entry.panelRegion);
          setQuery('');
        }
      }

      return next;
    });
  }, [selectedId]);

  const handleQueryChange = useCallback(
    (value: string) => {
      setQuery(value);

      if (!value.trim() && rememberedRegion) {
        setActiveRegion(rememberedRegion);
      }
    },
    [rememberedRegion],
  );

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
        rememberRegionForSelection(structureId);
      },
    });

    viewerRef.current = handle;

    return () => {
      handle.dispose();
      viewerRef.current = null;
    };
  }, [rememberRegionForSelection]);

  const hoverFromPanel = (structureId: StructureId | null) => {
    viewerRef.current?.setHoveredStructure(structureId);
    setHoveredId(structureId);
  };

  const selectFromPanel = (structureId: StructureId | null) => {
    viewerRef.current?.setSelectedStructure(structureId);
    setSelectedId(structureId);
    setFocusId(structureId);
    rememberRegionForSelection(structureId);
  };

  const attributionReturnRef = compact && !muscleListOpen ? viewportAttributionRef : sidebarAttributionRef;

  const musclePanel = (
    <MuscleBrowserPanel
      query={query}
      activeRegion={activeRegion}
      hoveredId={hoveredId}
      selectedId={selectedId}
      focusId={focusId}
      positionExpanded={positionExpanded}
      layout={compact ? 'sheet' : 'sidebar'}
      panelId="muscle-list-panel"
      attributionButtonRef={sidebarAttributionRef}
      onQueryChange={handleQueryChange}
      onActiveRegionChange={setActiveRegion}
      onHover={hoverFromPanel}
      onSelect={selectFromPanel}
      onFocusChange={setFocusId}
      onPositionExpandedChange={setPositionExpanded}
      onOpenAttribution={() => setAttributionOpen(true)}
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
          {!compact ? musclePanel : null}
          <main className="relative min-h-0 min-w-0 flex-1">
            <div ref={hostRef} className="absolute inset-0 [&_canvas]:block" />
            <ViewportStructureLabel viewerRef={viewerRef} hoveredId={hoveredId} selectedId={selectedId} />
            {compact && !muscleListOpen ? (
              <ViewportAttributionButton
                buttonRef={viewportAttributionRef}
                onOpen={() => setAttributionOpen(true)}
              />
            ) : null}
          </main>
        </div>
      </div>
      {compact ? (
        <MuscleListSheet open={muscleListOpen} onClose={closeMuscleList}>
          {musclePanel}
        </MuscleListSheet>
      ) : null}
      <ModelAttributionDialog
        open={attributionOpen}
        returnFocusRef={attributionReturnRef}
        onClose={() => setAttributionOpen(false)}
      />
    </div>
  );
}

const root = document.getElementById('root');

if (root) {
  createRoot(root).render(<App />);
}