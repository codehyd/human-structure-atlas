interface TopBarProps {
  onReset: () => void;
}

export function TopBar({ onReset }: TopBarProps) {
  return (
    <header className="atlas-top-bar">
      <h1 className="atlas-title">肌肉图谱</h1>
      <div className="atlas-top-actions">
        <button type="button" className="atlas-btn" onClick={onReset}>
          重置视角
        </button>
        <button
          type="button"
          className="atlas-btn atlas-btn-muted"
          disabled
          title="骨骼网格已加载并始终显示，本轮不可切换"
        >
          骨骼（常显）
        </button>
        <button type="button" className="atlas-btn atlas-btn-muted" disabled title="本轮模型未分层，暂不可切换">
          浅深层
        </button>
      </div>
    </header>
  );
}