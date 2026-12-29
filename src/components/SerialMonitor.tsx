import { Maximize2, Minimize2, RotateCcw, Send, Terminal, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getTranslations, type Language } from '../i18n';
import type { ConnectionStatus } from '../serial/webSerialClient';

interface SerialMonitorProps {
  language: Language;
  height: number;
  onToggleMaximize: () => void;
  isMaximized: boolean;
  logs: string;
  status: ConnectionStatus;
  statusDetail?: string;
  onSendLine: (line: string) => void;
  onSoftReset: () => void;
  onClear: () => void;
  onClose: () => void;
}

export function SerialMonitor({
  language,
  height,
  onToggleMaximize,
  isMaximized,
  logs,
  status,
  statusDetail,
  onSendLine,
  onSoftReset,
  onClear,
  onClose,
}: SerialMonitorProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isConnected = status === 'connected' || status === 'busy';
  const t = getTranslations(language).serialMonitor;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !isConnected) return;
    onSendLine(input);
    setInput('');
  };

  return (
    <section
      style={{ height: `${height}px` }}
      className="flex shrink-0 flex-col bg-[#111312] text-[#E5E7E4]"
    >
      <div className="flex h-8 shrink-0 items-center justify-between gap-2 overflow-hidden border-b border-[#222523] bg-[#171918] px-3">
        <div className="flex min-w-0 items-center gap-2">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-[#8A918C]" />
          <span className="shrink-0 font-mono text-[11px] font-semibold tracking-tight text-[#D4D8D4]">
            {t.title}
          </span>
          <span className="truncate font-mono text-[10px] text-[#8A918C]">
            · {statusDetail || (isConnected ? t.connected : t.disconnected)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onSoftReset}
            disabled={!isConnected}
            title={t.resetTitle}
            className="flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] text-[#9EA4A0] transition hover:bg-[#232624] hover:text-white disabled:opacity-35"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            title={t.clearTitle}
            className="flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] text-[#9EA4A0] transition hover:bg-[#232624] hover:text-white"
          >
            <Trash2 className="h-3 w-3" />
            <span>{t.clear}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMaximize}
            title={
              isMaximized
                ? language === 'en'
                  ? 'Restore height'
                  : 'Thu gọn chiều cao'
                : language === 'en'
                  ? 'Expand height'
                  : 'Mở rộng khung Serial'
            }
            className="rounded p-1 text-[#8A918C] transition hover:bg-[#232624] hover:text-white"
          >
            {isMaximized ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            title={t.closeTitle}
            className="rounded p-1 text-[#8A918C] transition hover:bg-[#232624] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#D8DDD9]">
        {logs || <span className="text-[#6B716D]">{t.emptyHint}</span>}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex h-9 shrink-0 items-center gap-2 border-t border-[#222523] bg-[#171918] px-3"
      >
        <span className="font-mono text-xs text-[#6B716D]">&gt;</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!isConnected}
          placeholder={isConnected ? t.inputPlaceholderConnected : t.inputPlaceholderDisconnected}
          className="flex-1 bg-transparent font-mono text-xs text-[#E5E7E4] placeholder:text-[#5E6460] focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!isConnected || !input.trim()}
          className="flex items-center gap-1 rounded border border-[#2F3330] bg-[#222523] px-2.5 py-1 font-mono text-[11px] font-medium text-[#E5E7E4] transition hover:bg-[#2D312E] disabled:opacity-35"
        >
          <Send className="h-3 w-3" />
          <span>{t.send}</span>
        </button>
      </form>
    </section>
  );
}
