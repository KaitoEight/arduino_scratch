import { cpp } from '@codemirror/lang-cpp';
import { python } from '@codemirror/lang-python';
import CodeMirror from '@uiw/react-codemirror';
import { Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import type { BoardConfig } from '../boards';
import { getTranslations, type Language } from '../i18n';

interface CodePanelProps {
  language: Language;
  code: string;
  board: BoardConfig;
}

export function CodePanel({ language, code, board }: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const t = getTranslations(language).codePanel;
  const isArduino = board.codeTarget === 'arduino-cpp';
  const fileName = isArduino ? 'sketch.ino' : 'main.py';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may fail in non-secure contexts
    }
  };

  const handleDownloadCode = () => {
    const mime = isArduino ? 'text/x-c++src;charset=utf-8' : 'text/x-python;charset=utf-8';
    const blob = new Blob([code], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside className="flex h-full w-full flex-col border-l border-[#E2E5E0] bg-white">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#E2E5E0] bg-[#FAFBF9] px-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-[#141615]">{fileName}</span>
          <span className="rounded border border-[#E2E5E0] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5C615E]">
            {isArduino ? 'C++' : 'MicroPython'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#4A4F4C] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#0F766E]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? t.copied : t.copy}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCode}
            className="flex items-center gap-1 rounded px-2 py-1 font-mono text-xs font-medium text-[#4A4F4C] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
            title={isArduino ? 'Download sketch.ino' : t.downloadTitle}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isArduino ? '.ino' : '.py'}</span>
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <CodeMirror
          value={code}
          height="100%"
          extensions={[isArduino ? cpp() : python()]}
          editable={false}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLine: false,
            foldGutter: false,
          }}
        />
      </div>
    </aside>
  );
}
