import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { StructureId } from './anatomy';
import { muscleCatalogById } from './anatomy/terminology';
import type { PanelRegion } from './anatomy/terminology';
import {
  browseEntryForPanelRegion,
  type BrowseEntryId,
  DEFAULT_BROWSE_ENTRY,
  DEFAULT_PANEL_REGION,
  firstRegionForBrowseEntry,
} from './features/anatomy-viewer/browse-taxonomy';
import { MuscleBrowserPanel } from './features/anatomy-viewer/components/muscle-browser-panel';
import { MuscleListSheet } from './features/anatomy-viewer/components/muscle-list-sheet';
import { TopBar } from './features/anatomy-viewer/components/top-bar';
import { useCompactLayout } from './features/anatomy-viewer/components/use-compact-layout';
import { ViewportControlsIsland } from './features/anatomy-viewer/components/viewport-controls-island';
import { ViewportStructureLabel } from './features/anatomy-viewer/components/viewport-structure-label';
import { mountAnatomyScene, type AnatomyViewerHandle } from './features/anatomy-viewer/scene';
import { viewerHighlightApi } from './features/anatomy-viewer/viewer-highlight-api';
import './styles.css';

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewerHandle | null>(null);
  const activeRegionRef = useRef<PanelRegion | null>(DEFAULT_PANEL_REGION);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const initialRegionAppliedRef = useRef(false);
  const [canvasHoveredId, setCanvasHoveredId] = useState<StructureId | null>(null);
  const [selectedId, setSelectedId] = useState<StructureId | null>(null);
  const [focusId, setFocusId] = useState<StructureId | null>(null);
  const [query, setQuery] = useState('');
  const [browseEntry, setBrowseEntry] = useState<BrowseEntryId>(DEFAULT_BROWSE_ENTRY);
  const [activeRegion, setActiveRegion] = useState<PanelRegion | null>(DEFAULT_PANEL_REGION);
  const [rememberedRegion, setRememberedRegion] = useState<PanelRegion | null>(DEFAULT_PANEL_REGION);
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
          setBrowseEntry(browseEntryForPanelRegion(entry.panelRegion));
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
        setBrowseEntry(browseEntryForPanelRegion(rememberedRegion));
      }
    },
    [rememberedRegion],
  );

  const enterRegion = useCallback(
    (region: PanelRegion) => {
      const api = highlight();
      api.clearPreview();
      api.setCommittedStructure(null);
      viewerRef.current?.setSelectedStructure(null);
      setSelectedId(null);
      api.setCommittedRegion(region);
      setRememberedRegion(region);
    },
    [highlight],
  );

  const applyBrowseEntry = useCallback(
    (entry: BrowseEntryId) => {
      const region = firstRegionForBrowseEntry(entry);
      setBrowseEntry(entry);
      setQuery('');
      setActiveRegion(region);
      setFocusId(null);
      enterRegion(region);
    },
    [enterRegion],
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
            setBrowseEntry(browseEntryForPanelRegion(entry.panelRegion));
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

    if (!initialRegionAppliedRef.current) {
      initialRegionAppliedRef.current = true;
      const api = viewerHighlightApi(handle);
      api.setCommittedRegion(DEFAULT_PANEL_REGION);
    }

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

  const repeatActiveRegion = useCallback(() => {
    const api = highlight();

    if (query.trim()) {
      setQuery('');

      if (rememberedRegion) {
        setActiveRegion(rememberedRegion);
        setBrowseEntry(browseEntryForPanelRegion(rememberedRegion));
      }
    }

    if (selectedId && activeRegion) {
      api.setCommittedStructure(null);
      viewerRef.current?.setSelectedStructure(null);
      setSelectedId(null);
      setFocusId(null);
      api.setCommittedRegion(activeRegion);
    }
  }, [activeRegion, highlight, query, rememberedRegion, selectedId]);

  const navigateBack = useCallback(() => {
    const api = highlight();

    if (query.trim()) {
      setQuery('');

      if (rememberedRegion) {
        setActiveRegion(rememberedRegion);
        setBrowseEntry(browseEntryForPanelRegion(rememberedRegion));
      }

      return;
    }

    if (selectedId && activeRegion) {
      api.setCommittedStructure(null);
      viewerRef.current?.setSelectedStructure(null);
      setSelectedId(null);
      setFocusId(null);
      api.setCommittedRegion(activeRegion);
    }
  }, [activeRegion, highlight, query, rememberedRegion, selectedId]);

  const musclePanel = (
    <MuscleBrowserPanel
      query={query}
      browseEntry={browseEntry}
      activeRegion={activeRegion}
      selectedId={selectedId}
      focusId={focusId}
      layout={compact ? 'sheet' : 'sidebar'}
      panelId="muscle-list-panel"
      backButtonRef={backButtonRef}
      onQueryChange={handleQueryChange}
      onBrowseEntryChange={applyBrowseEntry}
      onActiveRegionChange={setActiveRegion}
      onSelect={selectMuscle}
      onFocusChange={setFocusId}
      onPreviewRegion={(region) => highlight().setPreviewRegion(region)}
      onPreviewMuscle={(id) => highlight().setPreviewStructure(id)}
      onClearPreview={() => highlight().clearPreview()}
      onEnterRegion={enterRegion}
      onNavigateBack={navigateBack}
      onRepeatActiveRegion={repeatActiveRegion}
    />
  );

  const shellInert = compact && muscleListOpen;

  return (
    <div className="flex h-full min-h-0 max-w-full flex-col overflow-x-hidden bg-atlas-canvas">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col" inert={shellInert ? true : undefined}>
        <TopBar
          compact={compact}
          muscleListOpen={muscleListOpen}
          muscleListToggleRef={muscleListToggleRef}
          onReset={() => viewerRef.current?.resetCamera()}
          onToggleMuscleList={toggleMuscleList}
        />
        <div
          className={
            compact
              ? 'flex min-h-0 min-w-0 flex-1'
              : 'flex min-h-0 min-w-0 flex-1 gap-3 p-3 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))]'
          }
        >
          {!compact ? musclePanel : null}
          <main
            className={
              compact
                ? 'relative min-h-0 min-w-0 flex-1'
                : 'relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-[14px] border border-atlas-border'
            }
          >
            <div ref={hostRef} className="absolute inset-0 [&_canvas]:block" />
            {!compact ? (
              <>
                <ViewportControlsIsland onReset={() => viewerRef.current?.resetCamera()} />
                <ViewportStructureLabel viewerRef={viewerRef} hoveredId={canvasHoveredId} />
              </>
            ) : null}
          </main>
        </div>
      </div>
      {compact ? (
        <MuscleListSheet
          open={muscleListOpen}
          onClose={closeMuscleList}
          onNavigateBack={navigateBack}
          allowEscapeClose={!query.trim() && !selectedId}
        >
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