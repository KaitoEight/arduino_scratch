import { AlertCircle, CheckCircle2, ExternalLink, FileUp, Loader2, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BoardConfig } from '../boards';
import { getTranslations, type Language } from '../i18n';
import { flashMicroPythonFirmware } from '../serial/firmwareFlasher';
import { isWebSerialSupported } from '../serial/webSerialClient';

interface FirmwareModalProps {
  language: Language;
  board: BoardConfig;
  existingPort?: SerialPort | null;
  missingMicroPythonPrompt?: boolean;
  isConnectedToSerial: boolean;
  onDisconnectSerial: () => Promise<void>;
  onReconnectAndUpload?: () => Promise<void>;
  onClose: () => void;
}

export function FirmwareModal({
  language,
  board,
  existingPort,
  missingMicroPythonPrompt,
  isConnectedToSerial,
  onDisconnectSerial,
  onReconnectAndUpload,
  onClose,
}: FirmwareModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [hasLocalBundle, setHasLocalBundle] = useState(false);
  const [eraseAll, setEraseAll] = useState(true);
  const [flashing, setFlashing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const t = getTranslations(language).firmwareModal;

  useEffect(() => {
    if (board.flashMethod !== 'esptool' || !board.localFirmwarePath) {
      setHasLocalBundle(false);
      return;
    }
    let active = true;
    fetch(board.localFirmwarePath, { method: 'HEAD' })
      .then((res) => {
        if (!active) return;
        const contentType = res.headers.get('content-type') ?? '';
        setHasLocalBundle(res.ok && !contentType.includes('text/html'));
      })
      .catch(() => {
        if (active) setHasLocalBundle(false);
      });
    return () => {
      active = false;
    };
  }, [board.flashMethod, board.localFirmwarePath]);

  const appendLog = (line: string) => {
    setLogs((prev) => [...prev, line]);
  };

  const handleFlash = async (useLocalBundle: boolean) => {
    setError(null);
    setDone(false);
    setProgress(0);
    setLogs([]);

    if (!isWebSerialSupported()) {
      setError(t.errNoWebSerial);
      return;
    }

    try {
      setFlashing(true);

      if (isConnectedToSerial) {
        appendLog(t.logDisconnectingSerial);
        await onDisconnectSerial();
      }

      let firmwareBytes: Uint8Array;
      if (useLocalBundle) {
        appendLog(`${t.logLoadingLocal} (${board.localFirmwarePath})...`);
        const res = await fetch(board.localFirmwarePath);
        if (!res.ok) {
          throw new Error(t.errNoLocalFile);
        }
        firmwareBytes = new Uint8Array(await res.arrayBuffer());
      } else {
        if (!selectedFile) {
          throw new Error(t.errNoSelectedFile);
        }
        firmwareBytes = new Uint8Array(await selectedFile.arrayBuffer());
      }

      await flashMicroPythonFirmware({
        board,
        firmwareBytes,
        existingPort,
        eraseAll,
        onLog: appendLog,
        onProgress: setProgress,
      });

      setDone(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      appendLog(`Error: ${msg}`);
    } finally {
      setFlashing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/45 p-4">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-[#D8DCD6] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E5E0] bg-[#FAFBF9] px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-[#141615]">{t.title}</h3>
            <p className="mt-0.5 font-mono text-[11px] text-[#5C615E]">
              {board.name}
              {board.flashMethod === 'esptool' ? ` · offset 0x${board.flashOffset.toString(16)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={flashing}
            className="rounded p-1 text-[#5C615E] transition hover:bg-[#EEF0EC] hover:text-[#141615] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-sm">
          {missingMicroPythonPrompt && (
            <div className="flex items-start gap-2 rounded-md border border-[#F59E0B] bg-[#FFFBEB] p-3 text-xs leading-relaxed text-[#92400E]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <div>
                <p className="font-semibold">
                  {language === 'en'
                    ? 'MicroPython Firmware not detected on your board!'
                    : 'Phát hiện mạch chưa cài sẵn MicroPython (hoặc đang chứa code Arduino C++ cũ)!'}
                </p>
                <p className="mt-0.5">
                  {language === 'en'
                    ? 'Click "1-Click Flash" below to install official MicroPython firmware in ~15 seconds. You only need to do this ONCE per board.'
                    : 'Chỉ cần nhấn nút "Nạp 1 chạm" màu xanh bên dưới để cài MicroPython tự động trong ~15 giây (chỉ cần nạp 1 lần duy nhất cho mạch mới hoặc sau khi nạp C++).'}
                </p>
              </div>
            </div>
          )}

          {board.flashMethod !== 'esptool' ? (
            <div className="space-y-2.5 rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-4 text-xs text-[#2F3331]">
              {board.flashMethod === 'uf2' ? (
                <>
                  <p className="font-semibold text-[#141615]">
                    {language === 'en'
                      ? `Flashing MicroPython (.uf2) on ${board.name}:`
                      : `Nạp MicroPython (.uf2) cho ${board.name}:`}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4 text-[#4A4F4C]">
                    <li>
                      {language === 'en' ? 'Download the official .uf2 file from ' : 'Tải file .uf2 chính thức tại '}
                      <a
                        href={board.officialFirmwareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] underline"
                      >
                        micropython.org <ExternalLink className="h-3 w-3" />
                      </a>
                      .
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Hold BOOTSEL while plugging in USB, then release.'
                        : 'Nhấn giữ nút BOOTSEL trên bo mạch trong lúc cắm cáp USB, sau đó thả ra.'}
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Copy the .uf2 file into the mounted RPI-RP2 / RP2350 drive. The board reboots automatically.'
                        : 'Chép file .uf2 vào ổ đĩa USB RPI-RP2 / RP2350 vừa hiện ra. Mạch sẽ tự khởi động lại.'}
                    </li>
                  </ol>
                </>
              ) : board.flashMethod === 'arduino-ide' ? (
                <>
                  <p className="font-semibold text-[#141615]">
                    {language === 'en'
                      ? `Uploading Arduino C++ (.ino) to ${board.name}:`
                      : `Nạp code Arduino C++ (.ino) cho ${board.name}:`}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4 text-[#4A4F4C]">
                    <li>
                      {language === 'en'
                        ? 'Click "Download .ino" on the toolbar to save your generated sketch.ino file.'
                        : 'Nhấn nút "Tải .ino" trên thanh công cụ để tải file sketch.ino đã sinh tự động.'}
                    </li>
                    <li>
                      {language === 'en' ? 'Open sketch.ino in ' : 'Mở file sketch.ino bằng '}
                      <a
                        href={board.officialFirmwareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] underline"
                      >
                        Arduino IDE <ExternalLink className="h-3 w-3" />
                      </a>
                      {language === 'en'
                        ? ` (or PlatformIO), select ${board.shortName}, and click Upload.`
                        : ` (hoặc PlatformIO), chọn bo mạch ${board.shortName} rồi nhấn Upload.`}
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Use "Connect USB" here anytime to view live Serial Monitor output (115200 baud).'
                        : 'Bạn vẫn có thể nhấn "Kết nối USB" ngay tại đây để xem Serial Monitor (115200 baud).'}
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-semibold text-[#141615]">
                    {language === 'en'
                      ? `Flashing MicroPython on ${board.name} (DFU Mode):`
                      : `Nạp MicroPython cho ${board.name} (Chế độ DFU):`}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4 text-[#4A4F4C]">
                    <li>
                      {language === 'en' ? 'Download the official firmware from ' : 'Tải firmware chính thức tại '}
                      <a
                        href={board.officialFirmwareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] underline"
                      >
                        micropython.org <ExternalLink className="h-3 w-3" />
                      </a>
                      .
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Hold BOOT0, press and release NRST to enter USB DFU mode.'
                        : 'Nhấn giữ nút BOOT0, bấm rồi thả nút NRST để vào chế độ nạp USB DFU.'}
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Flash with STM32CubeProgrammer or dfu-util, then click "Connect USB" here.'
                        : 'Nạp bằng STM32CubeProgrammer hoặc dfu-util, sau đó nhấn "Kết nối USB" tại đây.'}
                    </li>
                  </ol>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-3.5 text-xs text-[#2F3331]">
                <p className="font-semibold text-[#141615]">{t.guideTitle}</p>
                <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[#4A4F4C]">
                  <li>
                    {t.guideStep1Prefix} {board.shortName} {t.guideStep1At}{' '}
                    <a
                      href={board.officialFirmwareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] underline"
                    >
                      micropython.org <ExternalLink className="h-3 w-3" />
                    </a>
                    .
                  </li>
                  <li>
                    {t.guideStep2Prefix} <strong>{t.guideStep2Strong}</strong>.
                  </li>
                  <li>
                    {t.guideStep3Prefix} <strong>BOOT</strong> {t.guideStep3Suffix}
                  </li>
                </ol>
              </div>

              {hasLocalBundle && (
                <div className="flex items-center justify-between rounded-md border border-[#B7DFC5] bg-[#F1FAF4] p-3">
                  <div className="text-xs text-[#156A36]">
                    <p className="font-semibold">
                      {t.offlineReadyTitle} {board.shortName}
                    </p>
                    <p>{t.offlineReadyDesc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={flashing}
                    onClick={() => handleFlash(true)}
                    className="rounded-md bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:opacity-50"
                  >
                    {t.flashOneClick}
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#141615]">{t.pickFileLabel}</label>
                <label className="flex cursor-pointer items-center justify-between rounded-md border border-dashed border-[#C9CEC6] bg-[#FAFBF9] px-3 py-3 text-xs text-[#4A4F4C] transition hover:border-[#0F766E] hover:bg-white">
                  <span className="flex items-center gap-2 truncate">
                    <FileUp className="h-4 w-4 shrink-0 text-[#0F766E]" />
                    <span className="truncate font-mono">
                      {selectedFile
                        ? `${selectedFile.name} (${(selectedFile.size / 1024).toFixed(0)} KB)`
                        : t.pickFilePlaceholder}
                    </span>
                  </span>
                  <input
                    type="file"
                    accept=".bin"
                    disabled={flashing}
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#4A4F4C]">
                <input
                  type="checkbox"
                  checked={eraseAll}
                  disabled={flashing}
                  onChange={(e) => setEraseAll(e.target.checked)}
                  className="rounded border-[#C9CEC6] accent-[#0F766E]"
                />
                <span>{t.eraseAllLabel}</span>
              </label>

              {(flashing || progress > 0) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-xs text-[#141615]">
                    <span>{t.progressLabel}</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8EBE6]">
                    <div
                      className="h-full rounded-full bg-[#0F766E] transition-all duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                  <span>{error}</span>
                </div>
              )}

              {done && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#B7DFC5] bg-[#F1FAF4] p-3 text-xs text-[#156A36]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>{t.doneMessage}</span>
                  </div>
                  {onReconnectAndUpload && (
                    <button
                      type="button"
                      onClick={() => void onReconnectAndUpload()}
                      className="rounded-md bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                    >
                      {language === 'en' ? 'Connect & Upload Code Now' : 'Kết nối & Nạp code ngay'}
                    </button>
                  )}
                </div>
              )}

              {logs.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded-md bg-[#111312] p-2.5 font-mono text-[11px] leading-relaxed text-[#D8DDD9]">
                  {logs.map((line, idx) => (
                    <div key={idx}>{line}</div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E2E5E0] bg-[#FAFBF9] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={flashing}
            className="rounded-md border border-[#D8DCD6] bg-white px-3 py-1.5 text-xs font-medium text-[#141615] hover:bg-[#F5F6F4] disabled:opacity-40"
          >
            {t.close}
          </button>
          {board.flashMethod === 'esptool' && (
            <button
              type="button"
              disabled={flashing || (!selectedFile && !hasLocalBundle)}
              onClick={() => handleFlash(!selectedFile && hasLocalBundle)}
              className="flex items-center gap-1.5 rounded-md bg-[#0F766E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {flashing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
              <span>
                {flashing
                  ? t.flashing
                  : !selectedFile && hasLocalBundle
                    ? t.flashOneClick
                    : t.startFlash}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
