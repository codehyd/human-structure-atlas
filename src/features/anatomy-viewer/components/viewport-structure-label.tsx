import { useEffect, useRef, type RefObject } from 'react';
import type { StructureId } from '../../../anatomy';
import { displayPrimaryLabel } from '../../../anatomy/muscle-display';
import { muscleCatalogById } from '../../../anatomy/terminology';
import type { AnatomyViewerHandle } from '../scene';
import styles from './viewport-structure-label.module.css';

interface ViewportStructureLabelProps {
  viewerRef: RefObject<AnatomyViewerHandle | null>;
  hoveredId: StructureId | null;
  selectedId: StructureId | null;
}

interface LabelSnapshot {
  text: string;
  left: number;
  top: number;
  flip: boolean;
  visible: boolean;
}

const emptySnapshot: LabelSnapshot = {
  text: '',
  left: 0,
  top: 0,
  flip: false,
  visible: false,
};

function sameLabel(left: LabelSnapshot, right: LabelSnapshot): boolean {
  return (
    left.text === right.text
    && left.left === right.left
    && left.top === right.top
    && left.flip === right.flip
    && left.visible === right.visible
  );
}

export function ViewportStructureLabel({ viewerRef, hoveredId, selectedId }: ViewportStructureLabelProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const snapshotRef = useRef<LabelSnapshot>(emptySnapshot);

  useEffect(() => {
    let frame = 0;

    const tick = () => {
      const element = rootRef.current;
      const viewer = viewerRef.current;
      const activeId = hoveredId ?? selectedId;
      let next = emptySnapshot;

      if (viewer && activeId) {
        const entry = muscleCatalogById.get(activeId);
        const point = viewer.getStructureScreenPoint(activeId);

        if (entry && point) {
          next = {
            text: displayPrimaryLabel(entry),
            left: point.x + (point.flip ? -12 : 12),
            top: point.y,
            flip: point.flip,
            visible: true,
          };
        }
      }

      if (element && !sameLabel(snapshotRef.current, next)) {
        snapshotRef.current = next;

        if (!next.visible) {
          element.hidden = true;
        } else {
          element.hidden = false;
          element.textContent = next.text;
          element.style.left = `${next.left}px`;
          element.style.top = `${next.top}px`;
          element.classList.toggle(styles.flip, next.flip);
        }
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [hoveredId, selectedId, viewerRef]);

  return <div ref={rootRef} className={styles.root} hidden aria-live="polite" />;
}