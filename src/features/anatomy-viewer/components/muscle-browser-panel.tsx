import clsx from 'clsx';
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { StructureId } from '../../../anatomy';
import {
  buildRegionMuscleListItems,
  regionMuscleCount,
} from '../../../anatomy/muscle-display';
import {
  PANEL_REGION_ORDER,
  muscleCatalogById,
  muscleCatalogEntries,
  type PanelRegion,
} from '../../../anatomy/terminology';
import { regionThumbnailSrc } from '../region-thumbnails';
import { RegionMuscleMenu } from './region-muscle-menu';
import styles from './muscle-browser-panel.module.css';

const BODY_SEX_OPTIONS = ['男', '女'] as const;
export type BodySex = (typeof BODY_SEX_OPTIONS)[number];

export interface MuscleBrowserPanelProps {
  bodySex: BodySex;
  onBodySexChange: (sex: BodySex) => void;
  selectedIds: ReadonlySet<StructureId>;
  layout?: 'sidebar' | 'sheet';
  panelId?: string;
  onMenuOpenChange: (open: boolean) => void;
  onCommitRegionPreview: (region: PanelRegion) => void;
  onToggleMuscle: (structureId: StructureId) => void;
  onPreviewRegion: (region: PanelRegion | null) => void;
  onPreviewMuscle: (structureId: StructureId | null) => void;
  onClearPreview: () => void;
}

export function MuscleBrowserPanel({
  bodySex,
  onBodySexChange,
  selectedIds,
  onCommitRegionPreview,
  onToggleMuscle,
  onPreviewRegion,
  onPreviewMuscle,
  onClearPreview,
  layout = 'sidebar',
  panelId,
  onMenuOpenChange,
}: MuscleBrowserPanelProps) {
  const selectedRegions = new Set(
    [...selectedIds].map((id) => muscleCatalogById.get(id)?.panelRegion),
  );
  const [openMenuRegion, setOpenMenuRegion] = useState<PanelRegion | null>(null);
  const [menuPinned, setMenuPinned] = useState(false);
  const menuAnchorRef = useRef<HTMLButtonElement | null>(null);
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

  const closeMenu = (restoreFocus = false) => {
    cancelHoverClose();
    setOpenMenuRegion(null);
    setMenuPinned(false);

    if (restoreFocus) {
      menuAnchorRef.current?.focus();
    }

    onClearPreview();
  };

  const openMenuFor = (region: PanelRegion, anchor: HTMLButtonElement, pinned: boolean) => {
    cancelHoverClose();
    menuAnchorRef.current = anchor;
    setOpenMenuRegion(region);
    setMenuPinned(pinned);
  };

  useEffect(() => {
    onMenuOpenChange(Boolean(openMenuRegion));
  }, [onMenuOpenChange, openMenuRegion]);

  useEffect(() => () => {
    onMenuOpenChange(false);
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
    }
  }, [onMenuOpenChange]);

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

  const handleRegionPointerEnter = (region: PanelRegion, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (layout !== 'sidebar' || event.pointerType !== 'mouse' || menuPinned) {
      return;
    }

    openMenuFor(region, event.currentTarget, false);
    onPreviewRegion(region);
  };

  const handleRegionWrapLeave = () => {
    if (menuPinned) {
      return;
    }

    cancelHoverClose();
    hoverCloseTimer.current = window.setTimeout(() => closeMenu(), 180);
  };

  const handleRegionClick = (region: PanelRegion, anchor: HTMLButtonElement) => {
    if (menuPinned && openMenuRegion === region) {
      closeMenu();
      return;
    }

    openMenuFor(region, anchor, true);
    onCommitRegionPreview(region);
  };

  const focusFirstMuscleInMenu = (region: PanelRegion) => {
    requestAnimationFrame(() => {
      const first = regionItemsFor(region)[0];

      if (first) {
        menuItemRefs.current.get(first.structureId)?.focus();
      }
    });
  };

  const openRegionMenuFromKeyboard = (region: PanelRegion, anchor: HTMLButtonElement) => {
    if (!menuPinned || openMenuRegion !== region) {
      handleRegionClick(region, anchor);
    }

    focusFirstMuscleInMenu(region);
  };

  const handleRegionKeyDown = (region: PanelRegion, event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openRegionMenuFromKeyboard(region, event.currentTarget);
      return;
    }

    if (event.key !== 'ArrowRight') {
      return;
    }

    event.preventDefault();
    openRegionMenuFromKeyboard(region, event.currentTarget);
  };

  return (
    <aside
      id={panelId}
      aria-label="身体部位"
      className={clsx(
        styles.panel,
        layout === 'sheet' && styles.panelSheet,
        layout === 'sidebar' && styles.panelIslandStack,
      )}
    >
      <div className={clsx(styles.island, styles.browseIsland)}>
        <div className={styles.sexSwitch} role="group" aria-label="性别">
          {BODY_SEX_OPTIONS.map((sex) => (
            <button
              key={sex}
              type="button"
              aria-pressed={bodySex === sex}
              onClick={() => {
                if (openMenuRegion) {
                  closeMenu();
                }
                onBodySexChange(sex);
              }}
            >
              {sex}
            </button>
          ))}
        </div>
        {layout === 'sidebar' ? (
          <h2 className={styles.browseTitle}>身体部位</h2>
        ) : null}
        <div
          className={styles.scroll}
          onScroll={() => {
            if (layout === 'sidebar' && openMenuRegion) {
              closeMenu();
            }
          }}
        >
          <div className={styles.regionList}>
            {PANEL_REGION_ORDER.map((region) => {
              const thumb = regionThumbnailSrc(region);
              const menuOpen = openMenuRegion === region;
              const active = selectedRegions.has(region);
              const menuId = `${panelId ?? 'muscle-list-panel'}-region-menu-${region}`;

              return (
                <div
                  key={region}
                  className={styles.regionRowWrap}
                  onMouseEnter={layout === 'sidebar' ? cancelHoverClose : undefined}
                  onMouseLeave={layout === 'sidebar' ? handleRegionWrapLeave : undefined}
                >
                  <button
                    type="button"
                    className={clsx(styles.compactRegion, active && styles.compactRegionActive)}
                    aria-expanded={menuOpen}
                    aria-controls={menuOpen ? menuId : undefined}
                    onPointerEnter={(event) => handleRegionPointerEnter(region, event)}
                    onClick={(event) => handleRegionClick(region, event.currentTarget)}
                    onKeyDown={(event) => handleRegionKeyDown(region, event)}
                    onFocus={() => onPreviewRegion(region)}
                    onBlur={() => onClearPreview()}
                  >
                    {thumb ? (
                      <img className={styles.compactThumb} src={thumb} alt="" />
                    ) : (
                      <span className={styles.compactThumbPlaceholder} aria-hidden />
                    )}
                    <span className={styles.compactName}>{region}</span>
                    <span className={styles.compactCount}>{regionMuscleCount(region)}</span>
                    <span className={styles.chevron} aria-hidden />
                  </button>
                  {menuOpen ? (
                    <RegionMuscleMenu
                      id={menuId}
                      region={region}
                      items={regionItemsFor(region)}
                      selectedIds={selectedIds}
                      layout={layout}
                      anchor={menuAnchorRef.current}
                      menuItemRefs={menuItemRefs}
                      onToggleMuscle={onToggleMuscle}
                      onPreviewMuscle={onPreviewMuscle}
                      onClose={() => closeMenu(true)}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
