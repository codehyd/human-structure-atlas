import type { StructureId } from '../../../anatomy';
import { muscleCatalogById, type PanelRegion } from '../../../anatomy/terminology';
import {
  displayPrimaryLabel,
  positionSentenceFor,
  precisionLabelFor,
  sideLabelForId,
} from '../../../anatomy/muscle-display';
import { BodyRegionSilhouette } from './body-region-silhouette';
import styles from './muscle-detail-card.module.css';

interface MuscleDetailCardProps {
  selectedId: StructureId;
  positionExpanded: boolean;
  inCurrentList: boolean;
  onTogglePosition: () => void;
  onGoToRegion: (region: PanelRegion) => void;
}

export function MuscleDetailCard({
  selectedId,
  positionExpanded,
  inCurrentList,
  onTogglePosition,
  onGoToRegion,
}: MuscleDetailCardProps) {
  const entry = muscleCatalogById.get(selectedId);

  if (!entry) {
    return null;
  }

  const side = sideLabelForId(selectedId);
  const precision = precisionLabelFor(selectedId);

  return (
    <section className={styles.card} aria-label="已选肌肉详情">
      <h3 className={styles.name}>{displayPrimaryLabel(entry)}</h3>
      <div className={styles.meta}>
        {side ? <span className={styles.tag}>{side}</span> : null}
        <span className={styles.tag}>{entry.panelRegion}</span>
        {precision ? <span className={styles.tag}>{precision}</span> : null}
      </div>
      <button type="button" className={styles.positionButton} onClick={onTogglePosition}>
        位置说明
      </button>
      {positionExpanded ? (
        <div className={styles.positionBody}>
          <p className={styles.positionText}>{positionSentenceFor(selectedId)}</p>
          <BodyRegionSilhouette region={entry.panelRegion} size="lg" />
          <p className={styles.orientationHint}>左右是这个人的左右。正面图里人的左侧在画面右侧。</p>
          <p className={styles.structureId}>{selectedId}</p>
        </div>
      ) : null}
      {!inCurrentList ? (
        <div className={styles.outOfList}>
          <p>这条不在当前列表里</p>
          <button type="button" className={styles.linkButton} onClick={() => onGoToRegion(entry.panelRegion)}>
            回到它所在的部位
          </button>
        </div>
      ) : null}
    </section>
  );
}