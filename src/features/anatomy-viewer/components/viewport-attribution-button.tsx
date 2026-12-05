import type { RefObject } from 'react';

interface ViewportAttributionButtonProps {
  buttonRef?: RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
}

export function ViewportAttributionButton({ buttonRef, onOpen }: ViewportAttributionButtonProps) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className={[
        'absolute z-10 min-h-11 min-w-11 cursor-pointer rounded-lg border-0',
        'bg-atlas-control/90 px-3 text-sm text-inherit backdrop-blur-sm',
        'left-[max(0.5rem,env(safe-area-inset-left))] bottom-[max(0.5rem,env(safe-area-inset-bottom))]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-atlas-accent',
      ].join(' ')}
      aria-label="模型署名"
      onClick={onOpen}
    >
      署名
    </button>
  );
}