interface ViewportControlsIslandProps {
  onReset: () => void;
}

export function ViewportControlsIsland({ onReset }: ViewportControlsIslandProps) {
  const buttonClass = [
    'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border-0',
    'bg-atlas-control/90 px-3 text-sm text-inherit backdrop-blur-sm',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-atlas-accent',
  ].join(' ');

  return (
    <div
      className={[
        'absolute z-10 flex flex-wrap gap-2 rounded-xl border border-atlas-border',
        'bg-atlas-surface/92 p-2 shadow-lg backdrop-blur-sm',
        'right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))]',
        'max-w-[calc(100%-1.5rem)]',
      ].join(' ')}
      role="toolbar"
      aria-label="视角与图层"
    >
      <button type="button" className={buttonClass} onClick={onReset}>
        重置视角
      </button>
      <button
        type="button"
        className={`${buttonClass} cursor-not-allowed opacity-55`}
        disabled
        title="骨骼网格已加载并始终显示，本轮不可切换"
      >
        骨骼（常显）
      </button>
      <button
        type="button"
        className={`${buttonClass} cursor-not-allowed opacity-55`}
        disabled
        title="本轮模型未分层，暂不可切换"
      >
        浅深层
      </button>
    </div>
  );
}