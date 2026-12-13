import models from './models.json';
import { parsePackedGltf } from '../../../core/three';

export type ModelQuality = keyof typeof models;
type Asset = { file: string; bytes: number };
const cacheName = 'human-structure-atlas-geometry-v1';

async function openCache() {
  try {
    return await caches.open(cacheName);
  } catch {
    return undefined;
  }
}

// 有持续数据就继续等待，只有长时间停滞才提示重试。
export async function withStallTimeout<T>(
  signal: AbortSignal,
  action: (signal: AbortSignal, reset: () => void) => Promise<T>,
  timeoutMs = 30000,
) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  let timer: ReturnType<typeof setTimeout>;
  const reset = () => {
    clearTimeout(timer);
    timer = setTimeout(cancel, timeoutMs);
  };
  signal.throwIfAborted();
  signal.addEventListener('abort', cancel, { once: true });
  reset();
  try {
    return await action(controller.signal, reset);
  } finally {
    clearTimeout(timer!);
    signal.removeEventListener('abort', cancel);
  }
}

async function download(
  asset: Asset,
  signal: AbortSignal,
  report: (bytes: number) => void,
) {
  const url = new URL(import.meta.env.BASE_URL + asset.file, document.baseURI).href;
  const cache = await openCache();
  const cached = await cache?.match(url).catch(() => undefined);
  return withStallTimeout(signal, async (request, reset) => {
    const response = cached ?? await fetch(url, { signal: request });
    if (!response.ok || !response.body) {
      throw new Error('模型请求失败 ' + response.status);
    }

    // 浏览器自动解 gzip。使用构建时的 GLB 长度，避免拿压缩传输长度计算进度。
    const bytes = new Uint8Array(asset.bytes);
    const reader = response.body.getReader();
    let offset = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      request.throwIfAborted();
      reset();
      bytes.set(value, offset);
      offset += value.length;
      report(offset);
    }

    try {
      if (offset !== asset.bytes) throw new Error('模型文件不完整');
      const gltf = await parsePackedGltf(bytes.buffer);
      if (!cached && cache && !signal.aborted) {
        void cache.put(url, new Response(bytes)).catch(() => undefined);
      }
      return gltf;
    } catch (error) {
      if (cached) await cache?.delete(url).catch(() => undefined);
      throw error;
    }
  });
}

/** 两个文件按字节合并进度，文件名随内容变化。 */
export function downloadBody(quality: ModelQuality, signal: AbortSignal, report: (percent: number) => void) {
  const { anatomy, skeleton } = models[quality];
  const total = anatomy.bytes + skeleton.bytes;
  const received = [0, 0];
  let last = -1;
  const progress = (index: number) => (bytes: number) => {
    received[index] = bytes;
    const percent = Math.floor(100 * (received[0] + received[1]) / total);
    if (!signal.aborted && percent !== last) {
      last = percent;
      report(percent);
    }
  };
  return Promise.all([
    download(anatomy, signal, progress(0)),
    download(skeleton, signal, progress(1)),
  ]);
}
