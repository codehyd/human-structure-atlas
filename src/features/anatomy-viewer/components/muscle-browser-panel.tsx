import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import type { StructureId } from '../../../anatomy';
import {
  buildRegionMuscleListItems,
  displayPrimaryLabel,
  type MuscleListItem,
  regionMuscleCount,
} from '../../../anatomy/muscle-display';
import {
  type MuscleCatalogEntry,
  muscleCatalogEntries,
  PANEL_REGION_ORDER,
  type PanelRegion,
} from '../../../anatomy/terminology';
import { BodyRegionSilhouette, showsFrontBackHint } from './body-region-silhouette';
import { MuscleDetailCard } from './muscle-detail-card';
import { MUSCLE_SEARCH_INPUT_ID } from './muscle-list-sheet';
import styles from './muscle-browser-panel.module.css';

export interface MuscleBrowserPanelProps {
  query: string;
  activeRegion: PanelRegion | null;
  hoveredId: StructureId | null;
  selectedId: StructureId | null;
  focusId: StructureId | null;
  positionExpanded: boolean;
  layout?: 'sidebar' | 'sheet';
  panelId?: string;
  attributionButtonRef?: RefObject<HTMLButtonElement | null>;
  onQueryChange: (value: string) => void;
  onActiveRegionChange: (region: PanelRegion | null) => void;
  onHover: (structureId: StructureId | null) => void;
  onSelect: (structureId: StructureId | null) => void;
  onFocusChange: (structureId: StructureId | null) => void;
  onPositionExpandedChange: (expanded: boolean) => void;
  onOpenAttribution: () => void;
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

function muscleIdsInRegion(entries: readonly MuscleCatalogEntry[], region: PanelRegion): Set<string> {
  return new Set(entries.filter((entry) => entry.panelRegion === region).map((entry) => entry.structureId));
}

export function MuscleBrowserPanel({
  query,
  activeRegion,
  hoveredId,
  selectedId,
  focusId,
  positionExpanded,
  onQueryChange,
  onActiveRegionChange,
  onHover,
  onSelect,
  onFocusChange,
  onPositionExpandedChange,
  onOpenAttribution,
  layout = 'sidebar',
  panelId,
  attributionButtonRef,
}: MuscleBrowserPanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const regionRowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [regionEnterTick, setRegionEnterTick] = useState(0);
  const regionAtEnterRef = useRef<PanelRegion | null>(null);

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
      return regionItems.filter((item): item is Extract<MuscleListItem, { kind: 'muscle' }> => item.kind === 'muscle')
        .map((item) => item.entry);
    }

    return [];
  }, [activeRegion, regionItems, searchRows, searching]);

  useEffect(() => {
    const activeId = hoveredId ?? selectedId ?? focusId;

    if (!activeId || searching) {
      return;
    }

    rowRefs.current.get(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [focusId, hoveredId, searching, selectedId]);

  const handleGoHome = () => {
    onQueryChange('');
    onActiveRegionChange(null);
  };

  const handleEnterRegion = (region: PanelRegion) => {
    onQueryChange('');
    onActiveRegionChange(region);
    onFocusChange(null);
    regionAtEnterRef.current = region;
    setRegionEnterTick((tick) => tick + 1);
  };

  useEffect(() => {
    if (regionEnterTick === 0) {
      return undefined;
    }

    const regionForFocus = regionAtEnterRef.current;
    const frame = requestAnimationFrame(() => {
      if (!regionForFocus) {
        searchInputRef.current?.focus();
        return;
      }

      const firstMuscle = buildRegionMuscleListItems(muscleCatalogEntries, regionForFocus).find(
        (item): item is Extract<MuscleListItem, { kind: 'muscle' }> => item.kind === 'muscle',
      );
      const firstId = firstMuscle?.entry.structureId;

      if (firstId) {
        onFocusChange(firstId);
        rowRefs.current.get(firstId)?.focus();
        return;
      }

      searchInputRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [onFocusChange, regionEnterTick]);

  const selectedInCurrentList = useMemo(() => {
    if (!selectedId) {
      return true;
    }

    if (searching) {
      return searchRows.some((entry) => entry.structureId === selectedId);
    }

    if (activeRegion) {
      return muscleIdsInRegion(muscleCatalogEntries, activeRegion).has(selectedId);
    }

    return false;
  }, [activeRegion, searchRows, searching, selectedId]);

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
      rowRefs.current.get(targetId)?.focus();
    }
  };

  const moveFocusAmongRegions = (direction: 1 | -1, fromRegion?: PanelRegion) => {
    const anchor = fromRegion ?? null;
    const index = anchor ? NAVIGABLE_REGIONS.indexOf(anchor) : -1;
    const base = index >= 0 ? index : 0;
    const next = Math.min(NAVIGABLE_REGIONS.length - 1, Math.max(0, base + direction));
    const target = NAVIGABLE_REGIONS[next];

    if (target) {
      regionRowRefs.current.get(target)?.focus();
    }
  };

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && flatMuscleRows.length > 0) {
      const index = focusId ? flatMuscleRows.findIndex((row) => row.structureId === focusId) : -1;
      const target = index >= 0 ? flatMuscleRows[index] : flatMuscleRows[0];

      if (target) {
        onSelect(target.structureId);
        event.preventDefault();
      }
    }
  };

  const handleMuscleRowArrowKeys = (event: KeyboardEvent<HTMLButtonElement>, structureId: StructureId) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      moveFocusAmongMuscles(event.key === 'ArrowDown' ? 1 : -1, structureId);
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const handleRegionRowArrowKeys = (event: KeyboardEvent<HTMLButtonElement>, region: PanelRegion) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      moveFocusAmongRegions(event.key === 'ArrowDown' ? 1 : -1, region);
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (event.key === 'Enter') {
      handleEnterRegion(region);
      event.preventDefault();
    }
  };

  const renderMuscleRow = (entry: MuscleCatalogEntry) => {
    const hovered = entry.structureId === hoveredId;
    const selected = entry.structureId === selectedId;
    const focused = entry.structureId === focusId;
    const secondary = searching
      ? `${entry.structureId} · ${entry.panelRegion}`
      : entry.structureId;

    return (
      <button
        key={entry.structureId}
        type="button"
        role="option"
        aria-selected={selected}
        className={clsx(
          styles.row,
          hovered && styles.rowHovered,
          selected && styles.rowSelected,
          focused && styles.rowFocused,
        )}
        ref={(element) => {
          if (element) {
            rowRefs.current.set(entry.structureId, element);
          } else {
            rowRefs.current.delete(entry.structureId);
          }
        }}
        onMouseEnter={() => onHover(entry.structureId)}
        onMouseLeave={() => onHover(null)}
        onFocus={() => onFocusChange(entry.structureId)}
        onKeyDown={(event) => handleMuscleRowArrowKeys(event, entry.structureId)}
        onClick={() => onSelect(entry.structureId)}
      >
        <span className={styles.namePrimary}>{displayPrimaryLabel(entry)}</span>
        <span className={styles.nameSecondary}>{secondary}</span>
      </button>
    );
  };

  const listContent = (() => {
    if (searching) {
      if (searchRows.length === 0) {
        return <p className={styles.empty}>没有匹配的肌肉</p>;
      }

      return searchRows.map((entry) => renderMuscleRow(entry));
    }

    if (!activeRegion) {
      return (
        <RegionHome
          onEnterRegion={handleEnterRegion}
          onRegionArrowKeys={handleRegionRowArrowKeys}
          regionRowRefs={regionRowRefs}
        />
      );
    }

    return regionItems.map((item) => {
      if (item.kind === 'group-header') {
        return (
          <div key={item.key} className={styles.groupHeader} role="presentation">
            {item.title}
          </div>
        );
      }

      return renderMuscleRow(item.entry);
    });
  })();

  return (
    <aside
      id={panelId}
      className={clsx(styles.panel, layout === 'sheet' && styles.panelSheet)}
      onKeyDown={handleListKeyDown}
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
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              if (searching || activeRegion) {
                moveFocusAmongMuscles(1);
              } else {
                const first = NAVIGABLE_REGIONS[0];
                if (first) {
                  regionRowRefs.current.get(first)?.focus();
                }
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
      <button
        type="button"
        ref={attributionButtonRef}
        className={styles.attributionEntry}
        onClick={onOpenAttribution}
      >
        模型署名
      </button>
      {selectedId ? (
        <MuscleDetailCard
          selectedId={selectedId}
          positionExpanded={positionExpanded}
          inCurrentList={selectedInCurrentList}
          onTogglePosition={() => onPositionExpandedChange(!positionExpanded)}
          onGoToRegion={(region) => {
            onQueryChange('');
            onActiveRegionChange(region);
          }}
        />
      ) : null}
      {activeRegion && !searching ? (
        <div className={styles.regionBar}>
          <button type="button" className={styles.backLink} onClick={handleGoHome}>
            全部部位
          </button>
          <span className={styles.regionTitle}>
            {activeRegion}
            <span className={styles.regionCount}>{regionMuscleCount(activeRegion)} 块肌肉</span>
          </span>
        </div>
      ) : null}
      <div className={styles.list} ref={listRef} role="listbox" aria-label="肌肉浏览列表">
        {listContent}
      </div>
    </aside>
  );
}

interface RegionHomeProps {
  onEnterRegion: (region: PanelRegion) => void;
  onRegionArrowKeys: (event: KeyboardEvent<HTMLButtonElement>, region: PanelRegion) => void;
  regionRowRefs: RefObject<Map<string, HTMLButtonElement>>;
}

function RegionHome({ onEnterRegion, onRegionArrowKeys, regionRowRefs }: RegionHomeProps) {
  return NAVIGABLE_REGIONS.map((region) => {
    const ungrouped = region === '未分组';

    return (
      <button
        key={region}
        type="button"
        className={clsx(styles.regionRow, ungrouped && styles.regionRowUngrouped)}
        ref={(element) => {
          if (element) {
            regionRowRefs.current?.set(region, element);
          } else {
            regionRowRefs.current?.delete(region);
          }
        }}
        onClick={() => onEnterRegion(region)}
        onKeyDown={(event) => onRegionArrowKeys(event, region)}
      >
        {ungrouped ? (
          <span className={styles.regionTextBlock}>
            <span className={styles.regionName}>{region}</span>
            <span className={styles.regionSub}>盆底相关，未单独成区</span>
            <span className={styles.regionCountInline}>{regionMuscleCount(region)}</span>
          </span>
        ) : (
          <>
            <BodyRegionSilhouette region={region} />
            <span className={styles.regionTextBlock}>
              <span className={styles.regionName}>{region}</span>
              {showsFrontBackHint(region) ? (
                <span className={styles.regionSub}>正、背</span>
              ) : null}
            </span>
            <span className={styles.regionCountInline}>{regionMuscleCount(region)}</span>
          </>
        )}
      </button>
    );
  });
}