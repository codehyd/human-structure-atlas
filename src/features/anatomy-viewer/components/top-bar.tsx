interface TopBarProps {
  onReset: () => void;
}

export function TopBar({ onReset }: TopBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-atlas-border bg-atlas-surface px-4">
      <h1 className="m-0 text-base font-semibold">肌肉图谱</h1>
      <div className="flex gap-2">
        <button
          type="button"
          className="min-h-9 min-w-11 cursor-pointer rounded-lg border-0 bg-atlas-control px-3.5 font-[inherit] text-sm text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-atlas-accent"
          onClick={onReset}
        >
          重置视角
        </button>
        <button
          type="button"
          className="min-h-9 min-w-11 cursor-not-allowed rounded-lg border-0 bg-atlas-control px-3.5 font-[inherit] text-sm text-inherit opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-atlas-accent"
          disabled
          title="骨骼网格已加载并始终显示，本轮不可切换"
        >
          骨骼（常显）
        </button>
        <button
          type="button"
          className="min-h-9 min-w-11 cursor-not-allowed rounded-lg border-0 bg-atlas-control px-3.5 font-[inherit] text-sm text-inherit opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-atlas-accent"
          disabled
          title="本轮模型未分层，暂不可切换"
        >
          浅深层
        </button>
      </div>
    </header>
  );
}