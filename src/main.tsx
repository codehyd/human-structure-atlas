import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { StructureId } from './anatomy';
import type { PanelRegion } from './anatomy/terminology';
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
  const [canvasHoveredId, setCanvasHoveredId] = useState<StructureId | null>(null);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<StructureId>>(() => new Set());
  const [previewRegion, setPreviewRegion] = useState<PanelRegion | null>(null);
  const [muscleListOpen, setMuscleListOpen] = useState(false);
  const [muscleMenuOpen, setMuscleMenuOpen] = useState(false);
  const muscleListToggleRef = useRef<HTMLButtonElement>(null);
  const compact = useCompactLayout();

  const highlight = useCallback(() => viewerHighlightApi(viewerRef.current), []);

  useEffect(() => {
    highlight().setCommittedStructures([...selectedIds]);
  }, [highlight, selectedIds]);

  useEffect(() => {
    highlight().setCommittedRegion(previewRegion);
  }, [highlight, previewRegion]);

  const handleMenuChange = useCallback((open: boolean) => {
    setMuscleMenuOpen(open);
    if (!open) {
      setPreviewRegion(null);
      highlight().clearPreview();
    }
  }, [highlight]);

  const closeMuscleList = useCallback(() => {
    setMuscleListOpen(false);
    requestAnimationFrame(() => {
      muscleListToggleRef.current?.focus();
    });
  }, []);

  const toggleMuscleList = useCallback(() => {
    setMuscleListOpen((open) => !open);
  }, []);

  const commitRegionPreview = (region: PanelRegion) => {
    if (selectedIds.size === 0) {
      setPreviewRegion(region);
    }
  };

  const toggleMuscle = useCallback(
    (structureId: StructureId) => {
      // 勾选和取消都结束部位预览，空集合表示没有任何选中项。
      setPreviewRegion(null);
      highlight().clearPreview();
      setSelectedIds((previous) => {
        const next = new Set(previous);

        if (next.has(structureId)) {
          next.delete(structureId);
        } else {
          next.add(structureId);
        }

        return next;
      });
    },
    [highlight],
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
        setPreviewRegion(null);
        if (structureId) {
          toggleMuscle(structureId);
          return;
        }

        setSelectedIds(new Set());
      },
    });

    viewerRef.current = handle;

    return () => {
      handle.dispose();
      viewerRef.current = null;
    };
  }, [toggleMuscle]);

  const musclePanel = (
    <MuscleBrowserPanel
      selectedIds={selectedIds}
      layout={compact ? 'sheet' : 'sidebar'}
      panelId="muscle-list-panel"
      onMenuOpenChange={handleMenuChange}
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
                : 'relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-xl border border-atlas-border'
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
          allowEscapeClose={!muscleMenuOpen}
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
