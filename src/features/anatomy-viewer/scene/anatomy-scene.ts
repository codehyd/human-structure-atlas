import {
  AmbientLight,
  Box3,
  Color,
  Group,
  Mesh,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  Sphere,
  Spherical,
  Vector3,
  type Material,
  type Object3D,
  type WebGLRenderTarget,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { boneStructureId, buildStructureCatalog, meshSourceName, parseMeshMapping } from '../../../anatomy';
import type { StructureId, StructureRecord } from '../../../anatomy';
import type { PanelRegion } from '../../../anatomy/terminology';
import { createViewport, disposeObjectTree, pickClosestObject, type Viewport } from '../../../core/three';
import type { ArmpitGap } from './armpit';
import { frontAxisLabel } from './armpit';
import { frameStandingPose } from './framing';
import {
  FOCUS_SAFE_INSETS,
  focusEase,
  focusFlightDuration,
  focusFlightShouldCancel,
  frameFocusedSelection,
} from './focus-frame';
import { downloadBody, withStallTimeout } from './model-download';
import { HighlightController, scheduleBoundsTrees } from './highlight';
import { captureIsolateRecord, visibilityWhileIsolated, type IsolateRecord } from './isolate-view';
import { catalogStructureIdFromHit } from './pick-structure';
import { occlusionBetween } from './position-hint';
import type { PositionHintState } from './position-hint';
import { structureIdsForRegion } from './region-highlight';
import { createStudioLights, type StudioLights } from './lighting';
import { createAnatomyMaterials, type AnatomyMaterials } from './materials';
import {
  cameraActionForGesture,
  createPointerGestureTracker,
  orbitDegreesFromPixels,
  type GestureEnd,
  type GestureMotion,
  type GesturePointer,
} from './pointer-gesture';
import { measureLoadedPose } from './pose-metrics';
import { screenPointFromProjection, type StructureScreenPoint } from './screen-point';
import { applySourceAxes, plantFeet } from './source-axes';
import { orbitKeyAllowed } from './orbit-keyboard';
import { resolveStructureRequest } from './structure-request';

export interface AnatomyLoadInfo {
  selectableCount: number;
  boneCount: number;
  triangleCount: number;
  frontAxis: '+Z' | '-Z';
  heightMeters: number;
  fovDeg: number;
  heightFill: number;
  bindingMs: number;
  armpit: ArmpitGap[];
  unmappedMeshes: string[];
  missingMeshes: string[];
  catalogIssues: string[];
}

export interface AnatomyViewerOptions {
  onHover?: (structureId: StructureId | null) => void;
  onSelect?: (structureId: StructureId | null) => void;
  onProgress?: (percent: number) => void;
  onDetail?: (state: 'lite' | 'loading' | 'full' | 'failed') => void;
  onReady?: (info: AnatomyLoadInfo) => void;
  onError?: (error: Error) => void;
}

export type { StructureScreenPoint } from './screen-point';

export interface AnatomyViewerHandle {
  /** 回到当前视口下的正面站立机位。不改选中。 */
  loadDetail: () => void;
  resetCamera: () => void;
  /**
   * 按结构 ID 悬停。不在网格表里的 ID 忽略，`null` 清除悬停。
   * 网格还没绑上时先记下，`bindMeshes` 结束后补一次。
   */
  setHoveredStructure: (structureId: StructureId | null) => void;
  /**
   * 按结构 ID 选中。不在网格表里的 ID 忽略，`null` 清除选中。
   * 网格还没绑上时先记下，`bindMeshes` 结束后补一次。
   */
  setSelectedStructure: (structureId: StructureId | null) => void;
  /** 部位卡片的临时预览。不改变已提交的选中。`null` 清除预览。 */
  setPreviewRegion: (region: PanelRegion | null) => void;
  /** 肌肉卡片的临时预览，只亮这一块。不改变已提交的选中。 */
  setPreviewStructure: (structureId: StructureId | null) => void;
  /** 清掉卡片预览，已提交的部位或单块高亮照旧。 */
  clearPreview: () => void;
  /** 进入部位后保持这一区的肌肉高亮。`null` 熄灭区域高亮。 */
  setCommittedRegion: (region: PanelRegion | null) => void;
  /**
   * 选中单块。有值时区域高亮让开，这一块保持高亮并穿透浅层。
   * `null` 取消单块；若已提交部位，区域高亮回来。
   */
  setCommittedStructure: (structureId: StructureId | null) => void;
  /**
   * 一次提交多块。每一块都保持高亮并穿透浅层，互不顶掉。
   * 空数组清空。不在网格表里的 ID 忽略。不触发画布 `onSelect`。
   */
  setCommittedStructures: (structureIds: readonly StructureId[]) => void;
  /**
   * 平滑移到当前选中肌肉或多选范围。普通点选不会改镜头。
   * 留在当前观看的那一面，取景让开侧栏一侧和右下工具区。
   * 拖动、捏合或再次聚焦会打断；减少动态效果时直接到位。
   */
  focusSelection: () => void;
  /**
   * 只显示选中肌肉，骨骼仍在。进入时记下可见性和背景透明度。
   * 退出、Esc 或勾选被清空时恢复。期间改勾选只改变显示谁。
   */
  setIsolateView: (active: boolean) => void;
  isIsolateView: () => boolean;
  /**
   * 未选肌肉的不透明度。`1` 为实，约 `0.08` 为透到只留轮廓。骨骼不参与。
   * 滑块由界面阶段放置。没有选中时画面保持不透明。
   */
  setBackgroundOpacity: (opacity: number) => void;
  getBackgroundOpacity: () => number;
  /**
   * 深层选中的位置提示。`xray` 是平坦穿透色，`lit` 是受光表面加描边，`none` 是没有选中。
   */
  getPositionHint: () => PositionHintState;
  /**
   * 结构包围盒中心在画布上的位置，供名称标注摆放。
   *
   * `x`、`y` 是相对画布左上角的 CSS 像素，锚点是包围盒中心。
   * 投影 `z < -1`，或画布宽、高为 0 时返回 `null`。
   */
  getStructureScreenPoint: (structureId: StructureId) => StructureScreenPoint | null;
  /** 停掉帧循环，并释放视口、几何体和共享材质。 */
  dispose: () => void;
}

interface GestureCameraSnapshot {
  position: Vector3;
  target: Vector3;
}

const canvasPointerListener = { capture: true } as const;

/**
 * 挂上全身肌肉和骨骼场景。
 *
 * 页面只拿结构 ID。渲染器、材质和相机留在这里。名称面板由前端接 `setHoveredStructure`。
 * 骨骼会挡住射线，但不会被选中。浅深层网格全部保留，不按未核实的层次隐藏。
 */
export function mountAnatomyScene(container: HTMLElement, options: AnatomyViewerOptions = {}): AnatomyViewerHandle {
  try {
    return new AnatomyScene(container, options);
  } catch (error) {
    options.onError?.(error instanceof Error ? error : new Error(String(error)));
    return {
      loadDetail: () => undefined,
      resetCamera: () => undefined,
      setHoveredStructure: () => undefined,
      setSelectedStructure: () => undefined,
      setPreviewRegion: () => undefined,
      setPreviewStructure: () => undefined,
      clearPreview: () => undefined,
      setCommittedRegion: () => undefined,
      setCommittedStructure: () => undefined,
      setCommittedStructures: () => undefined,
      focusSelection: () => undefined,
      setIsolateView: () => undefined,
      isIsolateView: () => false,
      setBackgroundOpacity: () => undefined,
      getBackgroundOpacity: () => 1,
      getPositionHint: () => 'none',
      getStructureScreenPoint: () => null,
      dispose: () => undefined,
    };
  }
}

class AnatomyScene implements AnatomyViewerHandle {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(32, 1, 0.05, 50);
  private readonly viewport: Viewport;
  private readonly controls: OrbitControls;
  private readonly materials: AnatomyMaterials;
  private readonly highlight: HighlightController;
  private readonly raycaster = new Raycaster();
  private readonly body = new Group();
  private readonly meshById = new Map<string, Mesh>();
  private readonly idByMesh = new Map<Mesh, string>();
  private readonly occluders: Mesh[] = [];
  private readonly options: AnatomyViewerOptions;
  private readonly gestures = createPointerGestureTracker();
  private lights: StudioLights | null = null;
  private ground: Mesh | null = null;
  private envTarget: WebGLRenderTarget | null = null;
  private frameId = 0;
  private readonly previewLight = new AmbientLight(0xfffafa, 2.4);
  private readonly abort = new AbortController();
  private cancelTrees?: () => void;
  private detailPending = false;
  private upgradeTimer = 0;
  private firstFrame?: () => void;
  private resizeObserver: ResizeObserver | null = null;
  private gestureCamera: GestureCameraSnapshot | null = null;
  private userMoved = false;
  private disposed = false;
  private generation = 0;
  private dismissedHoverId: StructureId | null = null;
  private hoveredId: string | null = null;
  private selectedId: string | null = null;
  private previewRegion: PanelRegion | null = null;
  private previewStructureId: string | null = null;
  private committedRegion: PanelRegion | null = null;
  private committedStructureIds: string[] = [];
  private meshesBound = false;
  private pendingHover: string | null | undefined;
  private pendingSelection: string | null | undefined;
  private pendingCommitted = false;
  private pendingPreview = false;
  private pendingRegion = false;
  private pendingIsolate = false;
  private readonly muscleMeshes: Mesh[] = [];
  private readonly bones: Mesh[] = [];
  private isolateRecord: IsolateRecord<Mesh> | null = null;
  private isolated = false;
  private focusFlight: {
    fromPosition: Vector3;
    toPosition: Vector3;
    fromTarget: Vector3;
    toTarget: Vector3;
    started: number;
    duration: number;
  } | null = null;
  private readonly occlusionCamera = new Vector3();
  private readonly occlusionTarget = new Vector3();
  private occlusionReady = false;
  private frontSign: 1 | -1 = -1;
  private frameBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    centerX: number;
    centerY: number;
    centerZ: number;
  } | null = null;

  constructor(container: HTMLElement, options: AnatomyViewerOptions) {
    this.options = options;
    this.scene.background = new Color('#2E2E32');
    this.body.name = 'anatomy-body';
    this.scene.add(this.body);

    this.viewport = createViewport(container);
    this.scene.add(this.previewLight);

    this.materials = createAnatomyMaterials();
    this.highlight = new HighlightController(this.materials, this.requestFrame);
    this.controls = new OrbitControls(this.camera, this.viewport.renderer.domElement);
    this.controls.enableDamping = false;
    this.controls.enablePan = false;
    this.controls.zoomToCursor = true;

    this.camera.position.set(0, 0.9, -3);
    this.bindInput();
    this.viewport.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.controls.addEventListener('change', this.requestFrame);
    void this.load();
  }

  resetCamera(): void {
    this.cancelFocusFlight('reset');
    this.userMoved = false;
    this.applyDefaultPose();
  }

  setHoveredStructure(structureId: StructureId | null): void {
    const request = resolveStructureRequest(this.meshesBound, structureId, this.meshById);

    if (request.kind === 'pending') {
      this.pendingHover = request.structureId;
      return;
    }

    if (request.kind === 'apply') {
      this.applyHover(request.structureId);
    }
  }

  setSelectedStructure(structureId: StructureId | null): void {
    const request = resolveStructureRequest(this.meshesBound, structureId, this.meshById);

    if (request.kind === 'pending') {
      this.pendingSelection = request.structureId;
      return;
    }

    if (request.kind === 'apply') {
      this.applySelection(request.structureId);
    }
  }

  setPreviewRegion(region: PanelRegion | null): void {
    this.previewRegion = region;
    this.previewStructureId = null;
    this.syncPreview();
  }

  setPreviewStructure(structureId: StructureId | null): void {
    this.previewStructureId = structureId;
    this.previewRegion = null;
    this.syncPreview();
  }

  clearPreview(): void {
    this.previewRegion = null;
    this.previewStructureId = null;
    this.syncPreview();
  }

  setCommittedRegion(region: PanelRegion | null): void {
    this.committedRegion = region;
    this.syncRegion();
  }

  setCommittedStructure(structureId: StructureId | null): void {
    this.setCommittedStructures(structureId ? [structureId] : []);
  }

  setCommittedStructures(structureIds: readonly StructureId[]): void {
    this.committedStructureIds = [...structureIds];

    if (!this.meshesBound) {
      this.pendingCommitted = true;
      return;
    }

    this.applyCommittedStructures();
  }

  focusSelection(): void {
    const meshes = this.selectedMeshes();

    if (meshes.length === 0) {
      return;
    }

    const box = new Box3();

    for (const mesh of meshes) {
      box.expandByObject(mesh);
    }

    if (box.isEmpty()) {
      return;
    }

    const canvas = this.viewport.renderer.domElement;
    const width = canvas.clientWidth || this.viewport.resize().width;
    const height = canvas.clientHeight || this.viewport.resize().height;
    const pose = frameFocusedSelection({
      selection: {
        minX: box.min.x,
        maxX: box.max.x,
        minY: box.min.y,
        maxY: box.max.y,
        minZ: box.min.z,
        maxZ: box.max.z,
      },
      camera: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z },
      target: { x: this.controls.target.x, y: this.controls.target.y, z: this.controls.target.z },
      viewportWidth: width,
      viewportHeight: height,
      fovDeg: this.camera.fov,
      insets: FOCUS_SAFE_INSETS,
    });

    if (!pose) {
      return;
    }

    const toTarget = new Vector3(pose.target.x, pose.target.y, pose.target.z);
    const toPosition = new Vector3(pose.position.x, pose.position.y, pose.position.z);
    const offset = toPosition.clone().sub(toTarget);
    const distance = Math.min(this.controls.maxDistance, Math.max(this.controls.minDistance, offset.length()));

    if (offset.length() > 1e-5) {
      offset.setLength(distance);
      toPosition.copy(toTarget).add(offset);
    }

    this.cancelFocusFlight('refocus');
    this.userMoved = true;
    const duration = focusFlightDuration(prefersReducedMotion());

    if (duration <= 0) {
      this.focusFlight = null;
      this.camera.position.copy(toPosition);
      this.controls.target.copy(toTarget);
      this.controls.update();
      return;
    }

    this.requestFrame();
    this.focusFlight = {
      fromPosition: this.camera.position.clone(),
      toPosition,
      fromTarget: this.controls.target.clone(),
      toTarget,
      started: performance.now(),
      duration,
    };
  }

  setIsolateView(active: boolean): void {
    if (!this.meshesBound) {
      this.pendingIsolate = active;
      return;
    }

    if (active) {
      this.enterIsolate();
      return;
    }

    this.exitIsolate();
  }

  isIsolateView(): boolean {
    return this.isolated;
  }

  setBackgroundOpacity(opacity: number): void {
    this.highlight.setBackgroundOpacity(opacity);
  }

  getBackgroundOpacity(): number {
    return this.highlight.getBackgroundOpacity();
  }

  getPositionHint(): PositionHintState {
    return this.highlight.getPositionHint();
  }

  getStructureScreenPoint(structureId: StructureId): StructureScreenPoint | null {
    const mesh = this.meshById.get(structureId);

    if (!mesh) {
      return null;
    }

    const center = new Box3().setFromObject(mesh).getCenter(new Vector3());
    const projected = center.project(this.camera);
    const element = this.viewport.renderer.domElement;

    return screenPointFromProjection(projected, element.clientWidth, element.clientHeight);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.disposed = true;
    this.generation += 1;
    this.focusFlight = null;
    this.abort.abort();
    this.cancelTrees?.();
    window.clearTimeout(this.upgradeTimer);
    this.viewport.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.controls.removeEventListener('change', this.requestFrame);
    cancelAnimationFrame(this.frameId);
    this.resizeObserver?.disconnect();
    this.unbindInput();
    this.controls.dispose();
    this.highlight.dispose();
    this.scene.environment = null;
    disposeObjectTree(this.scene);
    this.materials.dispose();
    this.envTarget?.dispose();
    this.viewport.dispose();
  }

  private async load(): Promise<void> {
    const generation = ++this.generation;
    const startedAt = performance.now();
    const base = import.meta.env.BASE_URL;

    try {
      const [mappingData, [muscles, skeleton]] = await Promise.all([
        withStallTimeout(this.abort.signal, signal => readJson(`${base}mesh_mapping.json`, signal)),
        downloadBody('lite', this.abort.signal, percent => this.options.onProgress?.(percent)),
      ]);

      if (this.disposed || generation !== this.generation) {
        disposeObjectTree(muscles.scene);
        disposeObjectTree(skeleton.scene);
        return;
      }

      const catalog = buildStructureCatalog(parseMeshMapping(mappingData));
      this.body.add(muscles.scene, skeleton.scene);
      applySourceAxes(this.body);
      plantFeet(this.body);

      const staleMaterials = collectMaterials([...collectMeshes(muscles.scene), ...collectMeshes(skeleton.scene)]);
      const report = this.bindMeshes(muscles.scene, skeleton.scene, catalog.byMeshName);
      this.meshesBound = true;
      disposeStaleMaterials(staleMaterials, this.materials);

      const pose = measureLoadedPose(this.body, report.named);
      this.frontSign = pose.frontSign;
      this.frameBounds = {
        minX: pose.bounds.min.x,
        maxX: pose.bounds.max.x,
        minY: pose.bounds.min.y,
        maxY: pose.bounds.max.y,
        centerX: (pose.bounds.min.x + pose.bounds.max.x) / 2,
        centerY: (pose.bounds.min.y + pose.bounds.max.y) / 2,
        centerZ: (pose.bounds.min.z + pose.bounds.max.z) / 2,
      };
      this.placeLights(pose.bounds);
      this.placeGround();
      const framed = this.applyDefaultPose();
      this.flushPendingStructure();

      const info: AnatomyLoadInfo = {
        selectableCount: this.meshById.size,
        boneCount: report.boneCount,
        triangleCount: report.triangleCount,
        frontAxis: frontAxisLabel(pose.frontSign),
        heightMeters: pose.heightMeters,
        fovDeg: framed?.fovDeg ?? 32,
        heightFill: framed?.heightFill ?? 0,
        bindingMs: report.bindingMs,
        armpit: pose.armpit,
        unmappedMeshes: report.unmappedMeshes,
        missingMeshes: report.missingMeshes,
        catalogIssues: [
          ...catalog.issues.map((issue) => `${issue.code}: ${issue.detail}`),
          ...report.boneIssues,
        ],
      };
      this.firstFrame = () => {
        this.options.onReady?.(info);
        this.options.onDetail?.('lite');
        this.cancelTrees = scheduleBoundsTrees(this.occluders);
        // 网络提示缺失时，也避免在实际加载缓慢的设备上继续抢带宽。
        if (performance.now() - startedAt < 4000 && this.shouldUpgrade()) {
          this.upgradeTimer = window.setTimeout(() => this.loadDetail(), 900);
        }
      };
      this.requestFrame();
    } catch (error) {
      if (this.disposed || generation !== this.generation) {
        return;
      }

      this.abort.abort();
      this.options.onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private readonly onContextLost = () => {
    this.options.onError?.(new Error('WebGL 上下文丢失'));
    this.dispose();
  };

  private shouldUpgrade(): boolean {
    const device = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    if (device.connection?.saveData || /2g|3g/.test(device.connection?.effectiveType ?? '') ||
        (device.deviceMemory ?? 8) <= 4 || device.hardwareConcurrency <= 4) {
      return false;
    }
    const gl = this.viewport.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    return !/swiftshader|llvmpipe|software|lavapipe/i.test(renderer);
  }

  /** 先核对整套模型，再替换几何。保留拾取对象、选中状态和相机。 */
  async loadDetail(): Promise<void> {
    if (this.detailPending || !this.meshesBound || this.disposed) return;
    this.detailPending = true;
    this.options.onDetail?.('loading');
    try {
      const [muscles, bones] = await downloadBody('full', this.abort.signal, () => {});
      const replacements = new Map<Mesh, Mesh>();
      for (const [targets, root] of [[this.muscleMeshes, muscles.scene], [this.bones, bones.scene]] as const) {
        const incoming = new Map(collectMeshes(root).map(mesh => [meshSourceName(mesh), mesh]));
        for (const target of targets) {
          const next = incoming.get(meshSourceName(target));
          if (!next) throw new Error('高清网格缺失');
          replacements.set(target, next);
        }
      }
      if (this.disposed) return;
      this.installEnvironment();
      this.scene.remove(this.previewLight);
      this.cancelTrees?.();
      disposeStaleMaterials(collectMaterials([...replacements.values()]), this.materials);
      for (const [target, next] of replacements) {
        target.geometry.dispose();
        target.geometry = next.geometry;
        target.position.copy(next.position);
        target.quaternion.copy(next.quaternion);
        target.scale.copy(next.scale);
        target.updateMatrix();
      }
      this.body.updateMatrixWorld(true);
      this.viewport.setDetail(true);
      this.syncOcclusion();
      this.highlight.refreshGeometry();
      this.cancelTrees = scheduleBoundsTrees(this.occluders);
      this.options.onDetail?.('full');
    } catch (error) {
      if (this.disposed) return;
      console.warn('高清模型加载失败', error);
      this.detailPending = false;
      this.options.onDetail?.('failed');
    }
  }

  private bindMeshes(
    muscles: Object3D,
    skeleton: Object3D,
    byMeshName: Map<string, StructureRecord>,
  ): {
    named: Array<{ name: string; mesh: Mesh }>;
    unmappedMeshes: string[];
    missingMeshes: string[];
    boneCount: number;
    boneIssues: string[];
    triangleCount: number;
    bindingMs: number;
  } {
    const named: Array<{ name: string; mesh: Mesh }> = [];
    const unmappedMeshes: string[] = [];
    const seen = new Set<string>();
    let triangleCount = 0;
    const started = performance.now();

    for (const mesh of collectMeshes(muscles)) {
      triangleCount += countTriangles(mesh);
      const name = meshSourceName(mesh);
      const record = byMeshName.get(name);
      named.push({ name, mesh });

      this.muscleMeshes.push(mesh);

      if (!record) {
        unmappedMeshes.push(name);
        mesh.material = this.materials.muscle;
        continue;
      }

      seen.add(name);
      mesh.userData.structureId = record.structureId;
      this.meshById.set(record.structureId, mesh);
      this.idByMesh.set(mesh, record.structureId);
      this.occluders.push(mesh);
      this.highlight.register(mesh, record.surface);
    }

    const boneIds = new Set<string>();
    const boneIssues: string[] = [];
    let boneCount = 0;

    for (const mesh of collectMeshes(skeleton)) {
      triangleCount += countTriangles(mesh);
      boneCount += 1;
      const name = meshSourceName(mesh);
      const structureId = boneStructureId(name);

      if (boneIds.has(structureId)) {
        boneIssues.push(`duplicate-id: ${structureId}`);
      }

      boneIds.add(structureId);
      mesh.userData.structureId = structureId;
      this.bones.push(mesh);
      this.occluders.push(mesh);
      this.highlight.registerOccluder(mesh);
    }

    const missingMeshes = [...byMeshName.keys()].filter((name) => !seen.has(name));

    return {
      named,
      unmappedMeshes,
      missingMeshes,
      boneCount,
      boneIssues,
      triangleCount,
      bindingMs: performance.now() - started,
    };
  }

  private placeLights(bounds: Box3): void {
    this.lights = createStudioLights(this.frontSign);
    this.lights.group.position.copy(bounds.getCenter(new Vector3()));
    this.lights.fitShadow(bounds.getBoundingSphere(new Sphere()).radius);
    this.scene.add(this.lights.group);
  }

  private placeGround(): void {
    this.ground = new Mesh(new PlaneGeometry(8, 8), this.materials.ground);
    this.ground.name = 'contact-shadow';
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = 0;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
  }

  private applyDefaultPose(): { fovDeg: number; heightFill: number } | null {
    const bounds = this.frameBounds;
    const canvas = this.viewport.renderer.domElement;
    const width = canvas.clientWidth || this.viewport.resize().width;
    const height = canvas.clientHeight || this.viewport.resize().height;

    if (!bounds || height === 0) {
      return null;
    }

    const pose = frameStandingPose(bounds, width, height, this.frontSign);
    this.camera.fov = pose.fovDeg;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.position.set(pose.positionX, pose.positionY, pose.positionZ);
    this.controls.target.set(pose.targetX, pose.targetY, pose.targetZ);
    this.controls.minDistance = 0.2;
    this.controls.maxDistance = Math.max(pose.distance * 8, 4);
    this.camera.updateProjectionMatrix();
    this.controls.update();
    return pose;
  }

  private installEnvironment(): void {
    const generator = new PMREMGenerator(this.viewport.renderer);
    const room = new RoomEnvironment();
    this.envTarget = generator.fromScene(room, 0.04);
    this.scene.environment = this.envTarget.texture;
    room.dispose();
    generator.dispose();
  }

  private bindInput(): void {
    const canvas = this.viewport.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown, canvasPointerListener);
    canvas.addEventListener('pointermove', this.onPointerMove, canvasPointerListener);
    canvas.addEventListener('pointerup', this.onPointerUp, canvasPointerListener);
    canvas.addEventListener('pointercancel', this.onPointerCancel, canvasPointerListener);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('contextmenu', this.onContextMenu);
    canvas.addEventListener('wheel', this.onWheel, { capture: true, passive: true });
    window.addEventListener('keydown', this.onKeyDown);
    this.resizeObserver = new ResizeObserver(() => {
      this.requestFrame();
      const size = this.viewport.resize();
      this.camera.aspect = size.width / size.height;
      this.camera.updateProjectionMatrix();

      if (!this.userMoved) {
        this.applyDefaultPose();
      }
    });
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
  }

  private unbindInput(): void {
    const canvas = this.viewport.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown, canvasPointerListener);
    canvas.removeEventListener('pointermove', this.onPointerMove, canvasPointerListener);
    canvas.removeEventListener('pointerup', this.onPointerUp, canvasPointerListener);
    canvas.removeEventListener('pointercancel', this.onPointerCancel, canvasPointerListener);
    canvas.removeEventListener('pointerleave', this.onPointerLeave);
    canvas.removeEventListener('contextmenu', this.onContextMenu);
    canvas.removeEventListener('wheel', this.onWheel, canvasPointerListener);
    window.removeEventListener('keydown', this.onKeyDown);
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    const canvas = this.viewport.renderer.domElement;

    if (event.pointerType === 'touch') {
      claimTouchGesture(event);
      canvas.setPointerCapture(event.pointerId);
    }

    const join = this.gestures.pointerDown(toGesturePointer(event), event.target === canvas);

    if (!join.started) {
      return;
    }

    this.gestureCamera = {
      position: this.camera.position.clone(),
      target: this.controls.target.clone(),
    };
  };

  private readonly onPointerLeave = (): void => {
    this.dismissedHoverId = null;
    this.applyHover(null);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const motion = this.gestures.pointerMove(toGesturePointer(event));

    if (motion?.kind === 'rotate') {
      this.cancelFocusFlight('drag');
    } else if (motion?.kind === 'pinch') {
      this.cancelFocusFlight('pinch');
    }

    if (event.pointerType === 'touch') {
      claimTouchGesture(event);
      this.applyTouchMotion(motion);
      return;
    }

    if (event.buttons !== 0) {
      return;
    }

    this.hoverAt(event.clientX, event.clientY);
  };

  private readonly onWheel = (): void => {
    this.cancelFocusFlight('pinch');
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    this.releaseTouchPointer(event);
    const end = this.gestures.pointerUp(toGesturePointer(event));

    if (end) {
      this.finishGesture(end, event.pointerType);
    }
  };

  private readonly onPointerCancel = (event: PointerEvent): void => {
    this.releaseTouchPointer(event);
    const end = this.gestures.pointerCancel(toGesturePointer(event));

    if (end) {
      this.finishGesture(end, event.pointerType);
    }
  };

  private releaseTouchPointer(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      return;
    }

    claimTouchGesture(event);
    const canvas = this.viewport.renderer.domElement;

    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  }

  private applyTouchMotion(motion: GestureMotion | null): void {
    if (!motion) {
      return;
    }

    if (motion.kind === 'rotate') {
      const canvas = this.viewport.renderer.domElement;
      const { yawDeg, pitchDeg } = orbitDegreesFromPixels(motion.dx, motion.dy, canvas.clientHeight);

      if (yawDeg !== 0 || pitchDeg !== 0) {
        this.orbitBy(yawDeg, pitchDeg);
      }

      return;
    }

    this.dollyBy(motion.factor);
  }

  private finishGesture(end: GestureEnd, pointerType: string): void {
    const snapshot = this.gestureCamera;
    this.gestureCamera = null;
    const action = cameraActionForGesture(end.kind);

    if (action === 'select') {
      this.restoreGestureCamera(snapshot);
      this.selectAt(end.x, end.y);
      this.stepFocusFlight(performance.now());
      return;
    }

    if (action === 'restore') {
      this.restoreGestureCamera(snapshot);
      this.stepFocusFlight(performance.now());
      return;
    }

    if (pointerType !== 'touch') {
      this.userMoved = true;
      this.hoverAt(end.x, end.y);
    }
  }

  private restoreGestureCamera(snapshot: GestureCameraSnapshot | null): void {
    if (!snapshot) {
      return;
    }

    this.camera.position.copy(snapshot.position);
    this.controls.target.copy(snapshot.target);
    this.controls.update();
  }

  private readonly onContextMenu = (event: Event): void => {
    event.preventDefault();
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!orbitKeyAllowed(event)) {
      return;
    }

    switch (event.code) {
      case 'ArrowLeft':
        this.orbitBy(15, 0);
        break;
      case 'ArrowRight':
        this.orbitBy(-15, 0);
        break;
      case 'ArrowUp':
        this.orbitBy(0, 15);
        break;
      case 'ArrowDown':
        this.orbitBy(0, -15);
        break;
      case 'Equal':
      case 'NumpadAdd':
        this.dollyBy(0.85);
        break;
      case 'Minus':
      case 'NumpadSubtract':
        this.dollyBy(1.18);
        break;
      case 'Home':
      case 'Digit0':
      case 'Numpad0':
        this.resetCamera();
        break;
      case 'Escape':
        this.exitIsolate();
        this.applySelection(null);
        break;
      default:
        return;
    }

    event.preventDefault();
  };

  private hoverAt(clientX: number, clientY: number): void {
    const hit = this.pickStructure(clientX, clientY);

    // 取消后，指针离开该肌肉再进入时才恢复悬停色。
    if (hit !== null && hit === this.dismissedHoverId) {
      return;
    }

    this.dismissedHoverId = null;
    this.applyHover(hit);
  }

  /** 普通点选不改镜头。聚焦只走 `focusSelection`。 */
  private selectAt(clientX: number, clientY: number): void {
    const structureId = this.pickStructure(clientX, clientY);

    this.dismissedHoverId = null;
    if (structureId === null) {
      this.applyHover(null);
      return;
    }

    const removing = this.committedStructureIds.includes(structureId);
    if (removing) {
      this.dismissedHoverId = structureId;
    }
    this.applyHover(removing ? null : structureId);

    // 每次命中都交给页面切换，保留多选中的其他项。
    if (this.options.onSelect) {
      this.options.onSelect(structureId);
    } else {
      this.applySelection(removing ? null : structureId);
    }
  }

  private pickStructure(clientX: number, clientY: number): string | null {
    const hit = pickClosestObject(
      clientX,
      clientY,
      this.camera,
      this.viewport.renderer.domElement,
      this.occluders.filter((mesh) => mesh.visible),
      this.raycaster,
    );

    if (!hit || !(hit as Mesh).isMesh) {
      return null;
    }

    return catalogStructureIdFromHit(hit as Mesh, this.idByMesh);
  }

  private flushPendingStructure(): void {
    if (this.pendingHover !== undefined) {
      const structureId = this.pendingHover;
      this.pendingHover = undefined;
      this.applyHover(structureId);
    }

    if (this.pendingCommitted) {
      this.pendingCommitted = false;
      this.applyCommittedStructures();
    }

    if (this.pendingSelection !== undefined) {
      const structureId = this.pendingSelection;
      this.pendingSelection = undefined;
      this.applySelection(structureId);
    }

    if (this.pendingPreview) {
      this.pendingPreview = false;
      this.syncPreview();
    }

    if (this.pendingRegion) {
      this.pendingRegion = false;
      this.syncRegion();
    }

    if (this.pendingIsolate) {
      this.pendingIsolate = false;
      this.enterIsolate();
    }
  }

  private syncPreview(): void {
    if (!this.meshesBound) {
      this.pendingPreview = true;
      return;
    }

    this.highlight.setPreviewMeshes(this.previewMeshes());
  }

  private syncRegion(): void {
    if (!this.meshesBound) {
      this.pendingRegion = true;
      return;
    }

    this.highlight.setRegionMeshes(this.regionMeshes());
  }

  private previewMeshes(): Mesh[] {
    if (this.previewStructureId) {
      const mesh = this.meshById.get(this.previewStructureId);
      return mesh ? [mesh] : [];
    }

    if (this.previewRegion) {
      return this.meshesInRegion(this.previewRegion);
    }

    return [];
  }

  private regionMeshes(): Mesh[] {
    if (!this.committedRegion) {
      return [];
    }

    return this.meshesInRegion(this.committedRegion);
  }

  private meshesInRegion(region: PanelRegion): Mesh[] {
    const meshes: Mesh[] = [];

    for (const structureId of structureIdsForRegion(region)) {
      const mesh = this.meshById.get(structureId);

      if (mesh) {
        meshes.push(mesh);
      }
    }

    return meshes;
  }

  private applyHover(structureId: string | null): void {
    if (structureId === this.hoveredId) {
      return;
    }

    if (structureId !== null && !this.meshById.has(structureId)) {
      return;
    }

    this.hoveredId = structureId;
    this.highlight.setHovered(structureId ? (this.meshById.get(structureId) ?? null) : null);
    this.options.onHover?.(structureId);
  }

  private applySelection(structureId: string | null): void {
    const sameCommitted =
      structureId === this.selectedId && (structureId !== null || this.committedStructureIds.length === 0);

    if (sameCommitted) {
      return;
    }

    if (structureId !== null && !this.meshById.has(structureId)) {
      return;
    }

    this.selectedId = structureId;
    this.committedStructureIds = structureId ? [structureId] : [];
    this.syncIsolateToSelection();
    this.syncOcclusion();
    this.highlight.setSelected(structureId ? (this.meshById.get(structureId) ?? null) : null);
    this.options.onSelect?.(structureId);
  }

  /** 提交高亮，不回调 `onSelect`，避免和面板的选择状态来回翻转。 */
  private applyCommittedStructures(): void {
    const meshes: Mesh[] = [];
    const resolved: string[] = [];

    for (const structureId of this.committedStructureIds) {
      const mesh = this.meshById.get(structureId);

      if (!mesh) {
        continue;
      }

      meshes.push(mesh);
      resolved.push(structureId);
    }

    this.selectedId = resolved.length === 1 ? (resolved[0] ?? null) : null;
    this.syncIsolateToSelection();
    this.syncOcclusion();
    this.highlight.setSelectedMeshes(meshes);
  }

  private orbitBy(yawDeg: number, pitchDeg: number): void {
    this.cancelFocusFlight('drag');
    const offset = this.camera.position.clone().sub(this.controls.target);
    const spherical = new Spherical().setFromVector3(offset);
    spherical.theta -= (yawDeg * Math.PI) / 180;
    spherical.phi -= (pitchDeg * Math.PI) / 180;
    spherical.phi = Math.min(Math.PI - 0.05, Math.max(0.05, spherical.phi));
    spherical.makeSafe();
    offset.setFromSpherical(spherical);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.userMoved = true;
  }

  private dollyBy(factor: number): void {
    this.cancelFocusFlight('pinch');
    const offset = this.camera.position.clone().sub(this.controls.target);
    const distance = Math.min(this.controls.maxDistance, Math.max(this.controls.minDistance, offset.length() * factor));
    offset.setLength(distance);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.userMoved = true;
  }

  private readonly requestFrame = (): void => {
    if (!this.frameId && !this.disposed && this.meshesBound) {
      this.frameId = requestAnimationFrame(this.renderFrame);
    }
  };

  private readonly renderFrame = (): void => {
    if (this.disposed) {
      return;
    }

    this.frameId = 0;
    this.stepFocusFlight(performance.now());
    this.controls.update();
    this.refreshOcclusionIfCameraMoved();
    try {
      this.viewport.renderer.render(this.scene, this.camera);
    } catch (error) {
      this.options.onError?.(error instanceof Error ? error : new Error(String(error)));
      this.dispose();
      return;
    }
    this.firstFrame?.();
    this.firstFrame = undefined;
    if (this.focusFlight && !this.gestureCamera) this.requestFrame();
  };

  private selectedMeshes(): Mesh[] {
    const meshes: Mesh[] = [];

    for (const structureId of this.committedStructureIds) {
      const mesh = this.meshById.get(structureId);

      if (mesh) {
        meshes.push(mesh);
      }
    }

    return meshes;
  }

  private enterIsolate(): void {
    if (this.isolated || this.selectedMeshes().length === 0) {
      return;
    }

    this.isolateRecord = captureIsolateRecord(
      this.muscleMeshes,
      (mesh) => mesh.visible,
      this.highlight.getBackgroundOpacity(),
    );
    this.isolated = true;
    this.applyIsolateVisibility();
    this.highlight.setIsolated(true);
  }

  private exitIsolate(): void {
    if (!this.isolated && !this.isolateRecord) {
      return;
    }

    const opacity = this.isolateRecord?.opacity;

    if (this.isolateRecord) {
      for (const [mesh, visible] of this.isolateRecord.visibility) {
        mesh.visible = visible;
      }
    }

    this.isolateRecord = null;
    this.viewport.renderer.shadowMap.needsUpdate = true;
    this.isolated = false;
    this.syncOcclusion();
    this.highlight.setIsolated(false);

    if (opacity !== undefined) {
      this.highlight.setBackgroundOpacity(opacity);
    }
  }

  private syncIsolateToSelection(): void {
    if (!this.isolated) {
      return;
    }

    if (this.selectedMeshes().length === 0) {
      this.exitIsolate();
      return;
    }

    this.applyIsolateVisibility();
  }

  private applyIsolateVisibility(): void {
    const record = this.isolateRecord;

    if (!record) {
      return;
    }

    this.viewport.renderer.shadowMap.needsUpdate = true;
    const next = visibilityWhileIsolated(record, new Set(this.selectedMeshes()));

    for (const [mesh, visible] of next) {
      mesh.visible = visible;
    }
  }

  private syncOcclusion(): void {
    this.occlusionCamera.copy(this.camera.position);
    this.occlusionTarget.copy(this.controls.target);
    this.occlusionReady = true;

    if (this.isolated) {
      return;
    }

    for (const mesh of this.selectedMeshes()) {
      this.highlight.setMeshOcclusion(
        mesh,
        occlusionBetween(this.camera.position, mesh, this.bones, this.muscleMeshes, this.raycaster),
      );
    }
  }

  private refreshOcclusionIfCameraMoved(): void {
    if (this.committedStructureIds.length === 0 || this.isolated) {
      return;
    }

    const moved =
      !this.occlusionReady ||
      this.camera.position.distanceToSquared(this.occlusionCamera) > 1e-8 ||
      this.controls.target.distanceToSquared(this.occlusionTarget) > 1e-8;

    if (!moved) {
      return;
    }

    this.syncOcclusion();
    this.highlight.refreshAppearance();
  }

  private cancelFocusFlight(reason: 'drag' | 'pinch' | 'refocus' | 'reset' | 'tap'): void {
    if (focusFlightShouldCancel(reason)) {
      this.focusFlight = null;
    }
  }

  private stepFocusFlight(now: number): void {
    const flight = this.focusFlight;

    if (!flight || this.gestureCamera) {
      return;
    }

    const t = flight.duration <= 0 ? 1 : Math.min(1, (now - flight.started) / flight.duration);
    const eased = focusEase(t);
    this.camera.position.lerpVectors(flight.fromPosition, flight.toPosition, eased);
    this.controls.target.lerpVectors(flight.fromTarget, flight.toTarget, eased);

    if (t >= 1) {
      this.focusFlight = null;
    }

    this.controls.update();
  }
}

function collectMeshes(root: Object3D): Mesh[] {
  const meshes: Mesh[] = [];

  root.traverse((object) => {
    if ((object as Mesh).isMesh) {
      meshes.push(object as Mesh);
    }
  });

  return meshes;
}

function collectMaterials(meshes: readonly Mesh[]): Set<Material> {
  const materials = new Set<Material>();

  for (const mesh of meshes) {
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

    for (const material of list) {
      materials.add(material);
    }
  }

  return materials;
}

function disposeStaleMaterials(materials: Set<Material>, current: AnatomyMaterials): void {
  const kept = new Set<Material>([
    current.muscle,
    current.tendon,
    current.ligament,
    current.fascia,
    current.bone,
    current.hover,
    current.outline,
    current.reveal,
  ]);

  for (const material of materials) {
    if (!kept.has(material)) {
      material.dispose();
    }
  }
}

function countTriangles(mesh: Mesh): number {
  if (mesh.geometry.index) {
    return mesh.geometry.index.count / 3;
  }

  const position = mesh.geometry.getAttribute('position');
  return position ? position.count / 3 : 0;
}

async function readJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`无法读取 ${url}（${response.status}）`);
  }

  return (await response.json()) as unknown;
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function toGesturePointer(event: PointerEvent): GesturePointer {
  return {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    pointerType: event.pointerType,
  };
}

/** 触屏在捕获阶段拦住，避免 OrbitControls 把后续指针听进 document，和列表滚动抢事件。 */
function claimTouchGesture(event: PointerEvent): void {
  if (event.cancelable) {
    event.preventDefault();
  }

  event.stopImmediatePropagation();
}
