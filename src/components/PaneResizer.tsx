import { useRef } from 'react';

interface PaneResizerProps {
  direction: 'horizontal' | 'vertical';
  onDelta: (deltaPx: number) => void;
  onReset?: () => void;
  title?: string;
  dark?: boolean;
}

/**
 * Precision 1px-visual / 7px-hit-target IDE pane splitter with pointer capture.
 * - direction="horizontal": vertical divider resizing left/right columns (col-resize)
 * - direction="vertical": horizontal divider resizing top/bottom rows (row-resize)
 */
export function PaneResizer({
  direction,
  onDelta,
  onReset,
  title,
  dark = false,
}: PaneResizerProps) {
  const lastPosRef = useRef<number | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    lastPosRef.current = direction === 'horizontal' ? e.clientX : e.clientY;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lastPosRef.current === null) return;
    const cur = direction === 'horizontal' ? e.clientX : e.clientY;
    const delta = cur - lastPosRef.current;
    if (delta !== 0) {
      lastPosRef.current = cur;
      onDelta(delta);
    }
  };

  const stopDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lastPosRef.current === null) return;
    lastPosRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  };

  if (direction === 'horizontal') {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        title={title}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onDoubleClick={onReset}
        className="group relative z-20 hidden w-1.5 shrink-0 cursor-col-resize items-center justify-center bg-transparent select-none lg:flex"
      >
        <div
          className={`h-full w-px transition-colors group-hover:w-[3px] group-hover:bg-[#0F766E] group-active:w-[3px] group-active:bg-[#0F766E] ${
            dark ? 'bg-[#262927]' : 'bg-[#E2E5E0]'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      title={title}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onDoubleClick={onReset}
      className="group relative z-20 flex h-1.5 w-full shrink-0 cursor-row-resize items-center justify-center bg-[#171918] select-none"
    >
      <div className="h-px w-full bg-[#2A2E2B] transition-colors group-hover:h-[3px] group-hover:bg-[#0F766E] group-active:h-[3px] group-active:bg-[#0F766E]" />
    </div>
  );
}
