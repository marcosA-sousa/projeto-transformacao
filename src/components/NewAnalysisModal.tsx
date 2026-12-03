import { useState } from 'react';
import { FileSpreadsheet, Play, X } from 'lucide-react';
import { BusLineMetric, ScenarioMode } from '../types/transit';

interface NewAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  lines: BusLineMetric[];
  currentScenario: ScenarioMode;
  onStartAnalysis: (payload: {
    baseName: string;
    scenario: ScenarioMode;
    focusLine: string;
    goToAudit: boolean;
  }) => void;
}

export function NewAnalysisModal({
  isOpen,
  onClose,
  lines,
  currentScenario,
  onStartAnalysis,
}: NewAnalysisModalProps) {
  const [baseName, setBaseName] = useState('Viação Metropolitana Sul');
  const [scenario, setScenario] = useState<ScenarioMode>(currentScenario);
  const [focusLine, setFocusLine] = useState('all');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nova-analise-title"
    >
      <div className="w-full max-w-lg bg-surface-container border border-outline rounded-lg shadow-xl flex flex-col">
        <header className="px-6 py-4 border-b border-outline flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-primary-container text-primary flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="nova-analise-title"
                className="font-headline text-lg font-semibold text-on-surface"
              >
                Nova Análise Operacional
              </h2>
              <p className="text-xs text-on-surface-variant">
                Configure o lote de quadros para auditoria CLT e cálculo de KM morta.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="w-8 h-8 rounded flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onStartAnalysis({
              baseName: baseName.trim() || 'Viação Metropolitana Sul',
              scenario,
              focusLine,
              goToAudit: true,
            });
            onClose();
          }}
          className="p-6 flex flex-col gap-4"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-on-surface">
              Empresa / Garagem de Origem
            </span>
            <input
              type="text"
              value={baseName}
              onChange={(e) => setBaseName(e.target.value)}
              className="rounded bg-surface border border-outline text-on-surface text-sm px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface">
                Cenário de Jornada
              </span>
              <select
                value={scenario}
                onChange={(e) => setScenario(e.target.value as ScenarioMode)}
                className="rounded bg-surface border border-outline text-on-surface text-sm px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                <option value="5x2">Simulação 5x2</option>
                <option value="6x1">Cenário Atual 6x1</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-on-surface">
                Escopo de Linhas
              </span>
              <select
                value={focusLine}
                onChange={(e) => setFocusLine(e.target.value)}
                className="rounded bg-surface border border-outline text-on-surface text-sm px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                <option value="all">Todas as Linhas (12)</option>
                {lines.map((line) => (
                  <option key={line.id} value={line.id}>
                    Linha {line.code} — {line.shortName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="p-3 rounded bg-surface-container-low border border-outline text-xs text-on-surface-variant">
            Ao iniciar, você poderá importar planilhas (.xlsx, .csv, .pdf) ou revisar as tabelas já carregadas na Auditoria de Quadros.
          </div>

          <footer className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-surface-container text-on-surface border border-outline hover:bg-surface-container-low text-[13px] font-semibold transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-on-primary-container text-[13px] font-semibold transition-colors"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Abrir Auditoria</span>
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
