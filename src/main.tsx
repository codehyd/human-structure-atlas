import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { StructureId } from './anatomy';
import { muscleCatalogById } from './anatomy/terminology';
import type { PanelRegion } from './anatomy/terminology';
import { MuscleBrowserPanel } from './features/anatomy-viewer/components/muscle-browser-panel';
import { MuscleListSheet } from './features/anatomy-viewer/components/muscle-list-sheet';
import { TopBar } from './features/anatomy-viewer/components/top-bar';
import { useCompactLayout } from './features/anatomy-viewer/components/use-compact-layout';
import { ViewportStructureLabel } from './features/anatomy-viewer/components/viewport-structure-label';
import { mountAnatomyScene, type AnatomyViewerHandle } from './features/anatomy-viewer/scene';
import { viewerHighlightApi } from './features/anatomy-viewer/viewer-highlight-api';
import './styles.css';

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewerHandle | null>(null);
  const activeRegionRef = useRef<PanelRegion | null>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const [canvasHoveredId, setCanvasHoveredId] = useState<StructureId | null>(null);
  const [selectedId, setSelectedId] = useState<StructureId | null>(null);
  const [focusId, setFocusId] = useState<StructureId | null>(null);
  const [query, setQuery] = useState('');
  const [activeRegion, setActiveRegion] = useState<PanelRegion | null>(null);
  const [rememberedRegion, setRememberedRegion] = useState<PanelRegion | null>(null);
  const [muscleListOpen, setMuscleListOpen] = useState(false);
  const muscleListToggleRef = useRef<HTMLButtonElement>(null);
  const compact = useCompactLayout();

  activeRegionRef.current = activeRegion;

  const highlight = useCallback(() => viewerHighlightApi(viewerRef.current), []);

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
        setCanvasHoveredId(structureId);
      },
      onSelect: (structureId) => {
        setSelectedId(structureId);
        rememberRegionForSelection(structureId);

        const api = viewerHighlightApi(viewerRef.current);
        const region = activeRegionRef.current;

        if (structureId) {
          const entry = muscleCatalogById.get(structureId);

          if (entry) {
            setActiveRegion(entry.panelRegion);
            api.setCommittedRegion(entry.panelRegion);
            api.setCommittedStructure(structureId);
          }

          return;
        }

        if (region) {
          api.setCommittedStructure(null);
          api.setCommittedRegion(region);
          return;
        }

        api.setCommittedRegion(null);
        api.setCommittedStructure(null);
      },
    });

    viewerRef.current = handle;

    return () => {
      handle.dispose();
      viewerRef.current = null;
    };
  }, [rememberRegionForSelection]);

  const selectMuscle = useCallback(
    (structureId: StructureId | null) => {
      if (!structureId || structureId === selectedId) {
        return;
      }

      highlight().setCommittedStructure(structureId);
      viewerRef.current?.setSelectedStructure(structureId);
      setSelectedId(structureId);
      setFocusId(structureId);
      rememberRegionForSelection(structureId);
    },
    [highlight, rememberRegionForSelection, selectedId],
  );

  const enterRegion = useCallback(
    (region: PanelRegion) => {
      const api = highlight();
      api.clearPreview();
      api.setCommittedStructure(null);
      viewerRef.current?.setSelectedStructure(null);
      setSelectedId(null);
      api.setCommittedRegion(region);
    },
    [highlight],
  );

  const navigateBack = useCallback(() => {
    const api = highlight();

    if (selectedId && activeRegion) {
      api.setCommittedStructure(null);
      viewerRef.current?.setSelectedStructure(null);
      setSelectedId(null);
      api.setCommittedRegion(activeRegion);
      return;
    }

    if (activeRegion) {
      api.setCommittedRegion(null);
      api.clearPreview();
      setActiveRegion(null);
      setQuery('');
    }
  }, [activeRegion, highlight, selectedId]);

  const handleNavigateBack = useCallback(() => {
    navigateBack();
  }, [navigateBack]);

  const musclePanel = (
    <MuscleBrowserPanel
      query={query}
      activeRegion={activeRegion}
      selectedId={selectedId}
      focusId={focusId}
      layout={compact ? 'sheet' : 'sidebar'}
      panelId="muscle-list-panel"
      backButtonRef={backButtonRef}
      onQueryChange={handleQueryChange}
      onActiveRegionChange={setActiveRegion}
      onSelect={selectMuscle}
      onFocusChange={setFocusId}
      onPreviewRegion={(region) => highlight().setPreviewRegion(region)}
      onPreviewMuscle={(id) => highlight().setPreviewStructure(id)}
      onClearPreview={() => highlight().clearPreview()}
      onEnterRegion={enterRegion}
      onNavigateBack={handleNavigateBack}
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
            {!compact ? (
              <ViewportStructureLabel viewerRef={viewerRef} hoveredId={canvasHoveredId} />
            ) : null}
          </main>
        </div>
      </div>
      {compact ? (
        <MuscleListSheet open={muscleListOpen} onClose={closeMuscleList}>
          {musclePanel}
        </MuscleListSheet>
      ) : null}
    </div>
  );
}

const root = document.getElementById('root');

if (root) {
  createRoot(root).render(<App />);
}