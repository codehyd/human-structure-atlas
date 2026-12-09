import clsx from 'clsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { StructureId } from '../../../anatomy';
import {
  buildRegionMuscleListItems,
  displayPrimaryLabel,
  regionMuscleCount,
} from '../../../anatomy/muscle-display';
import {
  type MuscleCatalogEntry,
  muscleCatalogEntries,
  type PanelRegion,
} from '../../../anatomy/terminology';
import {
  BROWSE_ENTRY_ORDER,
  BROWSE_ENTRY_REGIONS,
  type BrowseEntryId,
  searchResultRegionLine,
} from '../browse-taxonomy';
import { regionThumbnailSrc } from '../region-thumbnails';
import { MUSCLE_SEARCH_INPUT_ID } from './muscle-list-sheet';
import { RegionMuscleMenu } from './region-muscle-menu';
import styles from './muscle-browser-panel.module.css';

export interface MuscleBrowserPanelProps {
  query: string;
  browseEntry: BrowseEntryId;
  activeRegion: PanelRegion;
  regionPreviewRegion: PanelRegion | null;
  selectedIds: ReadonlySet<StructureId>;
  layout?: 'sidebar' | 'sheet';
  panelId?: string;
  onMenuOpenChange: (open: boolean) => void;
  onQueryChange: (value: string) => void;
  onClearSearch: () => void;
  onBrowseEntryChange: (entry: BrowseEntryId) => void;
  onActiveRegionChange: (region: PanelRegion) => void;
  onCommitRegionPreview: (region: PanelRegion) => void;
  onToggleMuscle: (structureId: StructureId) => void;
  onPreviewRegion: (region: PanelRegion | null) => void;
  onPreviewMuscle: (structureId: StructureId | null) => void;
  onClearPreview: () => void;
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
  regionPreviewRegion,
  selectedIds,
  onQueryChange,
  onClearSearch,
  onBrowseEntryChange,
  onActiveRegionChange,
  onCommitRegionPreview,
  onToggleMuscle,
  onPreviewRegion,
  onPreviewMuscle,
  onClearPreview,
  layout = 'sidebar',
  panelId,
  onMenuOpenChange,
}: MuscleBrowserPanelProps) {
  const browseRegions = BROWSE_ENTRY_REGIONS[browseEntry];
  const searching = isSearching(query);
  const searchRows = useMemo(() => searchResults(query), [query]);
  const [openMenuRegion, setOpenMenuRegion] = useState<PanelRegion | null>(null);
  const [menuPinned, setMenuPinned] = useState(false);
  const menuItemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const hoverCloseTimer = useRef<number | null>(null);

  const regionItemsFor = (region: PanelRegion) =>
    buildRegionMuscleListItems(muscleCatalogEntries, region);

  const cancelHoverClose = () => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  };

  const closeMenu = () => {
    cancelHoverClose();
    setOpenMenuRegion(null);
    setMenuPinned(false);
    onMenuOpenChange(false);
    onClearPreview();
  };

  const openMenuFor = (region: PanelRegion, pinned: boolean) => {
    cancelHoverClose();
    onActiveRegionChange(region);
    setOpenMenuRegion(region);
    setMenuPinned(pinned);
    onMenuOpenChange(true);
  };

  useEffect(() => {
    onMenuOpenChange(Boolean(openMenuRegion));
  }, [onMenuOpenChange, openMenuRegion]);

  useEffect(() => {
    if (!menuPinned || !openMenuRegion) {
      return undefined;
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      const panel = document.getElementById(panelId ?? 'muscle-list-panel');

      if (panel?.contains(target)) {
        return;
      }

      closeMenu();
    };

    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuPinned, openMenuRegion, panelId]);

  const handleRegionPointerEnter = (region: PanelRegion) => {
    if (menuPinned) {
      return;
    }

    cancelHoverClose();
    openMenuFor(region, false);
    onPreviewRegion(region);
  };

  const handleRegionWrapLeave = () => {
    if (menuPinned) {
      return;
    }

    cancelHoverClose();
    hoverCloseTimer.current = window.setTimeout(() => {
      closeMenu();
      onClearPreview();
    }, 120);
  };

  const handleRegionClick = (region: PanelRegion) => {
    openMenuFor(region, true);

    if (selectedIds.size === 0) {
      onCommitRegionPreview(region);
    }
  };

  const handleRegionKeyDown = (region: PanelRegion, event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      handleRegionClick(region);
      event.preventDefault();

      requestAnimationFrame(() => {
        const first = regionItemsFor(region).find((item) => item.kind === 'muscle');
        if (first && first.kind === 'muscle') {
          menuItemRefs.current.get(first.entry.structureId)?.focus();
        }
      });
    }
  };

  const renderSearchRow = (entry: MuscleCatalogEntry) => {
    const label = displayPrimaryLabel(entry);
    const checked = selectedIds.has(entry.structureId);

    return (
      <button
        key={entry.structureId}
        type="button"
        className={clsx(styles.searchRow, checked && styles.searchRowChecked)}
        onClick={() => onToggleMuscle(entry.structureId)}
        onMouseEnter={() => onPreviewMuscle(entry.structureId)}
        onMouseLeave={() => onClearPreview()}
      >
        <span className={clsx(styles.checkbox, checked && styles.checkboxChecked)} aria-hidden />
        <span>
          <span className={styles.searchLabel}>{label}</span>
          <span className={styles.searchSub}>{searchResultRegionLine(entry)}</span>
        </span>
      </button>
    );
  };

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
        <div className={styles.searchWrap}>
          <input
            id={layout === 'sheet' ? MUSCLE_SEARCH_INPUT_ID : undefined}
            type="search"
            value={query}
            placeholder="搜索肌肉名称或结构 ID"
            aria-label="搜索肌肉"
            onChange={(event) => onQueryChange(event.target.value)}
            onFocus={() => onClearPreview()}
          />
          {query ? (
            <button type="button" className={styles.searchClear} aria-label="清除搜索" onClick={onClearSearch}>
              清除
            </button>
          ) : null}
        </div>
        <div className={styles.categoryScroll} role="group" aria-label="身体大类">
          <div className={styles.categoryRow}>
            {BROWSE_ENTRY_ORDER.map((entry) => {
              const active = entry === browseEntry && !searching;

              return (
                <button
                  key={entry}
                  type="button"
                  className={clsx(styles.categoryTab, active && styles.categoryTabActive)}
                  aria-pressed={active}
                  onClick={() => {
                    if (entry !== browseEntry) {
                      onBrowseEntryChange(entry);
                    }
                  }}
                >
                  {entry}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className={clsx(styles.island, styles.browseIsland)}>
        <div className={styles.scroll}>
          {searching ? (
            searchRows.length === 0 ? (
              <p className={styles.empty}>没有匹配的肌肉</p>
            ) : (
              <div className={styles.searchList}>{searchRows.map((entry) => renderSearchRow(entry))}</div>
            )
          ) : (
            <div className={styles.regionList}>
              {browseRegions.map((region) => {
                const thumb = regionThumbnailSrc(region);
                const active =
                  region === activeRegion ||
                  region === regionPreviewRegion ||
                  openMenuRegion === region;

                return (
                  <div
                    key={region}
                    className={styles.regionRowWrap}
                    onMouseEnter={() => cancelHoverClose()}
                    onMouseLeave={handleRegionWrapLeave}
                  >
                    <button
                      type="button"
                      className={clsx(styles.compactRegion, active && styles.compactRegionActive)}
                      onPointerEnter={() => handleRegionPointerEnter(region)}
                      onClick={() => handleRegionClick(region)}
                      onKeyDown={(event) => handleRegionKeyDown(region, event)}
                      onFocus={() => onPreviewRegion(region)}
                      onBlur={() => onClearPreview()}
                    >
                      {region === '未分组' ? (
                        <span className={styles.compactMeta}>
                          <span className={styles.compactName}>{region}</span>
                          <span className={styles.compactSub}>盆底相关，未单独成区</span>
                        </span>
                      ) : (
                        <>
                          {thumb ? (
                            <img className={styles.compactThumb} src={thumb} alt="" />
                          ) : (
                            <span className={styles.compactThumbPlaceholder} aria-hidden />
                          )}
                          <span className={styles.compactMeta}>
                            <span className={styles.compactName}>{region}</span>
                            <span className={styles.compactCount}>{regionMuscleCount(region)}</span>
                          </span>
                        </>
                      )}
                    </button>
                    {openMenuRegion === region ? (
                      <RegionMuscleMenu
                        region={region}
                        items={regionItemsFor(region)}
                        selectedIds={selectedIds}
                        layout={layout}
                        menuItemRefs={menuItemRefs}
                        onToggleMuscle={onToggleMuscle}
                        onPreviewMuscle={onPreviewMuscle}
                        onClose={closeMenu}
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}