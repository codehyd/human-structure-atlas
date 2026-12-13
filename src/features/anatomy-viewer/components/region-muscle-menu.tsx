import clsx from 'clsx';
import { useEffect, useLayoutEffect, useRef, type MutableRefObject } from 'react';
import type { StructureId } from '../../../anatomy';
import { displayPrimaryLabel, type MuscleListItem } from '../../../anatomy/muscle-display';
import type { MuscleCatalogEntry } from '../../../anatomy/terminology';
import type { PanelRegion } from '../../../anatomy/terminology';
import { muscleCatalogById } from '../../../anatomy/terminology';
import styles from './region-muscle-menu.module.css';

export interface RegionMuscleMenuProps {
  id: string;
  region: PanelRegion;
  items: MuscleListItem[];
  selectedIds: ReadonlySet<StructureId>;
  layout: 'sidebar' | 'sheet';
  anchor: HTMLButtonElement | null;
  onToggleMuscle: (structureId: StructureId) => void;
  onPreviewMuscle: (structureId: StructureId | null) => void;
  onClose: () => void;
  menuItemRefs?: MutableRefObject<Map<string, HTMLButtonElement>>;
}

export function RegionMuscleMenu({
  id,
  region,
  items,
  selectedIds,
  layout,
  anchor,
  onToggleMuscle,
  onPreviewMuscle,
  onClose,
  menuItemRefs,
}: RegionMuscleMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const selectedList = [...selectedIds];
  const muscleCount = items.filter((item) => item.kind === 'muscle').length;

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel || !anchor) {
      return undefined;
    }

    if (layout === 'sheet') {
      anchor.scrollIntoView({ block: 'start' });
      return undefined;
    }

    const positionMenu = () => {
      const anchorBounds = anchor.getBoundingClientRect();
      const top = Math.max(12, Math.min(anchorBounds.top, window.innerHeight - panel.offsetHeight - 12));
      const anchorCenterY = anchorBounds.top + anchorBounds.height / 2;
      const arrowTop = Math.max(14, Math.min(anchorCenterY - top - 6, panel.offsetHeight - 26));

      panel.style.top = `${top}px`;
      panel.style.left = `${anchorBounds.right + 8}px`;
      panel.style.setProperty('--menu-arrow-top', `${arrowTop}px`);
    };

    // 固定定位让菜单越过工具栏的滚动裁剪，并在视口底部向上收齐。
    positionMenu();
    const observer = new ResizeObserver(positionMenu);
    observer.observe(panel);
    window.addEventListener('resize', positionMenu);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', positionMenu);
    };
  }, [anchor, layout]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }

      if (!panelRef.current || event.defaultPrevented) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      onClose();
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [onClose]);

  return (
    <div
      id={id}
      ref={panelRef}
      className={clsx(styles.menu, layout === 'sheet' && styles.menuSheet)}
      role="dialog"
      aria-label={`${region}肌肉`}
    >
      <header className={styles.menuHeader}>
        <span className={styles.menuTitle}>{region}肌肉</span>
        <span className={styles.menuCount}>{muscleCount} 项</span>
        {selectedIds.size > 0 ? (
          <span className={styles.selectedSummary}>已选 {selectedIds.size}</span>
        ) : null}
        <button type="button" className={styles.menuClose} onClick={onClose}>
          关闭
        </button>
      </header>
      {selectedIds.size > 0 ? (
        <div className={styles.selectedChips} aria-label="已选肌肉">
          {selectedList.map((id) => {
            const entry = muscleCatalogById.get(id);
            if (!entry) {
              return null;
            }

            const label = displayPrimaryLabel(entry);

            return (
              <button
                key={id}
                type="button"
                className={styles.selectedChip}
                title={label}
                onClick={() => onToggleMuscle(id)}
              >
                {label}
              </button>
            );
          })}
        </div>
      ) : null}
      <div
        className={styles.menuScroll}
        role="group"
        aria-label={`${region}肌肉列表`}
      >
        {items.map((item) => {
          if (item.kind === 'group-header') {
            return (
              <div key={item.key} className={styles.groupHeader} role="presentation">
                {item.title}
              </div>
            );
          }

          return (
            <MuscleMenuRow
              key={item.entry.structureId}
              entry={item.entry}
              checked={selectedIds.has(item.entry.structureId)}
              menuItemRefs={menuItemRefs}
              onToggle={() => onToggleMuscle(item.entry.structureId)}
              onPreview={() => onPreviewMuscle(item.entry.structureId)}
              onClearPreview={() => onPreviewMuscle(null)}
            />
          );
        })}
      </div>
    </div>
  );
}

function MuscleMenuRow({
  entry,
  checked,
  onToggle,
  onPreview,
  onClearPreview,
  menuItemRefs,
}: {
  entry: MuscleCatalogEntry;
  checked: boolean;
  onToggle: () => void;
  onPreview: () => void;
  onClearPreview: () => void;
  menuItemRefs?: MutableRefObject<Map<string, HTMLButtonElement>>;
}) {
  const label = displayPrimaryLabel(entry);

  return (
    <button
      type="button"
      aria-pressed={checked}
      className={clsx(styles.menuRow, checked && styles.menuRowChecked)}
      ref={(element) => {
        if (!menuItemRefs) {
          return;
        }

        if (element) {
          menuItemRefs.current.set(entry.structureId, element);
        } else {
          menuItemRefs.current.delete(entry.structureId);
        }
      }}
      onClick={onToggle}
      onMouseEnter={onPreview}
      onMouseLeave={onClearPreview}
      onFocus={onPreview}
      onBlur={onClearPreview}
    >
      <span className={clsx(styles.checkbox, checked && styles.checkboxChecked)} aria-hidden />
      <span className={styles.menuLabel}>{label}</span>
    </button>
  );
}
