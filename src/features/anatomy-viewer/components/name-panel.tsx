import clsx from 'clsx';
import { useMemo, useRef, useEffect, type KeyboardEvent } from 'react';
import type { StructureId } from '../../../anatomy';
import {
  formatMusclePrimaryLabel,
  groupMuscleCatalog,
  type MuscleCatalogEntry,
} from '../../../anatomy/terminology';
import { MUSCLE_SEARCH_INPUT_ID } from './muscle-list-sheet';
import styles from './name-panel.module.css';

interface NamePanelProps {
  entries: readonly MuscleCatalogEntry[];
  query: string;
  hoveredId: StructureId | null;
  selectedId: StructureId | null;
  focusId: StructureId | null;
  layout?: 'sidebar' | 'sheet';
  panelId?: string;
  onQueryChange: (value: string) => void;
  onHover: (structureId: StructureId | null) => void;
  onSelect: (structureId: StructureId | null) => void;
  onFocusChange: (structureId: StructureId | null) => void;
}

export function NamePanel({
  entries,
  query,
  hoveredId,
  selectedId,
  focusId,
  onQueryChange,
  onHover,
  onSelect,
  onFocusChange,
  layout = 'sidebar',
  panelId,
}: NamePanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    if (!needle) {
      return entries;
    }

    return entries.filter((entry) => {
      const haystack = `${entry.nameZh} ${entry.alias} ${entry.structureId}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [entries, query]);

  const groups = useMemo(() => groupMuscleCatalog(filtered), [filtered]);

  const flatRows = useMemo(() => groups.flatMap((group) => group.entries), [groups]);

  useEffect(() => {
    const activeId = hoveredId ?? selectedId ?? focusId;

    if (!activeId) {
      return;
    }

    rowRefs.current.get(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [focusId, hoveredId, selectedId]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' || flatRows.length === 0) {
      return;
    }

    const index = focusId ? flatRows.findIndex((row) => row.structureId === focusId) : -1;
    const target = index >= 0 ? flatRows[index] : flatRows[0];

    if (target) {
      onSelect(target.structureId);
      event.preventDefault();
    }
  };

  const moveFocus = (direction: 1 | -1, fromStructureId?: StructureId) => {
    if (flatRows.length === 0) {
      return;
    }

    const anchor = fromStructureId ?? focusId;
    const index = anchor ? flatRows.findIndex((row) => row.structureId === anchor) : -1;
    const base = index >= 0 ? index : 0;
    const next = Math.min(flatRows.length - 1, Math.max(0, base + direction));
    const targetId = flatRows[next]?.structureId ?? null;

    onFocusChange(targetId);

    if (targetId) {
      rowRefs.current.get(targetId)?.focus();
    }
  };

  const handleRowArrowKeys = (event: KeyboardEvent<HTMLButtonElement>, structureId: StructureId) => {
    if (
      event.key !== 'ArrowDown'
      && event.key !== 'ArrowUp'
      && event.key !== 'ArrowLeft'
      && event.key !== 'ArrowRight'
    ) {
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      moveFocus(event.key === 'ArrowDown' ? 1 : -1, structureId);
    }

    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <aside
      id={panelId}
      className={clsx(styles.panel, layout === 'sheet' && styles.panelSheet)}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.search}>
        <input
          id={layout === 'sheet' ? MUSCLE_SEARCH_INPUT_ID : undefined}
          type="search"
          value={query}
          placeholder="搜索肌肉名称或结构 ID"
          aria-label="搜索肌肉"
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              moveFocus(1);
              event.preventDefault();
            }

            if (event.key === 'ArrowUp') {
              moveFocus(-1);
              event.preventDefault();
            }
          }}
        />
      </div>
      <div className={styles.list} ref={listRef} role="listbox" aria-label="肌肉名称列表">
        {groups.map((group) => (
          <section key={group.region}>
            <h2 className={styles.groupTitle}>
              {group.region}
              <span className={styles.groupCount}>{group.entries.length}</span>
            </h2>
            {group.entries.map((entry) => {
              const hovered = entry.structureId === hoveredId;
              const selected = entry.structureId === selectedId;
              const focused = entry.structureId === focusId;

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
                  onKeyDown={(event) => handleRowArrowKeys(event, entry.structureId)}
                  onClick={() => onSelect(entry.structureId)}
                >
                  <span className={styles.namePrimary}>{formatMusclePrimaryLabel(entry)}</span>
                  <span className={styles.nameSecondary}>{entry.structureId}</span>
                </button>
              );
            })}
          </section>
        ))}
      </div>
    </aside>
  );
}