import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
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

function syncCommittedHighlight(
  viewerRef: RefObject<AnatomyViewerHandle | null>,
  selectedIds: ReadonlySet<StructureId>,
  regionPreviewRegion: PanelRegion | null,
): 'region' | 'single' | 'multi' {
  const api = viewerHighlightApi(viewerRef.current);
  const ids = [...selectedIds];

  if (ids.length === 0) {
    api.setCommittedStructure(null);
    viewerRef.current?.setSelectedStructure(null);

    if (regionPreviewRegion) {
      api.setCommittedRegion(regionPreviewRegion);
    } else {
      api.setCommittedRegion(null);
    }

    return 'region';
  }

  if (ids.length === 1) {
    api.setCommittedRegion(null);
    api.setCommittedStructure(ids[0]);
    viewerRef.current?.setSelectedStructure(ids[0]);
    return 'single';
  }

  api.setCommittedRegion(null);
  api.setCommittedStructures(ids);
  viewerRef.current?.setSelectedStructure(null);
  return 'multi';
}

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewerHandle | null>(null);
  const activeRegionRef = useRef<PanelRegion>(DEFAULT_PANEL_REGION);
  const initialRegionAppliedRef = useRef(false);
  const [canvasHoveredId, setCanvasHoveredId] = useState<StructureId | null>(null);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<StructureId>>(() => new Set());
  const [query, setQuery] = useState('');
  const [browseEntry, setBrowseEntry] = useState<BrowseEntryId>(DEFAULT_BROWSE_ENTRY);
  const [activeRegion, setActiveRegion] = useState<PanelRegion>(DEFAULT_PANEL_REGION);
  const [regionPreviewRegion, setRegionPreviewRegion] = useState<PanelRegion | null>(DEFAULT_PANEL_REGION);
  const [muscleListOpen, setMuscleListOpen] = useState(false);
  const [muscleMenuOpen, setMuscleMenuOpen] = useState(false);
  const muscleListToggleRef = useRef<HTMLButtonElement>(null);
  const compact = useCompactLayout();

  activeRegionRef.current = activeRegion;

  const highlight = useCallback(() => viewerHighlightApi(viewerRef.current), []);

  useEffect(() => {
    syncCommittedHighlight(viewerRef, selectedIds, regionPreviewRegion);
  }, [selectedIds, regionPreviewRegion]);

  const closeMuscleList = useCallback(() => {
    setMuscleListOpen(false);
    requestAnimationFrame(() => {
      muscleListToggleRef.current?.focus();
    });
  }, []);

  const toggleMuscleList = useCallback(() => {
    setMuscleListOpen((open) => !open);
  }, []);

  const applyBrowseEntry = useCallback((entry: BrowseEntryId) => {
    const region = firstRegionForBrowseEntry(entry);
    setBrowseEntry(entry);
    setQuery('');
    setActiveRegion(region);

    if (selectedIds.size === 0) {
      setRegionPreviewRegion(region);
    }
  }, [selectedIds.size]);

  const commitRegionPreview = useCallback((region: PanelRegion) => {
    setActiveRegion(region);

    if (selectedIds.size === 0) {
      setRegionPreviewRegion(region);
    }
  }, [selectedIds.size]);

  const toggleMuscle = useCallback(
    (structureId: StructureId) => {
      setSelectedIds((previous) => {
        const next = new Set(previous);

        if (next.has(structureId)) {
          next.delete(structureId);
        } else {
          next.add(structureId);
        }

        if (next.size === 0) {
          setRegionPreviewRegion(activeRegionRef.current);
        }

        return next;
      });
    },
    [],
  );

  const clearSearch = useCallback(() => {
    setQuery('');
  }, []);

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
        const region = activeRegionRef.current;

        if (structureId) {
          const entry = muscleCatalogById.get(structureId);

          if (entry) {
            setBrowseEntry(browseEntryForPanelRegion(entry.panelRegion));
            setActiveRegion(entry.panelRegion);
          }

          toggleMuscle(structureId);
          return;
        }

        setSelectedIds(new Set());

        if (region) {
          setRegionPreviewRegion(region);
        }
      },
    });

    viewerRef.current = handle;

    if (!initialRegionAppliedRef.current) {
      initialRegionAppliedRef.current = true;
      syncCommittedHighlight(viewerRef, new Set(), DEFAULT_PANEL_REGION);
    }

    return () => {
      handle.dispose();
      viewerRef.current = null;
    };
  }, [toggleMuscle]);

  const musclePanel = (
    <MuscleBrowserPanel
      query={query}
      browseEntry={browseEntry}
      activeRegion={activeRegion}
      regionPreviewRegion={regionPreviewRegion}
      selectedIds={selectedIds}
      layout={compact ? 'sheet' : 'sidebar'}
      panelId="muscle-list-panel"
      onMenuOpenChange={setMuscleMenuOpen}
      onQueryChange={setQuery}
      onClearSearch={clearSearch}
      onBrowseEntryChange={applyBrowseEntry}
      onActiveRegionChange={setActiveRegion}
      onCommitRegionPreview={commitRegionPreview}
      onToggleMuscle={toggleMuscle}
      onPreviewRegion={(region) => {
        if (selectedIds.size > 0) {
          return;
        }

        highlight().setPreviewRegion(region);
      }}
      onPreviewMuscle={(id) => highlight().setPreviewStructure(id)}
      onClearPreview={() => highlight().clearPreview()}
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
          onNavigateBack={clearSearch}
          allowEscapeClose={!query.trim() && !muscleMenuOpen}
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