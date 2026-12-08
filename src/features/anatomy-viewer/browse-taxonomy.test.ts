import { describe, expect, it } from 'vitest';
import { muscleCatalogEntries } from '../../anatomy/terminology';
import {
  BROWSE_ENTRY_REGIONS,
  browseEntryForPanelRegion,
  crossLinksForBrowseEntry,
  firstRegionForBrowseEntry,
  searchResultRegionLine,
} from './browse-taxonomy';

describe('browse-taxonomy', () => {
  it('maps every catalog region to exactly one browse entry', () => {
    const regions = new Set(muscleCatalogEntries.map((entry) => entry.panelRegion));

    for (const region of regions) {
      const browseEntry = browseEntryForPanelRegion(region);
      expect(BROWSE_ENTRY_REGIONS[browseEntry]).toContain(region);
    }
  });

  it('keeps shoulder and hip out of trunk and limb groups', () => {
    expect(BROWSE_ENTRY_REGIONS.躯干).not.toContain('肩');
    expect(BROWSE_ENTRY_REGIONS.上肢).not.toContain('肩');
    expect(BROWSE_ENTRY_REGIONS.下肢).not.toContain('髋臀');
  });

  it('exposes cross links from trunk and limbs', () => {
    expect(crossLinksForBrowseEntry('躯干')).toEqual(['肩', '髋臀']);
    expect(crossLinksForBrowseEntry('上肢')).toEqual(['肩']);
    expect(crossLinksForBrowseEntry('下肢')).toEqual(['髋臀']);
  });

  it('formats search subtitles', () => {
    const chest = muscleCatalogEntries.find((entry) => entry.panelRegion === '胸');

    expect(chest).toBeTruthy();
    expect(searchResultRegionLine(chest!)).toBe('躯干 · 胸');

    const shoulder = muscleCatalogEntries.find((entry) => entry.panelRegion === '肩');

    expect(shoulder).toBeTruthy();
    expect(searchResultRegionLine(shoulder!)).toBe('肩');
  });

  it('defaults trunk browse to chest', () => {
    expect(firstRegionForBrowseEntry('躯干')).toBe('胸');
  });
});