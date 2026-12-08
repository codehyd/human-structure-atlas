import clsx from 'clsx';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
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
  type PanelRegion,
} from '../../../anatomy/terminology';
import {
  BROWSE_ENTRY_REGIONS,
  type BrowseEntryId,
  crossLinksForBrowseEntry,
  PRIMARY_BROWSE_ENTRIES,
  SECONDARY_BROWSE_ENTRIES,
  searchResultRegionLine,
} from '../browse-taxonomy';
import { regionThumbnailSrc } from '../region-thumbnails';
import { MUSCLE_SEARCH_INPUT_ID } from './muscle-list-sheet';
import styles from './muscle-browser-panel.module.css';

export interface MuscleBrowserPanelProps {
  query: string;
  browseEntry: BrowseEntryId;
  activeRegion: PanelRegion | null;
  selectedId: StructureId | null;
  focusId: StructureId | null;
  layout?: 'sidebar' | 'sheet';
  panelId?: string;
  backButtonRef?: RefObject<HTMLButtonElement | null>;
  onQueryChange: (value: string) => void;
  onBrowseEntryChange: (entry: BrowseEntryId) => void;
  onActiveRegionChange: (region: PanelRegion | null) => void;
  onSelect: (structureId: StructureId | null) => void;
  onFocusChange: (structureId: StructureId | null) => void;
  onPreviewRegion: (region: PanelRegion | null) => void;
  onPreviewMuscle: (structureId: StructureId | null) => void;
  onClearPreview: () => void;
  onEnterRegion: (region: PanelRegion) => void;
  onNavigateBack: () => void;
  onRepeatActiveRegion: () => void;
}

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
  browseEntry,
  activeRegion,
  selectedId,
  focusId,
  onQueryChange,
  onBrowseEntryChange,
  onActiveRegionChange,
  onSelect,
  onFocusChange,
  onPreviewRegion,
  onPreviewMuscle,
  onClearPreview,
  onEnterRegion,
  onNavigateBack,
  onRepeatActiveRegion,
  layout = 'sidebar',
  panelId,
  backButtonRef,
}: MuscleBrowserPanelProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const regionItemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const muscleCardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const categoryRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const searching = isSearching(query);
  const searchRows = useMemo(() => searchResults(query), [query]);
  const browseRegions = BROWSE_ENTRY_REGIONS[browseEntry];
  const crossLinks = crossLinksForBrowseEntry(browseEntry);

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

  const handleSelectRegion = (region: PanelRegion) => {
    if (region === activeRegion) {
      if (searching || selectedId) {
        onRepeatActiveRegion();
      }

      return;
    }

    onQueryChange('');
    onActiveRegionChange(region);
    onSelect(null);
    onFocusChange(null);
    onClearPreview();
    onEnterRegion(region);
  };

  const handleSelectBrowseEntry = (entry: BrowseEntryId) => {
    if (entry === browseEntry && !searching) {
      return;
    }

    onBrowseEntryChange(entry);
  };

  useEffect(() => {
    if (!selectedId || searching) {
      return;
    }

    muscleCardRefs.current.get(selectedId)?.scrollIntoView({ block: 'nearest' });
  }, [searching, selectedId]);

  const moveFocusAmongCategories = (direction: 1 | -1, fromEntry?: BrowseEntryId) => {
    const order = [...PRIMARY_BROWSE_ENTRIES, ...SECONDARY_BROWSE_ENTRIES];
    const index = fromEntry ? order.indexOf(fromEntry) : -1;
    const base = index >= 0 ? index : 0;
    const next = Math.min(order.length - 1, Math.max(0, base + direction));
    const target = order[next];

    if (target) {
      categoryRefs.current.get(target)?.focus();
    }
  };

  const moveFocusAmongRegions = (direction: 1 | -1, fromRegion?: PanelRegion) => {
    const index = fromRegion ? browseRegions.indexOf(fromRegion) : -1;
    const base = index >= 0 ? index : 0;
    const next = Math.min(browseRegions.length - 1, Math.max(0, base + direction));
    const target = browseRegions[next];

    if (target) {
      regionItemRefs.current.get(target)?.focus();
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
        onKeyDown={(event) => {
          if (event.key === 'Escape' && (searching || selectedId)) {
            onNavigateBack();
            event.preventDefault();
            return;
          }

          if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
            moveFocusAmongMuscles(1, entry.structureId);
            event.preventDefault();
          }

          if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
            moveFocusAmongMuscles(-1, entry.structureId);
            event.preventDefault();
          }
        }}
      >
        {corner ? <span className={styles.cornerSide}>{corner}</span> : null}
        <span className={styles.muscleLabel}>{label}</span>
        {showRegionLine ? (
          <span className={styles.muscleRegionSub}>{searchResultRegionLine(entry)}</span>
        ) : null}
      </button>
    );
  };

  const renderCategoryButton = (entry: BrowseEntryId) => {
    const active = entry === browseEntry && !searching;

    return (
      <button
        key={entry}
        type="button"
        className={clsx(styles.categoryTab, active && styles.categoryTabActive)}
        aria-pressed={active}
        ref={(element) => {
          if (element) {
            categoryRefs.current.set(entry, element);
          } else {
            categoryRefs.current.delete(entry);
          }
        }}
        onClick={() => handleSelectBrowseEntry(entry)}
        onFocus={() => onClearPreview()}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            moveFocusAmongCategories(1, entry);
            event.preventDefault();
          }

          if (event.key === 'ArrowLeft') {
            moveFocusAmongCategories(-1, entry);
            event.preventDefault();
          }

          if (event.key === 'Enter') {
            handleSelectBrowseEntry(entry);
            event.preventDefault();
          }
        }}
      >
        {entry}
      </button>
    );
  };

  const renderRegionItem = (region: PanelRegion) => {
    const selected = region === activeRegion && !searching;
    const thumb = regionThumbnailSrc(region);
    const ungrouped = region === '未分组';

    return (
      <button
        key={region}
        type="button"
        className={clsx(styles.regionItem, selected && styles.regionItemSelected)}
        aria-pressed={selected}
        ref={(element) => {
          if (element) {
            regionItemRefs.current.set(region, element);
          } else {
            regionItemRefs.current.delete(region);
          }
        }}
        onClick={() => handleSelectRegion(region)}
        onMouseEnter={() => onPreviewRegion(region)}
        onMouseLeave={() => onClearPreview()}
        onFocus={() => onPreviewRegion(region)}
        onBlur={() => onClearPreview()}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            const firstMuscle = flatMuscleRows[0];

            if (firstMuscle) {
              muscleCardRefs.current.get(firstMuscle.structureId)?.focus();
            }

            event.preventDefault();
          }

          if (event.key === 'ArrowDown') {
            moveFocusAmongRegions(1, region);
            event.preventDefault();
          }

          if (event.key === 'ArrowUp') {
            moveFocusAmongRegions(-1, region);
            event.preventDefault();
          }

          if (event.key === 'Enter') {
            handleSelectRegion(region);
            event.preventDefault();
          }
        }}
      >
        {ungrouped ? (
          <span className={styles.regionItemText}>
            <span className={styles.regionItemName}>{region}</span>
            <span className={styles.regionItemSub}>盆底相关，未单独成区</span>
          </span>
        ) : (
          <>
            {thumb ? (
              <img
                className={styles.regionItemThumb}
                src={thumb}
                alt=""
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <span className={styles.regionItemThumbPlaceholder} aria-hidden />
            )}
            <span className={styles.regionItemText}>
              <span className={styles.regionItemName}>{region}</span>
              <span className={styles.regionItemCount}>{regionMuscleCount(region)}</span>
            </span>
          </>
        )}
      </button>
    );
  };

  const showBackBar = searching || Boolean(selectedId);
  const backLabel = searching
    ? '清除搜索'
    : activeRegion
      ? `返回${activeRegion}`
      : '返回';

  const browseBody = (() => {
    if (searching) {
      if (searchRows.length === 0) {
        return <p className={styles.empty}>没有匹配的肌肉</p>;
      }

      return (
        <div className={styles.muscleColumn}>
          <div className={styles.muscleGrid} role="listbox" aria-label="搜索结果">
            {searchRows.map((entry) => renderMuscleCard(entry, true))}
          </div>
        </div>
      );
    }

    return (
      <div className={styles.browseColumns}>
        <div className={styles.regionColumn}>
          <div className={styles.regionList}>
            {browseRegions.map((region) => renderRegionItem(region))}
          </div>
          {crossLinks.length > 0 ? (
            <div className={styles.crossLinkGroup}>
              {crossLinks.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  className={styles.crossLink}
                  onClick={() => handleSelectBrowseEntry(entry)}
                >
                  {entry}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div className={styles.muscleColumn}>
          {activeRegion ? (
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
          ) : null}
        </div>
      </div>
    );
  })();

  return (
    <aside
      id={panelId}
      className={clsx(
        styles.panel,
        layout === 'sheet' && styles.panelSheet,
        layout === 'sidebar' && styles.panelIslandStack,
      )}
    >
      <div className={clsx(styles.island, styles.searchIsland)}>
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
              if (event.key === 'Escape') {
                onNavigateBack();
                event.preventDefault();
                return;
              }

              if (event.key === 'ArrowDown') {
                if (searching) {
                  moveFocusAmongMuscles(1);
                } else {
                  browseRegions[0] && regionItemRefs.current.get(browseRegions[0])?.focus();
                }

                event.preventDefault();
              }
            }}
          />
        </div>
        <div className={styles.categoryRows}>
          <div className={styles.categoryRow} role="group" aria-label="身体大类">
            {PRIMARY_BROWSE_ENTRIES.map((entry) => renderCategoryButton(entry))}
          </div>
          <div className={styles.categoryRow} role="group" aria-label="肩髋与未分组">
            {SECONDARY_BROWSE_ENTRIES.map((entry) => renderCategoryButton(entry))}
          </div>
        </div>
      </div>
      <div className={clsx(styles.island, styles.browseIsland)}>
        {showBackBar ? (
          <div className={styles.backBar}>
            <button
              type="button"
              ref={backButtonRef}
              className={styles.backButton}
              onClick={onNavigateBack}
              onFocus={() => onClearPreview()}
            >
              {backLabel}
            </button>
          </div>
        ) : null}
        <div className={styles.scroll}>{browseBody}</div>
      </div>
    </aside>
  );
}