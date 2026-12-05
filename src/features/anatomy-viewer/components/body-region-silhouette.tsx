import type { PanelRegion } from '../../../anatomy/terminology';
import styles from './body-region-silhouette.module.css';

export type SilhouetteView = 'front' | 'back';

const FRONT_HIGHLIGHT: Partial<Record<PanelRegion, string>> = {
  头颈: 'M20 4h8v10h-8z',
  肩: 'M14 12h6v6h-6zm20 0h-6v6h6z',
  胸: 'M16 16h16v10h-16z',
  腹: 'M17 26h14v8h-14z',
  上臂: 'M10 17h6v14h-6zm26 0h-6v14h6z',
  前臂: 'M8 30h5v12h-5zm29 0h5v12h-5z',
  手: 'M6 41h6v8h-6zm30 0h6v8h-6z',
  髋臀: 'M16 33h16v8h-16z',
  大腿: 'M17 40h7v14h-7zm7 0h7v14h-7z',
  小腿: 'M18 53h6v9h-6zm6 0h6v9h-6z',
  足: 'M17 61h7v3h-7zm7 0h7v3h-7z',
};

const BACK_HIGHLIGHT: Partial<Record<PanelRegion, string>> = {
  背: 'M16 14h16v20h-16z',
  头颈: 'M20 4h8v10h-8z',
  肩: 'M14 12h6v6h-6zm20 0h-6v6h6z',
};

export function silhouetteViewForRegion(region: PanelRegion): SilhouetteView {
  return region === '背' ? 'back' : 'front';
}

export function showsFrontBackHint(region: PanelRegion): boolean {
  return region !== '胸' && region !== '腹' && region !== '背' && region !== '未分组';
}

interface BodyRegionSilhouetteProps {
  region: PanelRegion;
  size?: 'sm' | 'lg';
  className?: string;
}

export function BodyRegionSilhouette({ region, size = 'sm', className }: BodyRegionSilhouetteProps) {
  if (region === '未分组') {
    return null;
  }

  const view = silhouetteViewForRegion(region);
  const highlight = view === 'back' ? BACK_HIGHLIGHT[region] : FRONT_HIGHLIGHT[region];

  return (
    <svg
      className={[styles.root, size === 'lg' ? styles.lg : styles.sm, className].filter(Boolean).join(' ')}
      viewBox="0 0 48 64"
      aria-hidden
    >
      <path
        className={styles.outline}
        d="M24 2c4 0 7 3 7 7v3c3 1 5 4 5 7v2c2 1 4 4 4 7v6c0 2-1 4-3 5v1c2 2 3 5 3 8v11c0 1-1 2-2 2h-4v1c0 1-1 2-2 2h-2c-1 0-2-1-2-2v-1h-8v1c0 1-1 2-2 2h-2c-1 0-2-1-2-2v-1h-4c-1 0-2-1-2-2v-11c0-3 1-6 3-8v-1c-2-1-3-3-3-5v-6c0-3 2-6 4-7v-2c0-3 2-6 5-7v-3c0-4 3-7 7-7z"
      />
      {highlight ? <path className={styles.highlight} d={highlight} /> : null}
    </svg>
  );
}