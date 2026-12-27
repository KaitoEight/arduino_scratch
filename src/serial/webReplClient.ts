import type {
  ConnectionStatus,
  DataListener,
  ReplTransport,
  StatusListener,
} from './webSerialClient';

export interface WebReplConnectOptions {
  host: string;
  port?: number;
  password: string;
  timeoutMs?: number;
}

export class WebReplClient implements ReplTransport {
  readonly mode = 'wifi' as const;
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = 'disconnected';
  private hostLabel = '';
  private dataListeners = new Set<DataListener>();
  private statusListeners = new Set<StatusListener>();
  private decoder = new TextDecoder();

  getStatus(): ConnectionStatus {
    return this.status;
  }

  getHostLabel(): string {
    return this.hostLabel;
  }

  isConnected(): boolean {
    return (
      (this.status === 'connected' || this.status === 'busy') &&
      this.ws !== null &&
      this.ws.readyState === WebSocket.OPEN
    );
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

  async connect(options: WebReplConnectOptions): Promise<void> {
    const cleanHost = options.host.trim().replace(/^ws:\/\//i, '').replace(/\/.*$/, '');
    if (!cleanHost) {
      throw new Error('Vui lòng nhập địa chỉ IP của ESP32 (ví dụ: 192.168.1.50).');
    }
    if (!options.password || options.password.length < 4) {
      throw new Error('Mật khẩu WebREPL phải có từ 4 đến 9 ký tự.');
    }

    if (this.ws) {
      await this.disconnect();
    }

    const port = options.port ?? 8266;
    const url = cleanHost.includes(':') ? `ws://${cleanHost}/` : `ws://${cleanHost}:${port}/`;
    const timeoutMs = options.timeoutMs ?? 8000;

    this.setStatus('connecting', `Wi-Fi ${cleanHost}...`);

    await new Promise<void>((resolve, reject) => {
      let authenticated = false;
      let passwordSent = false;
      let handshakeBuffer = '';
      let settled = false;

      let ws: WebSocket;
      try {
        ws = new WebSocket(url);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.setStatus('disconnected');
        reject(
          new Error(
            `Không thể mở kết nối ${url} (${msg}). Nếu đang dùng HTTPS, hãy cho phép "Insecure content" trong cài đặt trình duyệt cho trang này.`,
          ),
        );
        return;
      }

      ws.binaryType = 'arraybuffer';
      this.ws = ws;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          void this.disconnect();
          reject(
            new Error(
              `Quá thời gian kết nối tới ${url}. Hãy kiểm tra ESP32 cùng mạng Wi-Fi, đúng địa chỉ IP và đã kích hoạt WebREPL.`,
            ),
          );
        }
      }, timeoutMs);

      ws.onmessage = (event) => {
        const chunk =
          typeof event.data === 'string'
            ? event.data
            : event.data instanceof ArrayBuffer
              ? this.decoder.decode(new Uint8Array(event.data))
              : '';

        if (!chunk) return;

        if (!authenticated) {
          handshakeBuffer += chunk;
          if (!passwordSent && handshakeBuffer.includes('Password:')) {
            passwordSent = true;
            ws.send(`${options.password}\r\n`);
            return;
          }
          if (handshakeBuffer.includes('WebREPL connected')) {
            authenticated = true;
            settled = true;
            clearTimeout(timer);
            this.hostLabel = cleanHost;
            this.setStatus('connected', `Wi-Fi ${cleanHost}`);
            this.emitData(`\r\n[Wi-Fi OTA Connected: ${url}]\r\n`);
            resolve();
            return;
          }
          if (handshakeBuffer.includes('Access denied')) {
            settled = true;
            clearTimeout(timer);
            void this.disconnect();
            reject(new Error('Sai mật khẩu WebREPL (Access denied).'));
            return;
          }
        } else {
          this.emitData(chunk);
        }
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          void this.disconnect();
          reject(
            new Error(
              `Không thể kết nối Wi-Fi OTA tới ${url}. Hãy kiểm tra IP ESP32 hoặc bật quyền "Insecure content" nếu truy cập qua HTTPS.`,
            ),
          );
        }
      };

      ws.onclose = () => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          this.ws = null;
          this.setStatus('disconnected');
          reject(new Error('Kết nối WebREPL đã bị đóng bởi thiết bị.'));
          return;
        }
        if (this.status !== 'disconnected') {
          this.ws = null;
          this.emitData('\r\n[Đã ngắt kết nối Wi-Fi OTA]\r\n');
          this.setStatus('disconnected');
        }
      };
    });
  }

  /**
   * MicroPython WebREPL expects REPL input (including Ctrl-A/B/C/D) as WebSocket TEXT frames.
   * Binary frames are reserved for WebREPL binary PUT/GET file records.
   */
  async writeBytes(data: Uint8Array): Promise<void> {
    let text = '';
    for (let i = 0; i < data.length; i += 1) {
      text += String.fromCharCode(data[i]);
    }
    await this.writeText(text);
  }

  async writeText(text: string): Promise<void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('Chưa kết nối Wi-Fi OTA với ESP32.');
    }
    this.ws.send(text);
  }

  async disconnect(): Promise<void> {
    const current = this.ws;
    this.ws = null;
    this.hostLabel = '';
    if (current && (current.readyState === WebSocket.OPEN || current.readyState === WebSocket.CONNECTING)) {
      try {
        current.close();
      } catch {
        // ignore close error
      }
    }
    this.setStatus('disconnected');
  }
}
