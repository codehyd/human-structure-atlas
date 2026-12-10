import { BoxGeometry, Mesh, type MeshBasicMaterial } from 'three';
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
    expect((revealOf(selected)?.material as MeshBasicMaterial).depthTest).toBe(false);
    expect(hovered.children.some((child) => child.name === 'selection-shell')).toBe(false);
    expect(revealOf(hovered)).toBeUndefined();

    highlight.dispose();
    selected.geometry.dispose();
    hovered.geometry.dispose();
    materials.dispose();
  });

  it('预览只亮指定的几片，并让开选中描边；清空后描边回来', () => {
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
    expect(selected.material).toBe(materials.muscle);
    expect(other.material).toBe(materials.muscle);
    expect(selected.children.some((child) => child.name === 'selection-shell')).toBe(false);
    expect(revealOf(selected)).toBeUndefined();
    expect(revealOf(preview)?.material).toBe(materials.reveal);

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
    expect((revealOf(clavicular)?.material as MeshBasicMaterial).depthTest).toBe(false);
    expect((revealOf(sternocostal)?.material as MeshBasicMaterial).depthWrite).toBe(false);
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
});

function revealOf(mesh: Mesh): Mesh | undefined {
  return mesh.children.find((child) => child.name === 'selection-reveal') as Mesh | undefined;
}
