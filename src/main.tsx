import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { StructureId } from './anatomy';
import type { PanelRegion } from './anatomy/terminology';
import { MuscleBrowserPanel, type BodySex } from './features/anatomy-viewer/components/muscle-browser-panel';
import { MuscleListSheet } from './features/anatomy-viewer/components/muscle-list-sheet';
import { TopBar } from './features/anatomy-viewer/components/top-bar';
import { useCompactLayout } from './features/anatomy-viewer/components/use-compact-layout';
import { ViewportControlsIsland } from './features/anatomy-viewer/components/viewport-controls-island';
import { ViewportStructureLabel } from './features/anatomy-viewer/components/viewport-structure-label';
import type { AnatomyViewerHandle } from './features/anatomy-viewer/scene';
import { viewerHighlightApi } from './features/anatomy-viewer/viewer-highlight-api';
import './styles.css';

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewerHandle | null>(null);
  const [canvasHoveredId, setCanvasHoveredId] = useState<StructureId | null>(null);
  const [bodySex, setBodySex] = useState<BodySex>('男');
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<StructureId>>(() => new Set());
  const [previewRegion, setPreviewRegion] = useState<PanelRegion | null>(null);
  const [muscleListOpen, setMuscleListOpen] = useState(false);
  const [muscleMenuOpen, setMuscleMenuOpen] = useState(false);
  const muscleListToggleRef = useRef<HTMLButtonElement>(null);
  const compact = useCompactLayout();
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [detail, setDetail] = useState<'lite' | 'loading' | 'full' | 'failed'>('lite');

  const highlight = useCallback(() => viewerHighlightApi(viewerRef.current), []);

  useEffect(() => {
    highlight().setCommittedStructures([...selectedIds]);
  }, [highlight, selectedIds, phase]);

  useEffect(() => {
    highlight().setCommittedRegion(previewRegion);
  }, [highlight, previewRegion, phase]);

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

    let cancelled = false;
    const fail = (error: unknown) => {
      if (!cancelled) {
        console.error(error);
        setPhase('error');
      }
    };

    // 列表和预览先显示，Three.js 独立下载。
    void import('./features/anatomy-viewer/scene').then(({ mountAnatomyScene }) => {
      if (cancelled) return;
      viewerRef.current = mountAnatomyScene(element, {
        onProgress: setProgress,
        onReady: () => setPhase('ready'),
        onError: fail,
        onDetail: setDetail,
        onHover: setCanvasHoveredId,
        onSelect: (structureId) => {
          setPreviewRegion(null);
          if (structureId) {
            toggleMuscle(structureId);
          } else {
            setSelectedIds(new Set());
          }
        },
      });
    }).catch(fail);

    return () => {
      cancelled = true;
      viewerRef.current?.dispose();
      viewerRef.current = null;
    };
  }, [toggleMuscle, attempt]);

  const musclePanel = (
    <MuscleBrowserPanel
      bodySex={bodySex}
      onBodySexChange={setBodySex}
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
            {phase !== 'ready' ? (
              <div className="model-loading" role="status">
                <img src={import.meta.env.BASE_URL + 'standing-preview.png'} alt="人体正面预览" />
                {phase === 'error' ? (
                  <div className="model-status">
                    3D 加载失败，请检查网络或 WebGL 支持
                    <button onClick={() => {
                      setProgress(0);
                      setPhase('loading');
                      setAttempt(value => value + 1);
                    }}>重试</button>
                  </div>
                ) : (
                  <div className="model-status">
                    {progress === 100 ? '正在绘制模型' : progress ? `正在加载模型 ${progress}%` : '正在准备模型'}
                    <progress max={100} value={progress || undefined} aria-label="模型下载进度" />
                  </div>
                )}
              </div>
            ) : detail !== 'full' ? (
              <button className="model-quality" disabled={detail === 'loading'}
                onClick={() => viewerRef.current?.loadDetail()}>
                {detail === 'loading' ? '高清加载中' : detail === 'failed' ? '重试高清' : '加载高清'}
              </button>
            ) : null}
            {!compact && phase === 'ready' ? (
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
