import { Download, Maximize2, Minimize2, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import { extractWiringConnections, type ConnectedModule } from '../wiring/extractConnections';

interface WiringPanelProps {
  language: Language;
  board: BoardConfig;
  projectName: string;
  workspaceState: Record<string, unknown>;
  onCloseMobile?: () => void;
}

function sortMcuPins(pins: string[]): string[] {
  const rank = (p: string) => {
    if (p === '3.3V' || p === '5V' || p === 'VCC') return 0;
    if (p === 'GND') return 999;
    return 10;
  };
  return [...pins].sort((a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    return a.localeCompare(b, undefined, { numeric: true });
  });
}

function pinDotColor(pin: string): string {
  if (pin === '3.3V' || pin === '5V' || pin === 'VCC') return '#DC2626';
  if (pin === 'GND') return '#334155';
  return '#0F766E';
}

interface SchematicSvgProps {
  board: BoardConfig;
  modules: ConnectedModule[];
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

function SchematicSvg({ board, modules, hoveredId, onHover, svgRef }: SchematicSvgProps) {
  const layout = useMemo(() => {
    const uniquePins = new Set<string>();
    for (const m of modules) {
      for (const w of m.wires) {
        uniquePins.add(w.mcuPin);
      }
    }
    const mcuPins = sortMcuPins(Array.from(uniquePins));

    const mcuX = 16;
    const mcuW = 158;
    const mcuTop = 20;
    const mcuHeaderH = 42;
    const mcuRowH = 24;
    const mcuH = mcuHeaderH + Math.max(1, mcuPins.length) * mcuRowH + 12;

    const mcuPinY = new Map<string, number>();
    mcuPins.forEach((pin, idx) => {
      mcuPinY.set(pin, mcuTop + mcuHeaderH + idx * mcuRowH + 12);
    });

    const modX = 274;
    const modW = 178;
    let curY = 20;
    const modHeaderH = 26;
    const modRowH = 21;

    const modBoxes = modules.map((mod) => {
      const y = curY;
      const h = modHeaderH + mod.wires.length * modRowH + 8;
      const wireCoords = mod.wires.map((w, idx) => ({
        wire: w,
        modPinY: y + modHeaderH + idx * modRowH + 11,
        mcuPinY: mcuPinY.get(w.mcuPin) ?? mcuTop + mcuHeaderH + 12,
      }));
      curY += h + 14;
      return { mod, y, h, wireCoords };
    });

    const totalH = Math.max(mcuTop + mcuH + 20, curY + 10, 210);
    return {
      mcuX,
      mcuW,
      mcuTop,
      mcuH,
      mcuHeaderH,
      mcuPins,
      mcuPinY,
      modX,
      modW,
      modBoxes,
      totalH,
    };
  }, [modules]);

  let wireCounter = 0;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 468 ${layout.totalH}`}
      className="h-auto w-full select-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="0" y="0" width="468" height={layout.totalH} fill="#FAFBFA" />

      {/* Subtle dot grid */}
      <defs>
        <pattern id="smlab-wiring-grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.8" fill="#DCDFD9" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="468" height={layout.totalH} fill="url(#smlab-wiring-grid)" />

      {/* Jumper Wires (drawn beneath pin pads for crisp schematic look) */}
      {layout.modBoxes.map(({ mod, wireCoords }) => {
        const isDimmed = hoveredId !== null && hoveredId !== mod.id;
        const isHighlighted = hoveredId === mod.id;

        return (
          <g key={`wires-${mod.id}`} opacity={isDimmed ? 0.16 : 1}>
            {wireCoords.map(({ wire, modPinY, mcuPinY }, idx) => {
              const x1 = layout.mcuX + layout.mcuW;
              const y1 = mcuPinY;
              const x2 = layout.modX;
              const y2 = modPinY;
              const laneOffset = ((wireCounter++) % 6) * 7;
              const c1x = x1 + 30 + laneOffset;
              const c2x = x2 - 30 - laneOffset;

              return (
                <path
                  key={`${mod.id}-w-${idx}`}
                  d={`M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={wire.color}
                  strokeWidth={isHighlighted ? 2.4 : 1.65}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        );
      })}

      {/* Left: Microcontroller Board Package */}
      <g>
        <rect
          x={layout.mcuX}
          y={layout.mcuTop}
          width={layout.mcuW}
          height={layout.mcuH}
          rx="6"
          fill="#141615"
          stroke="#2C302E"
          strokeWidth="1.2"
        />
        <rect
          x={layout.mcuX}
          y={layout.mcuTop}
          width={layout.mcuW}
          height={layout.mcuHeaderH}
          rx="6"
          fill="#1D201E"
        />
        <line
          x1={layout.mcuX}
          y1={layout.mcuTop + layout.mcuHeaderH}
          x2={layout.mcuX + layout.mcuW}
          y2={layout.mcuTop + layout.mcuHeaderH}
          stroke="#2E3330"
          strokeWidth="1"
        />
        <text
          x={layout.mcuX + 12}
          y={layout.mcuTop + 18}
          fill="#FFFFFF"
          fontSize="11.5"
          fontWeight="600"
          fontFamily="IBM Plex Sans, sans-serif"
        >
          {board.shortName}
        </text>
        <text
          x={layout.mcuX + 12}
          y={layout.mcuTop + 33}
          fill="#9EA4A0"
          fontSize="9.5"
          fontFamily="JetBrains Mono, monospace"
        >
          {board.chipFamily}
        </text>

        {layout.mcuPins.map((pin) => {
          const py = layout.mcuPinY.get(pin) ?? 0;
          const padColor = pinDotColor(pin);
          return (
            <g key={`mcu-pin-${pin}`}>
              <text
                x={layout.mcuX + layout.mcuW - 14}
                y={py + 3.5}
                textAnchor="end"
                fill="#E5E7E4"
                fontSize="10.5"
                fontWeight="500"
                fontFamily="JetBrains Mono, monospace"
              >
                {pin}
              </text>
              <circle
                cx={layout.mcuX + layout.mcuW}
                cy={py}
                r="4"
                fill={padColor}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
            </g>
          );
        })}
      </g>

      {/* Right: Connected Peripheral Module Cards */}
      {layout.modBoxes.map(({ mod, y, h, wireCoords }) => {
        const isHighlighted = hoveredId === mod.id;
        const isDimmed = hoveredId !== null && hoveredId !== mod.id;

        return (
          <g
            key={`box-${mod.id}`}
            opacity={isDimmed ? 0.45 : 1}
            onMouseEnter={() => onHover(mod.id)}
            onMouseLeave={() => onHover(null)}
            className="cursor-pointer"
          >
            <rect
              x={layout.modX}
              y={y}
              width={layout.modW}
              height={h}
              rx="6"
              fill="#FFFFFF"
              stroke={isHighlighted ? '#0F766E' : '#CFD4CC'}
              strokeWidth={isHighlighted ? '1.6' : '1'}
            />
            <rect
              x={layout.modX + 0.5}
              y={y + 0.5}
              width={layout.modW - 1}
              height="25"
              rx="5.5"
              fill={isHighlighted ? '#F1FAF4' : '#F5F6F4'}
            />
            <line
              x1={layout.modX}
              y1={y + 26}
              x2={layout.modX + layout.modW}
              y2={y + 26}
              stroke="#E2E5E0"
              strokeWidth="1"
            />
            <text
              x={layout.modX + 10}
              y={y + 16.5}
              fill="#141615"
              fontSize="10.5"
              fontWeight="600"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {mod.title.length > 23 ? `${mod.title.slice(0, 22)}…` : mod.title}
            </text>

            {wireCoords.map(({ wire, modPinY }, idx) => (
              <g key={`${mod.id}-pin-${idx}`}>
                <circle
                  cx={layout.modX}
                  cy={modPinY}
                  r="3.8"
                  fill={wire.color}
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
                <text
                  x={layout.modX + 11}
                  y={modPinY + 3.5}
                  fill="#2F3331"
                  fontSize="10"
                  fontWeight="500"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {wire.modulePin}
                </text>
                <text
                  x={layout.modX + layout.modW - 8}
                  y={modPinY + 3.5}
                  textAnchor="end"
                  fill="#6B726E"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  → {wire.mcuPin}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

export function WiringPanel({
  language,
  board,
  projectName,
  workspaceState,
  onCloseMobile,
}: WiringPanelProps) {
  const isEn = language === 'en';
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const modules = useMemo(
    () => extractWiringConnections(workspaceState, board, language),
    [workspaceState, board, language],
  );

  const handleDownloadSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const raw = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'circuit'}-wiring.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderContent = (isModal: boolean) => (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Header */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#E2E5E0] bg-[#FAFBF9] px-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#141615]">
            {isEn ? 'Circuit Wiring Diagram' : 'Sơ đồ đấu nối mạch'}
          </span>
          <span className="rounded border border-[#E2E5E0] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5C615E]">
            {modules.length} {isEn ? 'modules' : 'linh kiện'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {modules.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadSvg}
              title={isEn ? 'Download SVG Wiring Diagram' : 'Tải sơ đồ mạch (.svg)'}
              className="flex items-center gap-1 rounded px-2 py-1 font-mono text-xs font-medium text-[#4A4F4C] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>.svg</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded(!isModal)}
            title={isModal ? (isEn ? 'Exit fullscreen' : 'Thu nhỏ') : isEn ? 'Expand diagram' : 'Phóng to sơ đồ'}
            className="rounded p-1 text-[#4A4F4C] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
          >
            {isModal ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          {onCloseMobile && !isModal && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded p-1 text-[#4A4F4C] hover:bg-[#EEF0EC] lg:hidden"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {modules.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <p className="text-xs font-medium text-[#141615]">
            {isEn ? 'No hardware blocks in workspace yet' : 'Chưa có khối phần cứng nào trên vùng làm việc'}
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#5C615E]">
            {isEn
              ? 'Drag any LED, Sensor, Servo, OLED, or LCD block onto the canvas — the wiring schematic and pin table will generate automatically.'
              : 'Hãy kéo bất kỳ khối LED, Cảm biến, Servo, OLED hoặc LCD nào vào vùng lập trình — sơ đồ nối dây và bảng chân cắm sẽ tự động vẽ theo thời gian thực.'}
          </p>
        </div>
      ) : (
        <div className={`min-h-0 flex-1 overflow-y-auto ${isModal ? 'grid gap-0 lg:grid-cols-5' : 'space-y-0'}`}>
          {/* SVG Diagram */}
          <div className={`border-b border-[#E2E5E0] bg-[#FAFBFA] p-2.5 ${isModal ? 'lg:col-span-3 lg:border-r lg:border-b-0' : ''}`}>
            <SchematicSvg
              board={board}
              modules={modules}
              hoveredId={hoveredId}
              onHover={setHoveredId}
              svgRef={isModal ? undefined : svgRef}
            />

            {/* Legend */}
            <div className="mt-2 flex flex-wrap items-center gap-3 px-1 font-mono text-[10px] text-[#5C615E]">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> VCC (3.3V / 5V)
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#334155]" /> GND
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#0284C7]" /> SDA
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#7C3AED]" /> SCL
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#0F766E]" /> {isEn ? 'Signal' : 'Tín hiệu'}
              </span>
            </div>
          </div>

          {/* Pin-by-Pin Checklist Table */}
          <div className={`divide-y divide-[#ECEEE9] ${isModal ? 'lg:col-span-2 lg:overflow-y-auto' : ''}`}>
            <div className="bg-[#FAFBF9] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#5C615E]">
              {isEn ? 'Pin-by-Pin Wiring Checklist' : 'Bảng kiểm tra đấu dây chi tiết'}
            </div>

            {modules.map((mod) => (
              <div
                key={`table-${mod.id}`}
                onMouseEnter={() => setHoveredId(mod.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`px-3 py-2.5 text-xs transition ${
                  hoveredId === mod.id ? 'bg-[#F1FAF4]/60' : 'bg-white hover:bg-[#FAFBF9]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#141615]">{mod.title}</span>
                  <span className="font-mono text-[10px] text-[#5C615E]">{mod.supply}</span>
                </div>

                <div className="mt-1.5 grid grid-cols-2 gap-1">
                  {mod.wires.map((w, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded border border-[#ECEEE9] bg-[#FAFBF9] px-2 py-1 font-mono text-[11px]"
                    >
                      <span className="flex items-center gap-1.5 text-[#2F3331]">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: w.color }}
                        />
                        {w.modulePin}
                      </span>
                      <span className="font-semibold text-[#141615]">{w.mcuPin}</span>
                    </div>
                  ))}
                </div>

                <p className="mt-1.5 text-[11px] leading-relaxed text-[#5C615E]">{mod.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="flex h-full w-full flex-col border-l border-[#E2E5E0] bg-white">
        {renderContent(false)}
      </aside>

      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/50 p-4">
          <div className="flex h-[88vh] w-full max-w-5xl overflow-hidden rounded-lg border border-[#D8DCD6] bg-white">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
