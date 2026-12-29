import { useRef } from 'react';

interface PaneResizerProps {
  direction: 'horizontal' | 'vertical';
  onDelta: (deltaPx: number) => void;
  onReset?: () => void;
  title?: string;
  dark?: boolean;
  className?: string;
}

/**
 * Precision 1px-visual / 8px-hit-target IDE pane splitter with visible grip pill & pointer capture.
 * - direction="horizontal": vertical divider resizing left/right columns (col-resize)
 * - direction="vertical": horizontal divider resizing top/bottom rows (row-resize)
 */
export function PaneResizer({
  direction,
  onDelta,
  onReset,
  title,
  dark = false,
  className = 'flex',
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
        className={`group relative z-20 w-2 shrink-0 touch-none cursor-col-resize items-center justify-center bg-transparent select-none ${className}`}
      >
        <div
          className={`h-full w-px transition-colors group-hover:w-[2px] group-hover:bg-[#0F766E] group-active:w-[2px] group-active:bg-[#0F766E] ${
            dark ? 'bg-[#262927]' : 'bg-[#DDE1DB]'
          }`}
        />
        <div
          className={`pointer-events-none absolute h-7 w-1 rounded-full border transition-colors group-hover:border-[#0F766E] group-hover:bg-[#0F766E] group-active:border-[#0F766E] group-active:bg-[#0F766E] ${
            dark
              ? 'border-[#343835] bg-[#252826]'
              : 'border-[#CFD5CD] bg-[#E8EBE6]'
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
      className={`group relative z-20 h-2 w-full shrink-0 touch-none cursor-row-resize items-center justify-center select-none ${
        dark ? 'bg-[#171918]' : 'bg-[#F5F6F4]'
      } ${className}`}
    >
      <div
        className={`h-px w-full transition-colors group-hover:h-[2px] group-hover:bg-[#0F766E] group-active:h-[2px] group-active:bg-[#0F766E] ${
          dark ? 'bg-[#2A2E2B]' : 'bg-[#DDE1DB]'
        }`}
      />
      <div
        className={`pointer-events-none absolute h-1 w-8 rounded-full border transition-colors group-hover:border-[#0F766E] group-hover:bg-[#0F766E] group-active:border-[#0F766E] group-active:bg-[#0F766E] ${
          dark
            ? 'border-[#3A3F3B] bg-[#2A2E2B]'
            : 'border-[#CFD5CD] bg-[#E8EBE6]'
        }`}
      />
    </div>
  );
}
