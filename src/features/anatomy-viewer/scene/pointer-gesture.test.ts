import { describe, expect, it } from 'vitest';
import { isClickGesture } from './pointer-gesture';

describe('isClickGesture', () => {
  it('4 像素以内算点击，超过则算旋转', () => {
    expect(isClickGesture(0, false)).toBe(true);
    expect(isClickGesture(4, false)).toBe(true);
    expect(isClickGesture(4.1, false)).toBe(false);
    expect(isClickGesture(1, true)).toBe(false);
  });
});
