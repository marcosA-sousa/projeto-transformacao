import { Plus } from 'lucide-react';
import { BusLineMetric, ScenarioMode } from '../types/transit';

interface TopHeaderProps {
  scenario: ScenarioMode;
  onScenarioChange: (scenario: ScenarioMode) => void;
  selectedLine: string;
  onSelectLine: (lineId: string) => void;
  lines: BusLineMetric[];
  onNewAnalysis: () => void;
  showAllOption?: boolean;
}

export function TopHeader({
  scenario,
  onScenarioChange,
  selectedLine,
  onSelectLine,
  lines,
  onNewAnalysis,
  showAllOption = true,
}: TopHeaderProps) {
  return (
    <header className="h-16 bg-surface-container border-b border-outline px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      {/* Left: Scenario Switcher & Line Selector */}
      <div className="flex items-center gap-4 min-w-0">
        <div
          className="flex items-center gap-1 bg-surface-container-low p-1 rounded border border-outline shrink-0"
          role="group"
          aria-label="Seletor de cenário de jornada"
        >
          <button
            type="button"
            onClick={() => onScenarioChange('6x1')}
            className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              scenario === '6x1'
                ? 'bg-surface-container text-primary border border-outline shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface border border-transparent'
            }`}
          >
            Cenário Atual (6x1)
          </button>
          <button
            type="button"
            onClick={() => onScenarioChange('5x2')}
            className={`px-3 py-1 rounded-sm text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              scenario === '5x2'
                ? 'bg-surface-container text-primary border border-outline shadow-xs'
                : 'text-on-surface-variant hover:text-on-surface border border-transparent'
            }`}
          >
            Simulação (5x2)
          </button>
        </div>

        <label className="inline-flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-on-surface-variant hidden md:inline whitespace-nowrap">
            Linha:
          </span>
          <select
            value={selectedLine}
            onChange={(e) => onSelectLine(e.target.value)}
            aria-label="Selecionar linha de ônibus"
            className="rounded bg-surface-container border border-outline text-on-surface text-[13px] py-1.5 pl-3 pr-8 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none max-w-[260px] truncate"
          >
            {showAllOption && <option value="all">Todas as Linhas (12)</option>}
            {lines.map((line) => (
              <option key={line.id} value={line.id}>
                {line.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Right: Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-150 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Nova Análise</span>
        </button>
      </div>
    </header>
  );
}
