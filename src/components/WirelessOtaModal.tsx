import { AlertCircle, CheckCircle2, Loader2, Plug, Radio, Unplug, Wifi, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import type { WirelessBootConfig, WirelessTopology } from '../serial/micropythonRepl';

interface WirelessOtaModalProps {
  language: Language;
  board: BoardConfig;
  isWifiConnected: boolean;
  connectedHost: string;
  isUsbConnected: boolean;
  detectedOtaIp: string | null;
  onConnectWifi: (host: string, port: number, password: string) => Promise<void>;
  onDisconnectWifi: () => Promise<void>;
  onConnectUsb: () => Promise<void>;
  onProvisionUsbOta: (config: WirelessBootConfig, otaPass: string) => Promise<void>;
  onClose: () => void;
}

const OTA_HOST_KEY = 'software-smlab:ota-host';

export function WirelessOtaModal({
  language,
  board,
  isWifiConnected,
  connectedHost,
  isUsbConnected,
  detectedOtaIp,
  onConnectWifi,
  onDisconnectWifi,
  onConnectUsb,
  onProvisionUsbOta,
  onClose,
}: WirelessOtaModalProps) {
  const isEn = language === 'en';
  const [tab, setTab] = useState<'connect' | 'setup'>('connect');
  const [host, setHost] = useState<string>(() => {
    try {
      return localStorage.getItem(OTA_HOST_KEY) || '192.168.4.1';
    } catch {
      return '192.168.4.1';
    }
  });
  const [port, setPort] = useState<number>(8266);
  const [otaPass, setOtaPass] = useState<string>('1234');

  // Setup mode defaults to independent Direct AP Hotspot (192.168.4.1)
  const [topology, setTopology] = useState<WirelessTopology>('ap');
  const [apSsid, setApSsid] = useState<string>('SMLAB-ESP32');
  const [apPass, setApPass] = useState<string>('12345678');
  const [staSsid, setStaSsid] = useState<string>('');
  const [staPass, setStaPass] = useState<string>('');
  const [setupOtaPass, setSetupOtaPass] = useState<string>('1234');

  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';

  useEffect(() => {
    if (detectedOtaIp) {
      setHost(detectedOtaIp);
      try {
        localStorage.setItem(OTA_HOST_KEY, detectedOtaIp);
      } catch {
        // ignore
      }
    }
  }, [detectedOtaIp]);

  const doConnectHost = async (targetHost: string) => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      try {
        localStorage.setItem(OTA_HOST_KEY, targetHost);
      } catch {
        // ignore
      }
      await onConnectWifi(targetHost, port, otaPass);
      setInfo(
        isEn
          ? `Connected directly to ${targetHost}! Close this dialog and click Run RAM or Upload.`
          : `Đã kết nối chủ động tới ${targetHost}! Đóng hộp thoại này và nhấn Chạy thử hoặc Nạp mạch.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleWifiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isWifiConnected) {
      setBusy(true);
      try {
        await onDisconnectWifi();
        setInfo(isEn ? 'Disconnected Wi-Fi OTA.' : 'Đã ngắt kết nối Wi-Fi OTA.');
      } finally {
        setBusy(false);
      }
      return;
    }
    await doConnectHost(host.trim());
  };

  const handleProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (!isUsbConnected) {
        await onConnectUsb();
      }
      await onProvisionUsbOta(
        {
          mode: topology,
          apSsid,
          apPassword: apPass,
          staSsid,
          staPassword: staPass,
        },
        setupOtaPass,
      );
      setOtaPass(setupOtaPass);
      if (topology === 'ap' || topology === 'dual') {
        setHost('192.168.4.1');
      }
      setInfo(
        topology === 'ap' || topology === 'dual'
          ? isEn
            ? `ESP32 is now broadcasting its own Wi-Fi "${apSsid}" at fixed IP 192.168.4.1! Unplug USB, connect your PC Wi-Fi to "${apSsid}", and click Connect.`
            : `ESP32 đã tự phát sóng Wi-Fi riêng "${apSsid}" tại IP cố định 192.168.4.1! Bạn có thể rút cáp USB, nối Wi-Fi máy tính vào "${apSsid}" và bấm Kết nối bất cứ đâu không cần Router!`
          : isEn
            ? 'OTA configuration saved to boot.py! Check Serial Monitor for the assigned IP.'
            : 'Đã lưu cấu hình vào boot.py! Xem địa chỉ IP bên dưới hoặc trên Serial Monitor.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/45 p-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-[#D8DCD6] bg-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E5E0] bg-[#FAFBF9] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-[#0F766E]" />
            <div>
              <h3 className="text-sm font-semibold text-[#141615]">
                {isEn
                  ? 'Direct & Independent Wireless OTA'
                  : 'Kết Nối Chủ Động & Nạp Không Dây Độc Lập'}
              </h3>
              <p className="font-mono text-[11px] text-[#5C615E]">{board.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded p-1 text-[#5C615E] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-[#E2E5E0] bg-[#FAFBF9] px-5 pt-2 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setTab('connect');
              setError(null);
            }}
            className={`border-b-2 pb-2 text-center transition ${
              tab === 'connect'
                ? 'border-[#0F766E] font-semibold text-[#141615]'
                : 'border-transparent text-[#5C615E] hover:text-[#141615]'
            }`}
          >
            {isEn ? '1. Direct Connect' : '1. Kết nối trực tiếp'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('setup');
              setError(null);
            }}
            className={`border-b-2 pb-2 text-center transition ${
              tab === 'setup'
                ? 'border-[#0F766E] font-semibold text-[#141615]'
                : 'border-transparent text-[#5C615E] hover:text-[#141615]'
            }`}
          >
            {isEn ? '2. Enable Hotspot (USB 1x)' : '2. Bật ESP32 Tự Phát Wi-Fi'}
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-5 text-xs">
          {tab === 'connect' ? (
            <form onSubmit={handleWifiSubmit} className="space-y-3.5">
              {/* Quick 1-to-1 Direct AP Card */}
              {!isWifiConnected && (
                <div className="flex items-center justify-between gap-2 rounded-md border border-[#B7DFC5] bg-[#F1FAF4] p-3">
                  <div className="text-[#156A36]">
                    <p className="font-semibold">
                      {isEn
                        ? '1-to-1 Direct Hotspot Mode (192.168.4.1)'
                        : 'Chế độ 1-1 Độc Lập (ESP32 tự phát Wi-Fi · 192.168.4.1)'}
                    </p>
                    <p className="mt-0.5 text-[11px]">
                      {isEn
                        ? 'Connect PC Wi-Fi directly to SMLAB-ESP32 — zero router or external network needed.'
                        : 'Nối Wi-Fi máy tính thẳng vào mạng SMLAB-ESP32 — không phụ thuộc Router hay máy nào khác.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setHost('192.168.4.1');
                      void doConnectHost('192.168.4.1');
                    }}
                    className="shrink-0 rounded-md bg-[#0F766E] px-3 py-1.5 font-mono text-[11px] font-semibold text-white hover:bg-[#115E59] disabled:opacity-45"
                  >
                    192.168.4.1
                  </button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2 space-y-1">
                  <label className="block font-medium text-[#141615]">
                    {isEn ? 'ESP32 IP Address' : 'Địa chỉ IP của mạch'}
                  </label>
                  <input
                    type="text"
                    value={host}
                    disabled={busy || isWifiConnected}
                    onChange={(e) => setHost(e.target.value)}
                    placeholder="192.168.4.1"
                    className="w-full rounded-md border border-[#D8DCD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none disabled:bg-[#F5F6F4]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-medium text-[#141615]">Port</label>
                  <input
                    type="number"
                    value={port}
                    disabled={busy || isWifiConnected}
                    onChange={(e) => setPort(Number(e.target.value) || 8266)}
                    className="w-full rounded-md border border-[#D8DCD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none disabled:bg-[#F5F6F4]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-[#141615]">
                  {isEn ? 'OTA Password (WebREPL)' : 'Mật khẩu nạp OTA (WebREPL)'}
                </label>
                <input
                  type="password"
                  value={otaPass}
                  disabled={busy || isWifiConnected}
                  onChange={(e) => setOtaPass(e.target.value)}
                  placeholder="1234"
                  className="w-full rounded-md border border-[#D8DCD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none disabled:bg-[#F5F6F4]"
                />
              </div>

              {isHttps && (
                <div className="rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-3 leading-relaxed text-[#4A4F4C]">
                  <span className="font-semibold text-[#141615]">
                    {isEn ? 'HTTPS Browser Note: ' : 'Lưu ý quyền trình duyệt: '}
                  </span>
                  {isEn
                    ? 'On HTTPS, allow "Insecure content" once in Chrome/Edge Site Settings (lock icon next to URL bar) so your browser can talk directly to ws://192.168.4.1:8266.'
                    : 'Trên trang HTTPS, hãy bấm biểu tượng cài đặt/ổ khóa cạnh thanh địa chỉ Chrome/Edge → Cài đặt trang web → chuyển "Nội dung không an toàn (Insecure content)" sang Cho phép (Allow) 1 lần đầu để trình duyệt nối thẳng tới ws://192.168.4.1:8266.'}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setTab('setup')}
                  className="text-xs font-medium text-[#0F766E] underline"
                >
                  {isEn ? 'Configure ESP32 Hotspot via USB →' : 'Bật chế độ tự phát Wi-Fi cho mạch →'}
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  className={`flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold text-white transition disabled:opacity-45 ${
                    isWifiConnected
                      ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                      : 'bg-[#0F766E] hover:bg-[#115E59]'
                  }`}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isWifiConnected ? (
                    <Unplug className="h-3.5 w-3.5" />
                  ) : (
                    <Wifi className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isWifiConnected
                      ? isEn
                        ? `Disconnect (${connectedHost})`
                        : `Ngắt kết nối (${connectedHost})`
                      : isEn
                        ? 'Connect Now'
                        : 'Kết nối ngay'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleProvisionSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="block font-medium text-[#141615]">
                  {isEn ? 'Wireless Operating Mode' : 'Chế độ hoạt động không dây'}
                </label>
                <select
                  value={topology}
                  disabled={busy}
                  onChange={(e) => setTopology(e.target.value as WirelessTopology)}
                  className="w-full rounded-md border border-[#D8DCD6] bg-[#FAFBF9] px-2.5 py-1.5 text-xs font-medium text-[#141615] focus:border-[#0F766E] focus:bg-white focus:outline-none"
                >
                  <option value="ap">
                    {isEn
                      ? 'Direct Hotspot (AP 192.168.4.1 — 100% Independent, No Router)'
                      : 'Chủ động độc lập: ESP32 tự phát Wi-Fi riêng (IP cố định 192.168.4.1)'}
                  </option>
                  <option value="dual">
                    {isEn
                      ? 'Dual Mode: Direct Hotspot (192.168.4.1) + External Router'
                      : 'Song song cả hai: Tự phát Wi-Fi riêng (192.168.4.1) + Nối Router'}
                  </option>
                  <option value="sta">
                    {isEn
                      ? 'Station Mode: Join Existing Wi-Fi Router Only'
                      : 'Phụ thuộc Router: Chỉ kết nối vào mạng Wi-Fi có sẵn'}
                  </option>
                </select>
              </div>

              {(topology === 'ap' || topology === 'dual') && (
                <div className="grid grid-cols-2 gap-2.5 rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-3">
                  <div className="space-y-1">
                    <label className="block font-medium text-[#141615]">
                      {isEn ? 'ESP32 Hotspot Name' : 'Tên Wi-Fi do ESP32 phát ra'}
                    </label>
                    <input
                      type="text"
                      required
                      value={apSsid}
                      disabled={busy}
                      onChange={(e) => setApSsid(e.target.value)}
                      placeholder="SMLAB-ESP32"
                      className="w-full rounded border border-[#D8DCD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-medium text-[#141615]">
                      {isEn ? 'Hotspot Password (≥8 chars)' : 'Mật khẩu Wi-Fi ESP32 (≥8 ký tự)'}
                    </label>
                    <input
                      type="text"
                      minLength={8}
                      value={apPass}
                      disabled={busy}
                      onChange={(e) => setApPass(e.target.value)}
                      placeholder="12345678"
                      className="w-full rounded border border-[#D8DCD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {(topology === 'sta' || topology === 'dual') && (
                <div className="grid grid-cols-2 gap-2.5 rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-3">
                  <div className="space-y-1">
                    <label className="block font-medium text-[#141615]">
                      {isEn ? 'Router SSID (2.4GHz)' : 'Tên Wi-Fi Router (2.4GHz)'}
                    </label>
                    <input
                      type="text"
                      required={topology === 'sta'}
                      value={staSsid}
                      disabled={busy}
                      onChange={(e) => setStaSsid(e.target.value)}
                      placeholder="Ten_WiFi_2.4G"
                      className="w-full rounded border border-[#D8DCD6] bg-white px-2.5 py-1.5 text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-medium text-[#141615]">
                      {isEn ? 'Router Password' : 'Mật khẩu Router'}
                    </label>
                    <input
                      type="password"
                      value={staPass}
                      disabled={busy}
                      onChange={(e) => setStaPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded border border-[#D8DCD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="block font-medium text-[#141615]">
                  {isEn ? 'OTA Upload Password (4–9 chars)' : 'Mật khẩu nạp OTA (4–9 ký tự)'}
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={9}
                  value={setupOtaPass}
                  disabled={busy}
                  onChange={(e) => setSetupOtaPass(e.target.value)}
                  className="w-full rounded-md border border-[#D8DCD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              {detectedOtaIp && (
                <div className="flex items-center justify-between rounded-md border border-[#B7DFC5] bg-[#F1FAF4] px-3 py-2 text-[#156A36]">
                  <span>
                    {isEn ? 'Active OTA IP: ' : 'IP kết nối của mạch: '}
                    <strong className="font-mono">{detectedOtaIp}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('connect')}
                    className="font-semibold underline"
                  >
                    {isEn ? 'Go to Connect →' : 'Sang tab Kết nối →'}
                  </button>
                </div>
              )}

              <div className="flex items-center justify-end pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-md bg-[#0F766E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#115E59] disabled:opacity-45"
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plug className="h-3.5 w-3.5" />}
                  <span>
                    {isUsbConnected
                      ? isEn
                        ? 'Save Standalone Hotspot to ESP32'
                        : 'Ghi chế độ Tự Phát Wi-Fi vào mạch'
                      : isEn
                        ? 'Connect USB & Save Hotspot'
                        : 'Kết nối USB & Ghi chế độ Tự Phát Wi-Fi'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2 rounded-md border border-[#B7DFC5] bg-[#F1FAF4] p-3 text-xs text-[#156A36]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
              <span>{info}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
