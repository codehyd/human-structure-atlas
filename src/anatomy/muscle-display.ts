import type { StructureId } from './types';
import {
  formatMusclePrimaryLabel,
  groupMuscleCatalog,
  type MuscleCatalogEntry,
  muscleCatalogEntries,
  type PanelRegion,
  panelRegionFor,
  type TerminologyRow,
  terminologyById,
} from './terminology';

export type MusclePrecision = '待核' | '整组' | '分片' | '部分' | '正中' | '这一块';

/** 名录与目视不一致时，仅改锻炼者界面展示，不动 terminology 源表。 */
interface MuscleDisplayOverride {
  listNameZh: string;
  sideLabel: string;
  precision: MusclePrecision;
  positionSentence: string;
}

const DISPLAY_OVERRIDES: Partial<Record<StructureId, MuscleDisplayOverride>> = {
  'bp3d:BP8895': {
    listNameZh: '腰外侧横突间肌',
    sideLabel: '左',
    precision: '这一块',
    positionSentence: '左侧腰部。高亮的是左侧这一条网格。模型里没有右侧腰外侧横突间肌。',
  },
  'bp3d:BP8809': {
    listNameZh: '腰内侧横突间肌',
    sideLabel: '左',
    precision: '这一块',
    positionSentence: '左侧腰部。高亮的是左侧这一条网格。模型里没有右侧腰内侧横突间肌。',
  },
};

const HANDCRAFTED_POSITION: Partial<Record<StructureId, string>> = {
  'bp3d:BP9075':
    '左侧肩部外侧。没有整块三角肌，这里只高亮肩峰部。同侧还有锁骨部和肩胛冈部。',
  'bp3d:BP7571':
    '右侧肩部外侧。没有整块三角肌，这里只高亮肩峰部。同侧还有锁骨部和肩胛冈部。',
  'bp3d:BP9095':
    '左侧胸前上方。没有整块胸大肌，这里只高亮锁骨部。同侧还有胸肋部和腹部。',
  'bp3d:BP5582':
    '右侧胸前上方。没有整块胸大肌，这里只高亮锁骨部。同侧还有胸肋部和腹部。',
  'bp3d:BP8094':
    '左侧大腿前面。没有整块股四头肌，这里只高亮股直肌。同侧还有股外侧肌、股内侧肌和股中间肌。',
  'bp3d:BP5598':
    '右侧大腿前面。没有整块股四头肌，这里只高亮股直肌。同侧还有股外侧肌、股内侧肌和股中间肌。',
};

const WHOLE_MUSCLE_NOTE = /无整块/;

export function sideLabelFor(row: TerminologyRow): string {
  const override = DISPLAY_OVERRIDES[row.structureId];

  if (override) {
    return override.sideLabel;
  }

  if (row.nameZh.includes('侧别未分')) {
    return '侧别未分';
  }

  if (row.meshClass === '合并项' && row.nameZh.includes('左右')) {
    return '左右在同一网格';
  }

  if (row.side === 'left') {
    return '左';
  }

  if (row.side === 'right') {
    return '右';
  }

  return '正中';
}

export function precisionFor(row: TerminologyRow): MusclePrecision {
  const override = DISPLAY_OVERRIDES[row.structureId];

  if (override) {
    return override.precision;
  }

  if (row.meshClass === '待核验') {
    return '待核';
  }

  if (row.meshClass === '合并项') {
    return '整组';
  }

  if (row.nameZh.includes('分片')) {
    return '分片';
  }

  if (WHOLE_MUSCLE_NOTE.test(row.notes)) {
    return '部分';
  }

  if (row.side === 'midline') {
    return '正中';
  }

  return '这一块';
}

function muscleNameFromWholeNote(notes: string): string | null {
  const embedded = notes.match(/无整块(.+?)网格/);

  if (embedded?.[1]) {
    return embedded[1];
  }

  if (notes.includes('股四头肌无整块')) {
    return '股四头肌';
  }

  return null;
}

function defaultPositionSentence(row: TerminologyRow, precision: MusclePrecision): string {
  const region = panelRegionFor(row);

  switch (precision) {
    case '待核':
      return '这块网格的名称和范围还在核对。现在只表示模型上的高亮。';
    case '整组':
      return '这一个网格里有多块肌肉，高亮会一起亮。';
    case '分片':
      return '高亮的是网格分片。分片序号只用来区分网格，不是解剖分部名称。';
    case '部分': {
      const muscle = muscleNameFromWholeNote(row.notes) ?? row.nameZh;
      return `没有整块${muscle}。当前是${row.nameZh}，模型只高亮这一部分。`;
    }
    case '正中':
      return `在身体中线，不分左右。部位是${region}。`;
  }

  const sideWord = row.side === 'left' ? '左' : row.side === 'right' ? '右' : '';
  const sidePhrase = sideWord ? `${sideWord}侧` : '';
  return `${sidePhrase}${region}。模型高亮的是这一块。`;
}

export function positionSentenceFor(structureId: StructureId): string {
  const row = terminologyById().get(structureId);

  if (!row) {
    return '';
  }

  const displayOverride = DISPLAY_OVERRIDES[structureId];

  if (displayOverride) {
    return displayOverride.positionSentence;
  }

  const handcrafted = HANDCRAFTED_POSITION[structureId];

  if (handcrafted) {
    return handcrafted;
  }

  return defaultPositionSentence(row, precisionFor(row));
}

export function precisionLabelFor(structureId: StructureId): MusclePrecision | null {
  const row = terminologyById().get(structureId);
  return row ? precisionFor(row) : null;
}

export function sideLabelForId(structureId: StructureId): string | null {
  const row = terminologyById().get(structureId);
  return row ? sideLabelFor(row) : null;
}

export interface MuscleListGroupHeader {
  kind: 'group-header';
  key: string;
  title: string;
}

export interface MuscleListRow {
  kind: 'muscle';
  entry: MuscleCatalogEntry;
}

export type MuscleListItem = MuscleListGroupHeader | MuscleListRow;

function wholeMuscleGroupTitle(notes: string): string | null {
  const muscle = muscleNameFromWholeNote(notes);

  if (!muscle) {
    return null;
  }

  return `${muscle} · 没有整块，下面是可点选的部分`;
}

function groupTitleForEntry(entry: MuscleCatalogEntry): string | null {
  const row = terminologyById().get(entry.structureId);
  const notes = row?.notes ?? '';

  if (!WHOLE_MUSCLE_NOTE.test(notes)) {
    return null;
  }

  return wholeMuscleGroupTitle(notes);
}

/** 部位内列表：无整块备注的连续区间前各插一次组标题，不重排条目。 */
export function buildRegionMuscleListItems(
  entries: readonly MuscleCatalogEntry[],
  region: PanelRegion,
): MuscleListItem[] {
  const inRegion = entries.filter((entry) => entry.panelRegion === region);
  const items: MuscleListItem[] = [];
  let index = 0;

  while (index < inRegion.length) {
    const entry = inRegion[index];
    const title = groupTitleForEntry(entry);

    if (!title) {
      items.push({ kind: 'muscle', entry });
      index += 1;
      continue;
    }

    let end = index + 1;

    while (end < inRegion.length && groupTitleForEntry(inRegion[end]) === title) {
      end += 1;
    }

    const runLength = end - index;

    if (runLength >= 2) {
      items.push({ kind: 'group-header', key: `group-${title}-${index}`, title });
    }

    for (let offset = index; offset < end; offset += 1) {
      items.push({ kind: 'muscle', entry: inRegion[offset] });
    }

    index = end;
  }

  return items;
}

const regionCounts = new Map(
  groupMuscleCatalog(muscleCatalogEntries).map((group) => [group.region, group.entries.length]),
);

export function regionMuscleCount(region: PanelRegion): number {
  return regionCounts.get(region) ?? 0;
}

/** 肌肉宫格角标：名首字已是左右则不显示；覆盖表里有侧别则用覆盖。 */
export function muscleGridCornerLabel(structureId: StructureId, displayName: string): string | null {
  if (displayName.startsWith('左') || displayName.startsWith('右')) {
    return null;
  }

  const override = DISPLAY_OVERRIDES[structureId];

  if (override?.sideLabel === '左' || override?.sideLabel === '右') {
    return override.sideLabel;
  }

  return null;
}

export function displayPrimaryLabel(entry: MuscleCatalogEntry): string {
  const override = DISPLAY_OVERRIDES[entry.structureId];

  if (override) {
    if (!entry.alias) {
      return override.listNameZh;
    }

    return `${override.listNameZh}（${entry.alias}）`;
  }

  return formatMusclePrimaryLabel(entry);
}