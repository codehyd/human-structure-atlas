import { describe, expect, it } from 'vitest';
import { muscleCatalogEntries } from '../../anatomy/terminology';
import {
  BROWSE_ENTRY_ORDER,
  BROWSE_ENTRY_REGIONS,
  browseEntryForPanelRegion,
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

  it('keeps shoulder under upper limb only', () => {
    expect(BROWSE_ENTRY_REGIONS.上肢).toContain('肩');
    expect(BROWSE_ENTRY_ORDER).not.toContain('肩');
    expect(browseEntryForPanelRegion('肩')).toBe('上肢');
  });

  it('formats shoulder search subtitle', () => {
    const shoulder = muscleCatalogEntries.find((entry) => entry.panelRegion === '肩');
    expect(shoulder).toBeTruthy();
    expect(searchResultRegionLine(shoulder!)).toBe('上肢 · 肩');
  });

  it('defaults upper limb browse to shoulder', () => {
    expect(firstRegionForBrowseEntry('上肢')).toBe('肩');
  });

  it('has six top-level browse entries', () => {
    expect(BROWSE_ENTRY_ORDER).toHaveLength(6);
  });
});