interface StructureLabelProps {
  text: string;
  left: number;
  top: number;
  flip: boolean;
  visible: boolean;
}

export function StructureLabel({ text, left, top, flip, visible }: StructureLabelProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      className={`atlas-structure-label${flip ? ' is-flip' : ''}`}
      style={{ left: `${left}px`, top: `${top}px` }}
      aria-live="polite"
    >
      {text}
    </div>
  );
}