import { isNativeDialogOpen } from '../native-dialog';

function isTypingTarget(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
    return false;
  }

  return target.closest('input, textarea, select, [contenteditable="true"]') !== null;
}

/** 场景层方向键旋转；UI 在 keydown 里 preventDefault 后应跳过 orbit。 */
export function orbitKeyAllowed(event: KeyboardEvent): boolean {
  if (isNativeDialogOpen()) {
    return false;
  }

  if (event.defaultPrevented) {
    return false;
  }

  if (isTypingTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) {
    return false;
  }

  return true;
}