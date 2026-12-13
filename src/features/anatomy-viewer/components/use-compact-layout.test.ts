import { describe, expect, it } from 'vitest';
import { isCompactLayoutViewport } from './use-compact-layout';

describe('isCompactLayoutViewport', () => {
  it('手机竖屏启用紧凑布局', () => {
    expect(isCompactLayoutViewport(390, 844)).toBe(true);
    expect(isCompactLayoutViewport(320, 568)).toBe(true);
  });

  it('桌面宽屏使用侧栏布局', () => {
    expect(isCompactLayoutViewport(1440, 900)).toBe(false);
    expect(isCompactLayoutViewport(768, 1024)).toBe(false);
  });

  it('应用内的窄预览窗仍可显示侧栏', () => {
    expect(isCompactLayoutViewport(585, 854)).toBe(false);
  });

  it('手机横屏矮视口启用紧凑布局', () => {
    expect(isCompactLayoutViewport(844, 390)).toBe(true);
  });
});
