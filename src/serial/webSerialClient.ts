export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'busy';
export type ConnectionMode = 'usb' | 'wifi';

export type DataListener = (chunk: string) => void;
export type StatusListener = (status: ConnectionStatus, detail?: string) => void;

const ESPRESSIF_USB_VID = 0x303a; // Native USB-Serial/JTAG & USB-OTG on ESP32-S2/S3/C3/C6

export interface ReplTransport {
  readonly mode: ConnectionMode;
  getStatus(): ConnectionStatus;
  isConnected(): boolean;
  setStatus(status: ConnectionStatus, detail?: string): void;
  onData(listener: DataListener): () => void;
  writeBytes(data: Uint8Array): Promise<void>;
  writeText(text: string): Promise<void>;
  pulseHardwareReset?(): Promise<void>;
  disconnect(): Promise<void>;
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class WebSerialClient implements ReplTransport {
  readonly mode = 'usb' as const;
  private port: SerialPort | null = null;
  private lastSelectedPort: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private keepReading = false;
  private status: ConnectionStatus = 'disconnected';
  private dataListeners = new Set<DataListener>();
  private statusListeners = new Set<StatusListener>();
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private hotplugBound = false;
  private autoConnectEnabled = true;

  constructor() {
    this.bindHotplugEvents();
  }

  private bindHotplugEvents(): void {
    if (this.hotplugBound || !isWebSerialSupported()) return;
    this.hotplugBound = true;

    navigator.serial.addEventListener('connect', (event) => {
      if (!this.autoConnectEnabled || this.isConnected() || this.status === 'connecting') return;
      const port = (event.target as SerialPort | null) ?? null;
      if (port) {
        void this.openAuthorizedPort(port, 115200).catch(() => {});
      }
    });

    navigator.serial.addEventListener('disconnect', (event) => {
      const lostPort = (event.target as SerialPort | null) ?? null;
      if (lostPort && this.port === lostPort) {
        this.emitData('\r\n[Đã rút cáp USB — chờ cắm lại để tự kết nối]\r\n');
        void this.disconnect();
      }
    });
  }

  setAutoConnectEnabled(enabled: boolean): void {
    this.autoConnectEnabled = enabled;
  }

  /**
   * Proactively connects to a previously authorized USB microcontroller port
   * without requiring a manual file-picker dialog.
   */
  async tryAutoConnect(baudRate = 115200): Promise<boolean> {
    if (!isWebSerialSupported() || this.isConnected() || this.status === 'connecting') {
      return false;
    }
    try {
      const ports = await navigator.serial.getPorts();
      if (ports.length === 0) return false;
      // Prefer known MCU USB VIDs (Espressif 0x303A, Silicon Labs CP210x 0x10C4, QinHeng CH340 0x1A86, FTDI 0x0403, Arduino 0x2341, RPi 0x2E8A)
      const knownVids = new Set([0x303a, 0x10c4, 0x1a86, 0x0403, 0x2341, 0x2e8a]);
      const preferred =
        ports.find((p) => {
          const vid = p.getInfo().usbVendorId;
          return vid !== undefined && knownVids.has(vid);
        }) ?? ports[0];
      await this.openAuthorizedPort(preferred, baudRate);
      return true;
    } catch {
      return false;
    }
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  getLastPort(): SerialPort | null {
    return this.lastSelectedPort;
  }

  isConnected(): boolean {
    return this.status === 'connected' || this.status === 'busy';
  }

  onData(listener: DataListener): () => void {
    this.dataListeners.add(listener);
    return () => {
      this.dataListeners.delete(listener);
    };
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  setStatus(status: ConnectionStatus, detail?: string): void {
    this.status = status;
    this.statusListeners.forEach((fn) => fn(status, detail));
  }

  private emitData(text: string): void {
    this.dataListeners.forEach((fn) => fn(text));
  }

  private isNativeUsbPort(port: SerialPort): boolean {
    return port.getInfo().usbVendorId === ESPRESSIF_USB_VID;
  }

  async releaseResetLines(port: SerialPort): Promise<void> {
    const isNative = this.isNativeUsbPort(port);
    // Native USB-JTAG/CDC needs DTR=true to stream serial output;
    // UART bridges (CP2102/CH340) need DTR=false, RTS=false so EN=HIGH & IO0=HIGH.
    await port
      .setSignals({
        dataTerminalReady: isNative,
        requestToSend: false,
      })
      .catch(() => {});
  }

  async pulseHardwareReset(): Promise<void> {
    if (!this.port) return;
    const isNative = this.isNativeUsbPort(this.port);
    if (isNative) return;
    // Pulse EN=LOW via RTS=true while keeping IO0=HIGH (DTR=false)
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: true }).catch(() => {});
    await sleep(100);
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: false }).catch(() => {});
    await sleep(420);
  }

  async openAuthorizedPort(port: SerialPort, baudRate = 115200): Promise<void> {
    if (this.port) {
      await this.disconnect();
    }
    this.setStatus('connecting', 'Đang mở cổng USB...');
    try {
      await port.open({ baudRate, bufferSize: 65536 });
      this.port = port;
      this.lastSelectedPort = port;

      await this.releaseResetLines(port);
      this.keepReading = true;

      if (port.writable) {
        this.writer = port.writable.getWriter();
      }
      if (port.readable) {
        this.reader = port.readable.getReader();
        void this.readLoop();
      }

      const info = port.getInfo();
      const label =
        info.usbVendorId !== undefined
          ? `USB (${info.usbVendorId.toString(16).toUpperCase()}:${(info.usbProductId ?? 0).toString(16).toUpperCase()})`
          : 'Cổng Serial đã kết nối';
      this.setStatus('connected', label);

      await sleep(120);
      await this.writeBytes(new Uint8Array([0x0d, 0x03])).catch(() => {});
    } catch (err) {
      this.port = null;
      this.setStatus('disconnected');
      throw err;
    }
  }

  async connect(baudRate = 115200, reuseLastPort = false): Promise<void> {
    if (!isWebSerialSupported()) {
      throw new Error('Trình duyệt không hỗ trợ Web Serial API. Vui lòng dùng Google Chrome hoặc Microsoft Edge.');
    }

    this.autoConnectEnabled = true;
    const port =
      reuseLastPort && this.lastSelectedPort
        ? this.lastSelectedPort
        : await navigator.serial.requestPort();
    await this.openAuthorizedPort(port, baudRate);
  }

  private async readLoop(): Promise<void> {
    if (!this.reader) return;
    try {
      while (this.keepReading) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) {
          const text = this.decoder.decode(value, { stream: true });
          if (text) this.emitData(text);
        }
      }
    } catch (err) {
      if (this.keepReading) {
        const msg = err instanceof Error ? err.message : String(err);
        this.emitData(`\r\n[Mất kết nối USB: ${msg}]\r\n`);
        await this.disconnect();
      }
    }
  }

  async writeBytes(data: Uint8Array): Promise<void> {
    if (!this.writer) {
      throw new Error('Chưa kết nối với mạch qua cổng USB.');
    }
    await this.writer.write(data);
  }

  async writeText(text: string): Promise<void> {
    await this.writeBytes(this.encoder.encode(text));
  }

  async disconnect(): Promise<void> {
    this.keepReading = false;
    try {
      if (this.reader) {
        await this.reader.cancel().catch(() => {});
        this.reader.releaseLock();
        this.reader = null;
      }
    } catch {
      this.reader = null;
    }

    try {
      if (this.writer) {
        this.writer.releaseLock();
        this.writer = null;
      }
    } catch {
      this.writer = null;
    }

    try {
      if (this.port) {
        await this.port.close().catch(() => {});
        this.port = null;
      }
    } catch {
      this.port = null;
    }

    this.setStatus('disconnected');
  }
}
