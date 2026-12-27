import { AlertTriangle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getBoardById, setActiveBoard, type BoardId } from './boards';
import { BlocklyWorkspace, type BlocklyWorkspaceHandle } from './components/BlocklyWorkspace';
import { CodePanel } from './components/CodePanel';
import { FirmwareModal } from './components/FirmwareModal';
import { HeaderBar, type WorkspaceViewMode } from './components/HeaderBar';
import { SamplesModal } from './components/SamplesModal';
import { SerialMonitor } from './components/SerialMonitor';
import { StatusBar } from './components/StatusBar';
import { WiringPanel } from './components/WiringPanel';
import { WirelessOtaModal } from './components/WirelessOtaModal';
import { WokwiWorkbench } from './components/WokwiWorkbench';
import { getActiveLanguage, getTranslations, setActiveLanguage, type Language } from './i18n';
import { SAMPLE_PROJECTS, type SampleProject } from './projects/samples';
import {
  downloadProjectFile,
  loadAutosave,
  parseProjectJson,
  saveAutosave,
  serializeProject,
} from './projects/serializer';
import {
  MicroPythonRepl,
  NoMicroPythonError,
  type WirelessBootConfig,
} from './serial/micropythonRepl';
import { WebReplClient } from './serial/webReplClient';
import {
  isWebSerialSupported,
  WebSerialClient,
  type ConnectionMode,
  type ConnectionStatus,
} from './serial/webSerialClient';

interface ToastState {
  type: 'info' | 'success' | 'error';
  message: string;
}

export function App() {
  const initialProject = useMemo(() => loadAutosave(), []);
  const initialBoard = useMemo(() => {
    const b = getBoardById(initialProject?.boardId ?? 'esp32-devkit');
    setActiveBoard(b.id);
    return b;
  }, [initialProject]);

  const initialWorkspaceState = useMemo(() => {
    if (initialProject?.workspaceState) return initialProject.workspaceState;
    return SAMPLE_PROJECTS[0].buildWorkspaceState(initialBoard);
  }, [initialProject, initialBoard]);

  const [language, setLanguage] = useState<Language>(() => getActiveLanguage());
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('split');
  const [boardId, setBoardId] = useState<BoardId>(initialBoard.id);
  const [projectName, setProjectName] = useState<string>(initialProject?.name ?? 'Blink_LED');
  const [pythonCode, setPythonCode] = useState<string>('');
  const [currentWorkspaceState, setCurrentWorkspaceState] =
    useState<Record<string, unknown>>(initialWorkspaceState);
  const [rightPanelTab, setRightPanelTab] = useState<'code' | 'wiring' | null>('code');
  const [showSerialMonitor, setShowSerialMonitor] = useState<boolean>(true);
  const [showSamplesModal, setShowSamplesModal] = useState<boolean>(false);
  const [showFirmwareModal, setShowFirmwareModal] = useState<boolean>(false);
  const [missingMpPrompt, setMissingMpPrompt] = useState<boolean>(false);
  const [showWirelessModal, setShowWirelessModal] = useState<boolean>(false);

  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('usb');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [connectionDetail, setConnectionDetail] = useState<string | undefined>(undefined);
  const [detectedOtaIp, setDetectedOtaIp] = useState<string | null>(null);
  const [serialLogs, setSerialLogs] = useState<string>('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const workspaceRef = useRef<BlocklyWorkspaceHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const serialClientRef = useRef<WebSerialClient | null>(null);
  const wifiClientRef = useRef<WebReplClient | null>(null);
  const replRef = useRef<MicroPythonRepl | null>(null);

  const board = useMemo(() => getBoardById(boardId), [boardId]);
  const webSerialSupported = useMemo(() => isWebSerialSupported(), []);
  const t = useMemo(() => getTranslations(language), [language]);

  useEffect(() => {
    document.title = t.pageTitle;
    document.documentElement.lang = language;
  }, [language, t.pageTitle]);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Initialize USB WebSerialClient, Wi-Fi WebReplClient & MicroPythonRepl
  useEffect(() => {
    const usbClient = new WebSerialClient();
    const wifiClient = new WebReplClient();
    const repl = new MicroPythonRepl(usbClient);
    serialClientRef.current = usbClient;
    wifiClientRef.current = wifiClient;
    replRef.current = repl;

    const appendSerialChunk = (chunk: string) => {
      const ipMatch = chunk.match(/\[OTA_IP\]\s*(\d{1,3}(?:\.\d{1,3}){3})/);
      if (ipMatch?.[1]) {
        setDetectedOtaIp(ipMatch[1]);
      }
      setSerialLogs((prev) => {
        const next = prev + chunk;
        return next.length > 30000 ? next.slice(-30000) : next;
      });
    };

    const offUsbData = usbClient.onData(appendSerialChunk);
    const offWifiData = wifiClient.onData(appendSerialChunk);

    const offUsbStatus = usbClient.onStatusChange((status, detail) => {
      if (repl.getTransport().mode === 'usb') {
        setConnectionMode('usb');
        setConnectionStatus(status);
        setConnectionDetail(detail);
      }
    });

    const offWifiStatus = wifiClient.onStatusChange((status, detail) => {
      if (repl.getTransport().mode === 'wifi') {
        setConnectionMode('wifi');
        setConnectionStatus(status);
        setConnectionDetail(detail);
      }
    });

    // Proactively connect to previously authorized USB port if plugged in!
    void usbClient.tryAutoConnect(115200);

    return () => {
      offUsbData();
      offWifiData();
      offUsbStatus();
      offWifiStatus();
      void usbClient.disconnect();
      void wifiClient.disconnect();
    };
  }, []);

  const handleLanguageChange = (nextLang: Language) => {
    setActiveLanguage(nextLang);
    setLanguage(nextLang);
    showToast('info', nextLang === 'en' ? 'Switched language to English' : 'Đã chuyển ngôn ngữ sang Tiếng Việt');
  };

  const handleBoardChange = (nextBoardId: BoardId) => {
    setActiveBoard(nextBoardId);
    setBoardId(nextBoardId);
    const nextBoard = getBoardById(nextBoardId);
    showToast('info', t.toasts.boardSwitched(nextBoard.name));
  };

  const handleCodeChange = useCallback(
    (code: string, workspaceState: Record<string, unknown>) => {
      setPythonCode(code);
      setCurrentWorkspaceState(workspaceState);
      saveAutosave(serializeProject(projectName, boardId, workspaceState));
    },
    [projectName, boardId],
  );

  const handleConnectToggle = async () => {
    const usbClient = serialClientRef.current;
    const wifiClient = wifiClientRef.current;
    const repl = replRef.current;
    if (!usbClient || !repl) return;
    try {
      if (usbClient.isConnected()) {
        usbClient.setAutoConnectEnabled(false);
        await usbClient.disconnect();
        showToast('info', t.toasts.disconnected);
      } else {
        if (wifiClient?.isConnected()) {
          await wifiClient.disconnect();
        }
        repl.setTransport(usbClient);
        setConnectionMode('usb');
        await usbClient.connect(115200);
        setShowSerialMonitor(true);
        showToast('success', t.toasts.connected);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes('no port selected')) {
        showToast('error', t.toasts.connectFailed(msg));
      }
    }
  };

  const handleConnectWifiOta = async (host: string, port: number, password: string) => {
    const usbClient = serialClientRef.current;
    const wifiClient = wifiClientRef.current;
    const repl = replRef.current;
    if (!wifiClient || !repl) return;

    if (usbClient?.isConnected()) {
      await usbClient.disconnect();
    }
    repl.setTransport(wifiClient);
    setConnectionMode('wifi');
    await wifiClient.connect({ host, port, password });
    setShowSerialMonitor(true);
    showToast(
      'success',
      language === 'en' ? `Connected wirelessly to ${host}!` : `Đã kết nối Wi-Fi OTA tới ${host}!`,
    );
  };

  const handleDisconnectWifiOta = async () => {
    const wifiClient = wifiClientRef.current;
    if (!wifiClient) return;
    await wifiClient.disconnect();
    showToast('info', language === 'en' ? 'Wi-Fi OTA disconnected.' : 'Đã ngắt kết nối Wi-Fi OTA.');
  };

  const handleProvisionUsbOta = async (config: WirelessBootConfig, otaPass: string) => {
    const usbClient = serialClientRef.current;
    const repl = replRef.current;
    if (!usbClient || !repl) return;
    repl.setTransport(usbClient);
    setConnectionMode('usb');
    setShowSerialMonitor(true);
    await repl.provisionWirelessOta(config, otaPass);
  };

  const handleRunRam = async () => {
    const repl = replRef.current;
    if (!repl) return;
    try {
      setShowSerialMonitor(true);
      await repl.runInRam(pythonCode);
      showToast('success', t.toasts.runSuccess);
    } catch (err) {
      if (err instanceof NoMicroPythonError) {
        setMissingMpPrompt(true);
        setShowFirmwareModal(true);
      }
      showToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleUploadMainPy = async () => {
    const repl = replRef.current;
    if (!repl) return;
    try {
      setShowSerialMonitor(true);
      await repl.uploadMainPy(pythonCode);
      showToast('success', t.toasts.uploadSuccess);
    } catch (err) {
      if (err instanceof NoMicroPythonError) {
        setMissingMpPrompt(true);
        setShowFirmwareModal(true);
      }
      showToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleStop = async () => {
    const repl = replRef.current;
    if (!repl) return;
    try {
      await repl.stopProgram();
      showToast('info', t.toasts.stopped);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleSoftReset = async () => {
    const repl = replRef.current;
    if (!repl) return;
    try {
      await repl.softReset();
      showToast('info', t.toasts.softReset);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleSendSerialLine = async (line: string) => {
    const transport = replRef.current?.getTransport();
    if (!transport) return;
    try {
      await transport.writeText(`${line}\r\n`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleDownloadIno = () => {
    const blob = new Blob([pythonCode], { type: 'text/x-c++src;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'sketch'}.ino`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      'success',
      language === 'en' ? 'Downloaded Arduino sketch (.ino)!' : 'Đã tải xuống file Arduino (.ino)!',
    );
  };

  const handleSaveProject = () => {
    const state = workspaceRef.current?.getWorkspaceState() ?? {};
    const project = serializeProject(projectName, boardId, state);
    downloadProjectFile(project);
    showToast('success', t.toasts.saved(project.name));
  };

  const handleLoadProjectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const project = parseProjectJson(text);
      setActiveBoard(project.boardId);
      setBoardId(project.boardId);
      setProjectName(project.name);
      setTimeout(() => {
        workspaceRef.current?.loadWorkspaceState(project.workspaceState);
      }, 20);
      showToast('success', t.toasts.opened(project.name));
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t.toasts.openError);
    }
  };

  const handleSelectSample = (sample: SampleProject) => {
    const state = sample.buildWorkspaceState(board);
    const localizedTitle = sample.title[language];
    setProjectName(localizedTitle.replace(/^\d+\.\s*/, ''));
    workspaceRef.current?.loadWorkspaceState(state);
    setShowSamplesModal(false);
    showToast('success', t.toasts.sampleLoaded(localizedTitle));
  };

  const lineCount = useMemo(() => (pythonCode ? pythonCode.split('\n').length : 0), [pythonCode]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F5F6F4]">
      <HeaderBar
        language={language}
        onLanguageChange={handleLanguageChange}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        projectName={projectName}
        onProjectNameChange={setProjectName}
        board={board}
        onBoardChange={handleBoardChange}
        connectionStatus={connectionStatus}
        connectionMode={connectionMode}
        connectionDetail={connectionDetail}
        webSerialSupported={webSerialSupported}
        showCodePanel={rightPanelTab === 'code'}
        showWiringPanel={rightPanelTab === 'wiring'}
        showSerialMonitor={showSerialMonitor}
        onToggleCodePanel={() => setRightPanelTab((cur) => (cur === 'code' ? null : 'code'))}
        onToggleWiringPanel={() => setRightPanelTab((cur) => (cur === 'wiring' ? null : 'wiring'))}
        onToggleSerialMonitor={() => setShowSerialMonitor((v) => !v)}
        onConnectToggle={handleConnectToggle}
        onOpenWirelessOta={() => setShowWirelessModal(true)}
        onRunRam={handleRunRam}
        onUploadMainPy={handleUploadMainPy}
        onDownloadIno={handleDownloadIno}
        onStop={handleStop}
        onOpenSamples={() => setShowSamplesModal(true)}
        onOpenFirmware={() => {
          setMissingMpPrompt(false);
          setShowFirmwareModal(true);
        }}
        onSaveProject={handleSaveProject}
        onLoadProjectClick={() => fileInputRef.current?.click()}
      />

      {!webSerialSupported && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            {t.banner.noWebSerialPrefix} <strong>Web Serial API</strong>
            {t.banner.noWebSerialMiddle} <code>main.py</code>
            {t.banner.noWebSerialSuffix}
          </span>
        </div>
      )}

      {/* Main Workspace Area */}
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1">
          {/* Blockly Workspace (kept mounted when hidden so Blockly state & undo history stay intact) */}
          <div
            className={`min-w-0 ${
              viewMode === 'wokwi'
                ? 'hidden'
                : viewMode === 'split'
                  ? 'w-1/2 border-r border-[#E2E5E0]'
                  : 'flex-1'
            }`}
          >
            <BlocklyWorkspace
              ref={workspaceRef}
              board={board}
              language={language}
              initialState={initialWorkspaceState}
              onCodeChange={handleCodeChange}
            />
          </div>

          {/* Interactive Wokwi Circuit Workbench */}
          {viewMode !== 'blocks' && (
            <div className="min-w-0 flex-1">
              <WokwiWorkbench
                language={language}
                board={board}
                workspaceState={currentWorkspaceState}
                onSerialOutput={(chunk) => {
                  setShowSerialMonitor(true);
                  setSerialLogs((prev) => {
                    const next = prev + chunk;
                    return next.length > 30000 ? next.slice(-30000) : next;
                  });
                }}
              />
            </div>
          )}

          {rightPanelTab !== null && (
            <div className="fixed inset-y-12 right-0 z-30 flex w-full max-w-[440px] shrink-0 flex-col border-l border-[#E2E5E0] bg-white shadow-lg lg:static lg:z-auto lg:w-[390px] lg:border-l-0 lg:shadow-none xl:w-[440px]">
              {/* Precision 2-Tab Switcher above Right Panel */}
              <div className="grid h-8 shrink-0 grid-cols-2 border-b border-l border-[#E2E5E0] bg-[#F5F6F4] text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setRightPanelTab('code')}
                  className={`border-r border-[#E2E5E0] transition ${
                    rightPanelTab === 'code'
                      ? 'bg-white font-semibold text-[#141615]'
                      : 'text-[#5C615E] hover:bg-[#FAFBF9] hover:text-[#141615]'
                  }`}
                >
                  {board.codeTarget === 'arduino-cpp' ? 'Code C++ (.ino)' : 'Code Python (.py)'}
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('wiring')}
                  className={`transition ${
                    rightPanelTab === 'wiring'
                      ? 'bg-white font-semibold text-[#0F766E]'
                      : 'text-[#5C615E] hover:bg-[#FAFBF9] hover:text-[#141615]'
                  }`}
                >
                  {language === 'en' ? 'Wiring Diagram' : 'Sơ đồ nối dây'}
                </button>
              </div>

              <div className="min-h-0 flex-1">
                {rightPanelTab === 'code' ? (
                  <CodePanel language={language} code={pythonCode} board={board} />
                ) : (
                  <WiringPanel
                    language={language}
                    board={board}
                    projectName={projectName}
                    workspaceState={currentWorkspaceState}
                    onCloseMobile={() => setRightPanelTab(null)}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {showSerialMonitor && (
          <SerialMonitor
            language={language}
            logs={serialLogs}
            status={connectionStatus}
            statusDetail={connectionDetail}
            onSendLine={handleSendSerialLine}
            onSoftReset={handleSoftReset}
            onClear={() => setSerialLogs('')}
            onClose={() => setShowSerialMonitor(false)}
          />
        )}
      </main>

      <StatusBar
        language={language}
        board={board}
        connectionStatus={connectionStatus}
        connectionDetail={connectionDetail}
        lineCount={lineCount}
      />

      {/* Hidden File Input for Project Loading */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.esp32blockly.json"
        className="hidden"
        onChange={handleLoadProjectFile}
      />

      {/* Modals */}
      {showSamplesModal && (
        <SamplesModal
          language={language}
          board={board}
          onSelectSample={handleSelectSample}
          onClose={() => setShowSamplesModal(false)}
        />
      )}

      {showFirmwareModal && (
        <FirmwareModal
          language={language}
          board={board}
          existingPort={serialClientRef.current?.getLastPort()}
          missingMicroPythonPrompt={missingMpPrompt}
          isConnectedToSerial={
            connectionMode === 'usb' && (connectionStatus === 'connected' || connectionStatus === 'busy')
          }
          onDisconnectSerial={async () => {
            await serialClientRef.current?.disconnect();
          }}
          onReconnectAndUpload={async () => {
            setShowFirmwareModal(false);
            setMissingMpPrompt(false);
            const usbClient = serialClientRef.current;
            const repl = replRef.current;
            if (!usbClient || !repl) return;
            try {
              repl.setTransport(usbClient);
              setConnectionMode('usb');
              await usbClient.connect(115200, true);
              setShowSerialMonitor(true);
              await repl.uploadMainPy(pythonCode);
              showToast('success', t.toasts.uploadSuccess);
            } catch (err) {
              showToast('error', err instanceof Error ? err.message : String(err));
            }
          }}
          onClose={() => {
            setShowFirmwareModal(false);
            setMissingMpPrompt(false);
          }}
        />
      )}

      {showWirelessModal && (
        <WirelessOtaModal
          language={language}
          board={board}
          isWifiConnected={
            connectionMode === 'wifi' && (connectionStatus === 'connected' || connectionStatus === 'busy')
          }
          connectedHost={wifiClientRef.current?.getHostLabel() || ''}
          isUsbConnected={
            connectionMode === 'usb' && (connectionStatus === 'connected' || connectionStatus === 'busy')
          }
          detectedOtaIp={detectedOtaIp}
          onConnectWifi={handleConnectWifiOta}
          onDisconnectWifi={handleDisconnectWifiOta}
          onConnectUsb={async () => {
            const usbClient = serialClientRef.current;
            const repl = replRef.current;
            if (!usbClient || !repl) return;
            repl.setTransport(usbClient);
            setConnectionMode('usb');
            await usbClient.connect(115200);
            setShowSerialMonitor(true);
          }}
          onProvisionUsbOta={handleProvisionUsbOta}
          onClose={() => setShowWirelessModal(false)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed right-4 bottom-10 z-50 rounded-md border px-3.5 py-2 text-xs font-medium shadow-sm ${
            toast.type === 'success'
              ? 'border-[#B7DFC5] bg-[#F1FAF4] text-[#156A36]'
              : toast.type === 'error'
                ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                : 'border-[#2F3330] bg-[#141615] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
