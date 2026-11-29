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
});
