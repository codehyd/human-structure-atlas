import { describe, expect, it } from 'vitest';
import { orbitKeyAllowed } from './orbit-keyboard';

function keyboardEvent(partial: Partial<KeyboardEvent> & Pick<KeyboardEvent, 'defaultPrevented'>): KeyboardEvent {
  return partial as KeyboardEvent;
}

describe('orbitKeyAllowed', () => {
  it('方向键在 UI 已 preventDefault 时不交给场景 orbit', () => {
    expect(
      orbitKeyAllowed(
        keyboardEvent({
          defaultPrevented: true,
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          target: null,
        }),
      ),
    ).toBe(false);
  });

  it('未阻止默认且不在输入框时可 orbit', () => {
    expect(
      orbitKeyAllowed(
        keyboardEvent({
          defaultPrevented: false,
          metaKey: false,
          ctrlKey: false,
          altKey: false,
          target: null,
        }),
      ),
    ).toBe(true);
  });
});