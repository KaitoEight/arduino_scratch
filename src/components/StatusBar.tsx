import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import type { ConnectionStatus } from '../serial/webSerialClient';

interface StatusBarProps {
  language: Language;
  board: BoardConfig;
  connectionStatus: ConnectionStatus;
  connectionDetail?: string;
  lineCount: number;
}

export function StatusBar({
  language,
  board,
  connectionStatus,
  connectionDetail,
  lineCount,
}: StatusBarProps) {
  const isConnected = connectionStatus === 'connected' || connectionStatus === 'busy';

  return (
    <footer className="flex h-7 shrink-0 items-center justify-between border-t border-[#E2E5E0] bg-[#FAFBF9] px-3 font-mono text-[11px] text-[#5C615E]">
      <div className="flex items-center gap-3 overflow-hidden">
        <span className="flex items-center gap-1.5 font-medium text-[#141615]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${isConnected ? 'bg-[#15803D]' : 'bg-[#9CA39E]'}`}
          />
          {connectionDetail ||
            (isConnected
              ? language === 'en'
                ? 'USB Connected · 115200'
                : 'USB đã kết nối · 115200'
              : language === 'en'
                ? 'USB Disconnected'
                : 'Chưa kết nối USB')}
        </span>

        <span className="text-[#D4D8D1]">|</span>

        <span className="truncate">
          {board.name} ({board.chipFamily})
        </span>

        <span className="hidden text-[#D4D8D1] md:inline">|</span>

        <span className="hidden md:inline">
          I2C: SDA {board.defaultI2c.sda} / SCL {board.defaultI2c.scl}
        </span>

        <span className="hidden text-[#D4D8D1] lg:inline">|</span>

        <span className="hidden lg:inline">
          LED: {board.ledPin}
          {board.ledActiveLow ? ' (active-low)' : ''}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span>{board.codeTarget === 'arduino-cpp' ? 'Arduino C++ (.ino)' : 'MicroPython (.py)'}</span>
        <span className="text-[#D4D8D1]">|</span>
        <span>
          {lineCount} {language === 'en' ? 'lines' : 'dòng'}
        </span>
      </div>
    </footer>
  );
}
