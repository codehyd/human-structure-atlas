import { ACESFilmicToneMapping, PCFShadowMap, SRGBColorSpace, WebGLRenderer } from 'three';

export interface Viewport {
  renderer: WebGLRenderer;
  setDetail: (high: boolean) => void;
  resize: () => { width: number; height: number };
  dispose: () => void;
}

/**
 * 创建挂在容器里的 WebGL 视口。
 *
 * 色调映射用 ACES Filmic，曝光 1。画布尺寸跟容器走，设备像素比上限为 2。
 * 调用方负责在不再显示时调用 `dispose`。
 */
export function createViewport(container: HTMLElement): Viewport {
  const renderer = new WebGLRenderer({ antialias: true, alpha: false });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  let detail = false;
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = PCFShadowMap;

  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'none';
  container.style.touchAction = 'none';
  container.appendChild(canvas);

  const resize = () => {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, detail ? 2 : 1));
    renderer.setSize(width, height, false);
    return { width, height };
  };

  resize();

  return {
    renderer,
    setDetail(high) {
      detail = high;
      renderer.shadowMap.enabled = high;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = high;
      resize();
    },
    resize,
    dispose: () => {
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      container.style.touchAction = '';
    },
  };
}
