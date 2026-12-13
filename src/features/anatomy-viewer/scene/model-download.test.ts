import { afterEach, describe, expect, it, vi } from 'vitest';
import { withStallTimeout } from './model-download';
import models from './models.json';

describe('渐进加载', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('两个精度各有独立缓存键并限制下载体积', () => {
    const sizes = Object.values(models).map(pair => pair.anatomy.bytes + pair.skeleton.bytes);
    expect(new Set(Object.values(models).flatMap(pair => [pair.anatomy.file, pair.skeleton.file])).size).toBe(4);
    expect(sizes[0]).toBeLessThan(2200000);
    expect(sizes[1]).toBeLessThan(8500000);
  });

  it('慢速下载每次收到数据都重置超时', async () => {
    vi.useFakeTimers();
    await withStallTimeout(new AbortController().signal, async (signal, reset) => {
      vi.advanceTimersByTime(20000);
      reset();
      vi.advanceTimersByTime(20000);
      expect(signal.aborted).toBe(false);
      vi.advanceTimersByTime(10001);
      expect(signal.aborted).toBe(true);
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('退出时取消请求并释放定时器', async () => {
    vi.useFakeTimers();
    const owner = new AbortController();
    await withStallTimeout(owner.signal, async signal => {
      owner.abort();
      expect(signal.aborted).toBe(true);
    });
    expect(vi.getTimerCount()).toBe(0);
  });
});
