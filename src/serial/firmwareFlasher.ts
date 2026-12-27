import { ESPLoader, Transport } from 'esptool-js';
import type { BoardConfig } from '../boards';
import { isWebSerialSupported } from './webSerialClient';

export interface FlashFirmwareOptions {
  board: BoardConfig;
  firmwareBytes: Uint8Array;
  existingPort?: SerialPort | null;
  eraseAll?: boolean;
  baudrate?: number;
  onLog: (line: string) => void;
  onProgress: (percent: number) => void;
}

export async function flashMicroPythonFirmware(options: FlashFirmwareOptions): Promise<void> {
  if (!isWebSerialSupported()) {
    throw new Error('Trình duyệt không hỗ trợ Web Serial API. Vui lòng dùng Chrome hoặc Edge.');
  }

  const {
    board,
    firmwareBytes,
    existingPort,
    eraseAll = true,
    baudrate = 460800,
    onLog,
    onProgress,
  } = options;

  let port = existingPort ?? null;
  if (!port) {
    onLog(`Đang yêu cầu chọn cổng USB cho ${board.name}...`);
    port = await navigator.serial.requestPort();
  } else {
    onLog(`Sử dụng cổng USB đã chọn cho ${board.name}...`);
  }

  const transport = new Transport(port, false);

  const terminal = {
    clean() {
      // handled by modal state
    },
    writeLine(data: string) {
      onLog(data);
    },
    write(data: string) {
      const cleaned = data.trim();
      if (cleaned) onLog(cleaned);
    },
  };

  try {
    const loader = new ESPLoader({
      transport,
      baudrate,
      romBaudrate: 115200,
      terminal,
    });

    onLog('Đang vào chế độ nạp ROM Bootloader (nếu chờ quá 5 giây, hãy nhấn giữ nút BOOT trên mạch)...');
    const chip = await loader.main();
    onLog(`Đã kết nối chip: ${chip}`);

    onLog(
      `Đang nạp MicroPython (${(firmwareBytes.byteLength / 1024).toFixed(1)} KB) tại địa chỉ 0x${board.flashOffset.toString(16)}...`,
    );

    await loader.writeFlash({
      fileArray: [
        {
          data: firmwareBytes,
          address: board.flashOffset,
        },
      ],
      flashMode: 'keep',
      flashFreq: 'keep',
      flashSize: 'keep',
      eraseAll,
      compress: true,
      reportProgress: (_fileIndex: number, written: number, total: number) => {
        if (total > 0) {
          onProgress(Math.min(100, Math.round((written / total) * 100)));
        }
      },
    });

    onProgress(100);
    onLog('Nạp Firmware MicroPython hoàn tất! Đang khởi động lại mạch...');
    await loader.after('hard_reset');
    onLog('Hoàn tất! Hãy đóng cửa sổ này, nhấn "Kết nối USB" rồi bấm "Nạp mạch".');
  } finally {
    await transport.disconnect().catch(() => {});
  }
}
