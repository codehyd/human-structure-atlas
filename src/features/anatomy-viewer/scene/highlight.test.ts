import { BoxGeometry, Mesh } from 'three';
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

  it('选中保持描边，悬停另一片时不把两片都涂成悬停色', () => {
    const materials = createAnatomyMaterials();
    const selected = new Mesh(new BoxGeometry());
    const hovered = new Mesh(new BoxGeometry());
    const highlight = new HighlightController(materials);
    highlight.register(selected, 'muscle');
    highlight.register(hovered, 'muscle');

    highlight.setSelected(selected);
    highlight.setHovered(hovered);

    expect(hovered.material).toBe(materials.hover);
    expect(selected.material).toBe(materials.muscle);
    expect(selected.children.some((child) => child.name === 'selection-shell')).toBe(true);
    expect(hovered.children.some((child) => child.name === 'selection-shell')).toBe(false);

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

    highlight.setPreviewMeshes([]);

    expect(preview.material).toBe(materials.muscle);
    expect(selected.children.some((child) => child.name === 'selection-shell')).toBe(true);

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

    expect(chest.material).toBe(materials.muscle);
    expect(otherChest.material).toBe(materials.muscle);
    expect(chest.children.some((child) => child.name === 'selection-shell')).toBe(true);

    highlight.setSelected(null);

    expect(chest.material).toBe(materials.hover);
    expect(otherChest.material).toBe(materials.hover);

    highlight.dispose();
    chest.geometry.dispose();
    otherChest.geometry.dispose();
    shoulder.geometry.dispose();
    materials.dispose();
  });
});
