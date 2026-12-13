import { describe, expect, it } from 'vitest';
import { captureIsolateRecord, visibilityWhileIsolated } from './isolate-view';

describe('isolate view', () => {
  it('进入时记下可见性和透明度，改勾选只改显示谁', () => {
    const chest = { name: 'chest' };
    const back = { name: 'back' };
    const hidden = { name: 'hidden' };
    const record = captureIsolateRecord([chest, back, hidden], (mesh) => mesh !== hidden, 0.5);

    expect(record.opacity).toBe(0.5);
    expect(record.visibility.get(chest)).toBe(true);
    expect(record.visibility.get(hidden)).toBe(false);

    const first = visibilityWhileIsolated(record, new Set([chest]));
    const second = visibilityWhileIsolated(record, new Set([back]));

    expect(first.get(chest)).toBe(true);
    expect(first.get(back)).toBe(false);
    expect(second.get(chest)).toBe(false);
    expect(second.get(back)).toBe(true);
    expect(record.visibility.get(chest)).toBe(true);
    expect(record.visibility.get(hidden)).toBe(false);
    expect(record.opacity).toBe(0.5);
  });
});
