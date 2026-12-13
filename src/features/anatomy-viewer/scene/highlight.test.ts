import { BoxGeometry, Mesh, type MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { HighlightController } from './highlight';
import { createAnatomyMaterials } from './materials';

describe('HighlightController', () => {
  it('悬停只改命中的那一片', () => {
    const materials = createAnatomyMaterials();
    const left = new Mesh(new BoxGeometry());
    const right = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(left, 'muscle');
    highlight.register(right, 'muscle');

    highlight.setHovered(left);

    expect(left.material).toBe(materials.hover);
    expect(right.material).toBe(materials.muscle);

    highlight.setHovered(null);

    expect(left.material).toBe(materials.muscle);
    highlight.dispose();
    left.geometry.dispose();
    right.geometry.dispose();
    materials.dispose();
  });

  it('选中块保持高亮和穿透层，悬停另一片不再给它穿透层', () => {
    const materials = createAnatomyMaterials();
    const selected = new Mesh(new BoxGeometry());
    const hovered = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(selected, 'muscle');
    highlight.register(hovered, 'muscle');

    highlight.setSelected(selected);
    highlight.setHovered(hovered);

    expect(hovered.material).toBe(materials.hover);
    expect(selected.material).toBe(materials.hover);
    expect(selected.children.some((child) => child.name === 'selection-shell')).toBe(true);
    expect(revealOf(selected)?.material).toBe(materials.reveal);
    expect((revealOf(selected)?.material as MeshStandardMaterial).depthTest).toBe(false);
    expect(hovered.children.some((child) => child.name === 'selection-shell')).toBe(false);
    expect(revealOf(hovered)).toBeUndefined();

    highlight.dispose();
    selected.geometry.dispose();
    hovered.geometry.dispose();
    materials.dispose();
  });

  it('已选后再预览另一块，已选高亮仍在', () => {
    const materials = createAnatomyMaterials();
    const selected = new Mesh(new BoxGeometry());
    const preview = new Mesh(new BoxGeometry());
    const other = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(selected, 'muscle');
    highlight.register(preview, 'muscle');
    highlight.register(other, 'muscle');

    highlight.setSelected(selected);
    highlight.setPreviewMeshes([preview]);

    expect(preview.material).toBe(materials.hover);
    expect(materials.hover.color.equals(materials.reveal.color)).toBe(true);
    expect(materials.hover.color.equals(materials.outline.color)).toBe(true);
    expect(materials.hover.isMeshStandardMaterial).toBe(true);
    expect(materials.reveal.isMeshStandardMaterial).toBe(true);
    expect(materials.reveal.roughness).toBe(materials.hover.roughness);
    expect(selected.material).toBe(materials.hover);
    expect(other.material).toBe(materials.muscle);
    expect(selected.children.some((child) => child.name === 'selection-shell')).toBe(true);
    expect(revealOf(selected)?.material).toBe(materials.reveal);
    expect((revealOf(selected)?.material as MeshStandardMaterial).depthTest).toBe(false);
    expect(revealOf(preview)).toBeUndefined();
    expect(preview.children.some((child) => child.name === 'selection-shell')).toBe(false);

    highlight.setPreviewMeshes([]);

    expect(preview.material).toBe(materials.muscle);
    expect(revealOf(preview)).toBeUndefined();
    expect(selected.material).toBe(materials.hover);
    expect(selected.children.some((child) => child.name === 'selection-shell')).toBe(true);
    expect(revealOf(selected)?.material).toBe(materials.reveal);

    highlight.dispose();
    selected.geometry.dispose();
    preview.geometry.dispose();
    other.geometry.dispose();
    materials.dispose();
  });

  it('悬停的就是已选项时保持统一高亮，不叠第二套预览', () => {
    const materials = createAnatomyMaterials();
    const selected = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(selected, 'muscle');

    highlight.setSelected(selected);
    highlight.setHovered(selected);
    highlight.setPreviewMeshes([selected]);

    expect(selected.material).toBe(materials.hover);
    expect(selected.children.filter((child) => child.name === 'selection-shell')).toHaveLength(1);
    expect(selected.children.filter((child) => child.name === 'selection-reveal')).toHaveLength(1);

    highlight.dispose();
    selected.geometry.dispose();
    materials.dispose();
  });

  it('未选中单块时区域肌肉保持高亮，选中后只留这一块的描边', () => {
    const materials = createAnatomyMaterials();
    const chest = new Mesh(new BoxGeometry());
    const otherChest = new Mesh(new BoxGeometry());
    const shoulder = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(chest, 'muscle');
    highlight.register(otherChest, 'muscle');
    highlight.register(shoulder, 'muscle');

    highlight.setRegionMeshes([chest, otherChest]);

    expect(chest.material).toBe(materials.hover);
    expect(otherChest.material).toBe(materials.hover);
    expect(shoulder.material).toBe(materials.muscle);

    highlight.setSelected(chest);

    expect(chest.material).toBe(materials.hover);
    expect(otherChest.material).toBe(materials.muscle);
    expect(chest.children.some((child) => child.name === 'selection-shell')).toBe(true);
    expect(revealOf(chest)?.material).toBe(materials.reveal);

    highlight.setSelected(null);

    expect(chest.material).toBe(materials.hover);
    expect(otherChest.material).toBe(materials.hover);
    expect(revealOf(chest)).toBeUndefined();

    highlight.dispose();
    chest.geometry.dispose();
    otherChest.geometry.dispose();
    shoulder.geometry.dispose();
    materials.dispose();
  });

  it('一次提交两块都保持高亮和穿透层，清空后回到基底材质', () => {
    const materials = createAnatomyMaterials();
    const clavicular = new Mesh(new BoxGeometry());
    const sternocostal = new Mesh(new BoxGeometry());
    const other = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(clavicular, 'muscle');
    highlight.register(sternocostal, 'muscle');
    highlight.register(other, 'muscle');

    highlight.setSelectedMeshes([clavicular, sternocostal]);

    expect(clavicular.material).toBe(materials.hover);
    expect(sternocostal.material).toBe(materials.hover);
    expect(other.material).toBe(materials.muscle);
    expect((revealOf(clavicular)?.material as MeshStandardMaterial).depthTest).toBe(false);
    expect((revealOf(sternocostal)?.material as MeshStandardMaterial).depthWrite).toBe(false);
    expect(revealOf(other)).toBeUndefined();

    highlight.setSelectedMeshes([]);

    expect(clavicular.material).toBe(materials.muscle);
    expect(sternocostal.material).toBe(materials.muscle);
    expect(revealOf(clavicular)).toBeUndefined();
    expect(revealOf(sternocostal)).toBeUndefined();

    highlight.dispose();
    clavicular.geometry.dispose();
    sternocostal.geometry.dispose();
    other.geometry.dispose();
    materials.dispose();
  });

  it('选中后其他肌肉默认不透明，实为不透明，透约 8%，骨骼不参与', () => {
    const materials = createAnatomyMaterials();
    const selected = new Mesh(new BoxGeometry());
    const other = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(selected, 'muscle');
    highlight.register(other, 'tendon');

    highlight.setSelected(selected);
    expect(materials.muscle.opacity).toBe(1);
    expect(materials.muscle.transparent).toBe(false);
    highlight.setSelected(null);
    highlight.setBackgroundOpacity(0.08);
    expect(materials.muscle.opacity).toBe(1);

    highlight.setSelected(selected);

    expect(materials.muscle.opacity).toBeCloseTo(0.08);
    expect(materials.muscle.transparent).toBe(true);
    expect(materials.tendon.opacity).toBeCloseTo(0.08);
    expect(materials.bone.opacity).toBe(1);
    expect(materials.bone.transparent).toBe(false);
    expect(materials.hover.opacity).toBe(1);
    expect(selected.material).toBe(materials.hover);

    highlight.setBackgroundOpacity(1);

    expect(materials.muscle.opacity).toBe(1);
    expect(materials.muscle.transparent).toBe(false);
    expect(materials.bone.opacity).toBe(1);

    highlight.setBackgroundOpacity(0.5);
    highlight.setSelected(null);

    expect(materials.muscle.opacity).toBe(1);
    expect(highlight.getBackgroundOpacity()).toBeCloseTo(0.5);

    highlight.dispose();
    selected.geometry.dispose();
    other.geometry.dispose();
    materials.dispose();
  });

  it('肌肉挡住时保留位置提示，变透后撤掉，只留受光表面和描边', () => {
    const materials = createAnatomyMaterials();
    const deep = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(deep, 'muscle');
    highlight.setMeshOcclusion(deep, { bone: false, muscle: true });

    highlight.setSelected(deep);

    expect(revealOf(deep)?.material).toBe(materials.reveal);
    expect(highlight.getPositionHint()).toBe('xray');

    highlight.setBackgroundOpacity(0.08);

    expect(revealOf(deep)).toBeUndefined();
    expect(deep.material).toBe(materials.hover);
    expect(deep.children.some((child) => child.name === 'selection-shell')).toBe(true);
    expect(highlight.getPositionHint()).toBe('lit');

    highlight.dispose();
    deep.geometry.dispose();
    materials.dispose();
  });

  it('只剩骨骼挡住时位置提示保留', () => {
    const materials = createAnatomyMaterials();
    const deep = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(deep, 'muscle');
    highlight.setMeshOcclusion(deep, { bone: true, muscle: false });
    highlight.setBackgroundOpacity(0.08);
    highlight.setSelected(deep);

    expect(revealOf(deep)?.material).toBe(materials.reveal);
    expect((revealOf(deep)?.material as MeshStandardMaterial).depthTest).toBe(false);
    expect(highlight.getPositionHint()).toBe('xray');

    highlight.dispose();
    deep.geometry.dispose();
    materials.dispose();
  });

  it('没有挡住时不叠位置提示', () => {
    const materials = createAnatomyMaterials();
    const surface = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(surface, 'muscle');
    highlight.setMeshOcclusion(surface, { bone: false, muscle: false });
    highlight.setSelected(surface);

    expect(revealOf(surface)).toBeUndefined();
    expect(surface.material).toBe(materials.hover);
    expect(surface.children.some((child) => child.name === 'selection-shell')).toBe(true);
    expect(highlight.getPositionHint()).toBe('lit');

    highlight.dispose();
    surface.geometry.dispose();
    materials.dispose();
  });

  it('独立查看不叠穿透提示', () => {
    const materials = createAnatomyMaterials();
    const deep = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(deep, 'muscle');
    highlight.setMeshOcclusion(deep, { bone: true, muscle: true });
    highlight.setSelected(deep);
    highlight.setIsolated(true);

    expect(revealOf(deep)).toBeUndefined();
    expect(deep.material).toBe(materials.hover);
    expect(deep.children.some((child) => child.name === 'selection-shell')).toBe(true);
    expect(materials.muscle.opacity).toBe(1);
    expect(highlight.getPositionHint()).toBe('lit');

    highlight.dispose();
    deep.geometry.dispose();
    materials.dispose();
  });
});

function revealOf(mesh: Mesh): Mesh | undefined {
  return mesh.children.find((child) => child.name === 'selection-reveal') as Mesh | undefined;
}
