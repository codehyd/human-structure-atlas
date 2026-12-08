import clsx from 'clsx';
import type { RefObject } from 'react';

interface TopBarProps {
  compact: boolean;
  muscleListOpen: boolean;
  muscleListToggleRef?: RefObject<HTMLButtonElement | null>;
  onReset: () => void;
  onToggleMuscleList: () => void;
}

export function TopBar({
  compact,
  muscleListOpen,
  muscleListToggleRef,
  onReset,
  onToggleMuscleList,
}: TopBarProps) {
  const actionClass =
    'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-atlas-control px-3.5 font-[inherit] text-sm text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-atlas-accent';

  return (
    <header
      className={clsx(
        'flex shrink-0 items-center justify-between gap-3 border-b border-atlas-border bg-atlas-surface',
        'pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]',
        compact
          ? 'min-h-[52px] border-b border-atlas-border py-1.5 pt-[max(0.375rem,env(safe-area-inset-top))]'
          : 'h-12 border-0 bg-transparent',
      )}
    >
      <h1 className="m-0 min-w-0 truncate text-base font-semibold">肌肉图谱</h1>
      <div className="flex shrink-0 gap-2">
        {compact ? (
          <button
            ref={muscleListToggleRef}
            type="button"
            className={actionClass}
            aria-expanded={muscleListOpen}
            aria-controls="muscle-list-panel"
            onClick={onToggleMuscleList}
          >
            肌肉列表
          </button>
        ) : null}
        {compact ? (
          <button type="button" className={actionClass} onClick={onReset}>
            重置视角
          </button>
        ) : null}
      </div>
    </header>
  );
}