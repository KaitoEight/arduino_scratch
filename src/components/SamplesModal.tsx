import { ArrowUpRight, X } from 'lucide-react';
import type { BoardConfig } from '../boards';
import { getTranslations, type Language } from '../i18n';
import { SAMPLE_PROJECTS, type SampleProject } from '../projects/samples';

interface SamplesModalProps {
  language: Language;
  board: BoardConfig;
  onSelectSample: (sample: SampleProject) => void;
  onClose: () => void;
}

export function SamplesModal({ language, board, onSelectSample, onClose }: SamplesModalProps) {
  const t = getTranslations(language).samplesModal;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/45 p-4">
      <div className="flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[#D8DCD6] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E5E0] bg-[#FAFBF9] px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-[#141615]">{t.title}</h3>
            <p className="mt-0.5 text-xs text-[#5C615E]">
              {t.subtitlePrefix}{' '}
              <span className="font-mono font-medium text-[#141615]">{board.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#5C615E] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid divide-y divide-[#ECEEE9] overflow-y-auto sm:grid-cols-2 sm:divide-y-0 sm:gap-px sm:bg-[#E2E5E0]">
          {SAMPLE_PROJECTS.map((sample) => (
            <div
              key={sample.id}
              className="flex flex-col justify-between bg-white p-4 transition hover:bg-[#FAFBF9]"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="text-[13px] font-semibold text-[#141615]">{sample.title[language]}</h4>
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#5C615E]">
                    {t.levels[sample.level]}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4A4F4C]">{sample.description[language]}</p>
                <p className="mt-2.5 border-l-2 border-[#D8DCD6] pl-2.5 text-[11px] leading-relaxed text-[#5C615E]">
                  <span className="font-medium text-[#141615]">{t.wiringLabel}</span>{' '}
                  {sample.wiringNote[language]}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectSample(sample)}
                className="mt-3.5 flex w-fit items-center gap-1 rounded border border-[#D8DCD6] bg-white px-2.5 py-1 text-xs font-medium text-[#141615] transition hover:border-[#0F766E] hover:text-[#0F766E]"
              >
                <span>{t.openButton}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
