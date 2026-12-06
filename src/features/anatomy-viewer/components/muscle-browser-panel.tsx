import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { StructureId } from '../../../anatomy';
import {
  buildRegionMuscleListItems,
  displayPrimaryLabel,
  muscleGridCornerLabel,
  type MuscleListItem,
  regionMuscleCount,
} from '../../../anatomy/muscle-display';
import {
  type MuscleCatalogEntry,
  muscleCatalogEntries,
  PANEL_REGION_ORDER,
  type PanelRegion,
} from '../../../anatomy/terminology';
import { regionThumbnailSrc } from '../region-thumbnails';
import { MUSCLE_SEARCH_INPUT_ID } from './muscle-list-sheet';
import styles from './muscle-browser-panel.module.css';

export interface MuscleBrowserPanelProps {
  query: string;
  activeRegion: PanelRegion | null;
  selectedId: StructureId | null;
  focusId: StructureId | null;
  layout?: 'sidebar' | 'sheet';
  panelId?: string;
  backButtonRef?: RefObject<HTMLButtonElement | null>;
  onQueryChange: (value: string) => void;
  onActiveRegionChange: (region: PanelRegion | null) => void;
  onSelect: (structureId: StructureId | null) => void;
  onFocusChange: (structureId: StructureId | null) => void;
  onPreviewRegion: (region: PanelRegion | null) => void;
  onPreviewMuscle: (structureId: StructureId | null) => void;
  onClearPreview: () => void;
  onEnterRegion: (region: PanelRegion) => void;
  onNavigateBack: () => void;
}

const NAVIGABLE_REGIONS = PANEL_REGION_ORDER.filter((region) => regionMuscleCount(region) > 0);

function isSearching(query: string): boolean {
  return query.trim().length > 0;
}

function searchResults(query: string): MuscleCatalogEntry[] {
  const needle = query.trim().toLowerCase();

  if (!needle) {
    return [];
  }

  return muscleCatalogEntries
    .filter((entry) => {
      const haystack = `${entry.nameZh} ${entry.alias} ${entry.structureId}`.toLowerCase();
      return haystack.includes(needle);
    })
    .sort((left, right) => left.sortKey.localeCompare(right.sortKey, 'zh-CN'));
}

export function MuscleBrowserPanel({
  query,
  activeRegion,
  selectedId,
  focusId,
  onQueryChange,
  onActiveRegionChange,
  onSelect,
  onFocusChange,
  onPreviewRegion,
  onPreviewMuscle,
  onClearPreview,
  onEnterRegion,
  onNavigateBack,
  layout = 'sidebar',
  panelId,
  backButtonRef,
}: MuscleBrowserPanelProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const regionCardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const muscleCardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [regionEnterTick, setRegionEnterTick] = useState(0);

  const searching = isSearching(query);
  const searchRows = useMemo(() => searchResults(query), [query]);
  const regionItems = useMemo(
    () => (activeRegion ? buildRegionMuscleListItems(muscleCatalogEntries, activeRegion) : []),
    [activeRegion],
  );

  const flatMuscleRows = useMemo(() => {
    if (searching) {
      return searchRows;
    }

    if (activeRegion) {
      return regionItems
        .filter((item): item is Extract<MuscleListItem, { kind: 'muscle' }> => item.kind === 'muscle')
        .map((item) => item.entry);
    }

    return [];
  }, [activeRegion, regionItems, searchRows, searching]);

  const handleEnterRegion = (region: PanelRegion) => {
    onQueryChange('');
    onActiveRegionChange(region);
    onSelect(null);
    onFocusChange(null);
    onClearPreview();
    onEnterRegion(region);
    setRegionEnterTick((tick) => tick + 1);
  };

  useEffect(() => {
    if (regionEnterTick === 0) {
      return undefined;
    }

    const frame = requestAnimationFrame(() => {
      backButtonRef?.current?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [backButtonRef, regionEnterTick]);

  useEffect(() => {
    if (!selectedId || searching) {
      return;
    }

    muscleCardRefs.current.get(selectedId)?.scrollIntoView({ block: 'nearest' });
  }, [searching, selectedId]);

  const moveFocusAmongRegions = (direction: 1 | -1, fromRegion?: PanelRegion) => {
    const index = fromRegion ? NAVIGABLE_REGIONS.indexOf(fromRegion) : -1;
    const base = index >= 0 ? index : 0;
    const next = Math.min(NAVIGABLE_REGIONS.length - 1, Math.max(0, base + direction));
    const target = NAVIGABLE_REGIONS[next];

    if (target) {
      regionCardRefs.current.get(target)?.focus();
    }
  };

  const moveFocusAmongMuscles = (direction: 1 | -1, fromStructureId?: StructureId) => {
    if (flatMuscleRows.length === 0) {
      return;
    }

    const anchor = fromStructureId ?? focusId;
    const index = anchor ? flatMuscleRows.findIndex((row) => row.structureId === anchor) : -1;
    const nextIndex =
      index < 0
        ? direction === 1
          ? 0
          : flatMuscleRows.length - 1
        : Math.min(flatMuscleRows.length - 1, Math.max(0, index + direction));
    const targetId = flatMuscleRows[nextIndex]?.structureId ?? null;

    onFocusChange(targetId);

    if (targetId) {
      muscleCardRefs.current.get(targetId)?.focus();
    }
  };

  const backAriaLabel =
    selectedId && activeRegion ? `返回${activeRegion}` : '返回全部部位';

  const renderMuscleCard = (entry: MuscleCatalogEntry, showRegionLine: boolean) => {
    const label = displayPrimaryLabel(entry);
    const corner = muscleGridCornerLabel(entry.structureId, label);
    const selected = entry.structureId === selectedId;
    const focused = entry.structureId === focusId;

    return (
      <button
        key={entry.structureId}
        type="button"
        role="option"
        aria-selected={selected}
        aria-label={label}
        title={label}
        className={clsx(
          styles.muscleCard,
          selected && styles.muscleCardSelected,
          focused && styles.muscleCardFocused,
        )}
        ref={(element) => {
          if (element) {
            muscleCardRefs.current.set(entry.structureId, element);
          } else {
            muscleCardRefs.current.delete(entry.structureId);
          }
        }}
        onMouseEnter={() => onPreviewMuscle(entry.structureId)}
        onMouseLeave={() => onClearPreview()}
        onFocus={() => {
          onFocusChange(entry.structureId);
          onPreviewMuscle(entry.structureId);
        }}
        onBlur={() => onClearPreview()}
        onClick={() => onSelect(entry.structureId)}
      >
        {corner ? <span className={styles.cornerSide}>{corner}</span> : null}
        <span className={styles.muscleLabel}>{label}</span>
        {showRegionLine ? <span className={styles.muscleRegionSub}>{entry.panelRegion}</span> : null}
      </button>
    );
  };

  const listBody = (() => {
    if (searching) {
      if (searchRows.length === 0) {
        return <p className={styles.empty}>没有匹配的肌肉</p>;
      }

      return (
        <div className={styles.muscleGrid} role="listbox" aria-label="搜索结果">
          {searchRows.map((entry) => renderMuscleCard(entry, true))}
        </div>
      );
    }

    if (!activeRegion) {
      return (
        <div className={styles.regionGrid} role="listbox" aria-label="身体部位">
          {NAVIGABLE_REGIONS.map((region) => {
            const ungrouped = region === '未分组';
            const thumb = regionThumbnailSrc(region);

            return (
              <button
                key={region}
                type="button"
                className={clsx(styles.regionCard, ungrouped && styles.regionCardUngrouped)}
                ref={(element) => {
                  if (element) {
                    regionCardRefs.current.set(region, element);
                  } else {
                    regionCardRefs.current.delete(region);
                  }
                }}
                onClick={() => handleEnterRegion(region)}
                onMouseEnter={() => onPreviewRegion(region)}
                onMouseLeave={() => onClearPreview()}
                onFocus={() => {
                  onPreviewRegion(region);
                }}
                onBlur={() => onClearPreview()}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                    moveFocusAmongRegions(1, region);
                    event.preventDefault();
                  }

                  if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                    moveFocusAmongRegions(-1, region);
                    event.preventDefault();
                  }

                  if (event.key === 'Enter') {
                    handleEnterRegion(region);
                    event.preventDefault();
                  }
                }}
              >
                {ungrouped ? (
                  <>
                    <span className={styles.regionName}>{region}</span>
                    <span className={styles.regionSub}>盆底相关，未单独成区</span>
                    <span className={styles.regionCount}>{regionMuscleCount(region)}</span>
                  </>
                ) : (
                  <>
                    {thumb ? (
                      <img
                        className={styles.regionThumb}
                        src={thumb}
                        alt=""
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : null}
                    <div className={styles.regionThumbPlaceholder} aria-hidden />
                    <span className={styles.regionMeta}>
                      <span className={styles.regionName}>{region}</span>
                      <span className={styles.regionCount}>{regionMuscleCount(region)}</span>
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      );
    }

    return (
      <div className={styles.muscleGrid} role="listbox" aria-label={`${activeRegion}肌肉`}>
        {regionItems.map((item) => {
          if (item.kind === 'group-header') {
            return (
              <div key={item.key} className={styles.groupHeader} role="presentation">
                {item.title}
              </div>
            );
          }

          return renderMuscleCard(item.entry, false);
        })}
      </div>
    );
  })();

  return (
    <aside
      id={panelId}
      className={clsx(styles.panel, layout === 'sheet' && styles.panelSheet)}
    >
      <div className={styles.search}>
        <input
          ref={searchInputRef}
          id={layout === 'sheet' ? MUSCLE_SEARCH_INPUT_ID : undefined}
          type="search"
          value={query}
          placeholder="搜索肌肉名称或结构 ID"
          aria-label="搜索肌肉"
          onChange={(event) => onQueryChange(event.target.value)}
          onFocus={() => onClearPreview()}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              if (searching || activeRegion) {
                moveFocusAmongMuscles(1);
              } else {
                NAVIGABLE_REGIONS[0] && regionCardRefs.current.get(NAVIGABLE_REGIONS[0])?.focus();
              }

              event.preventDefault();
            }

            if (event.key === 'ArrowUp') {
              if (searching || activeRegion) {
                moveFocusAmongMuscles(-1);
              }

              event.preventDefault();
            }
          }}
        />
      </div>
      {activeRegion && !searching ? (
        <div className={styles.backBar}>
          <button
            type="button"
            ref={backButtonRef}
            className={styles.backButton}
            aria-label={backAriaLabel}
            onClick={onNavigateBack}
            onFocus={() => onClearPreview()}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                moveFocusAmongMuscles(1);
                event.preventDefault();
              }
            }}
          >
            ←
          </button>
          <span className={styles.backTitle}>
            {activeRegion}
            <span className={styles.backCount}>{regionMuscleCount(activeRegion)} 块肌肉</span>
          </span>
        </div>
      ) : null}
      <div className={styles.scroll}>{listBody}</div>
    </aside>
  );
}