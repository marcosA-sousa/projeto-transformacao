import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Wand2 } from 'lucide-react';
import {
  formatBRL,
  formatIntBR,
  formatNumberBR,
} from '../data/transitData';
import {
  BusLineMetric,
  CompanyRules,
  GanttBlock,
  ScaleModel,
  ScenarioMode,
} from '../types/transit';
import {
  exportScheduleToCSV,
  generateSchedule,
} from '../utils/scheduleGenerator';

interface BuilderViewProps {
  selectedLine: string;
  lines: BusLineMetric[];
  rules: CompanyRules;
  scenario: ScenarioMode;
  preloadedTableCar?: string | null;
}

export function BuilderView({
  selectedLine,
  lines,
  rules,
  scenario,
  preloadedTableCar,
}: BuilderViewProps) {
  const activeLine =
    lines.find((l) => l.id === selectedLine) ??
    lines.find((l) => l.id === '208') ??
    lines[0];

  const [lineName, setLineName] = useState(activeLine.name);
  const [avgTripMinutes, setAvgTripMinutes] = useState(activeLine.avgTripMinutes);
  const [availableFleet, setAvailableFleet] = useState(activeLine.vehicles);
  const [garageDistanceKm, setGarageDistanceKm] = useState(
    activeLine.garageDistanceKm
  );
  const [scaleModel, setScaleModel] = useState<ScaleModel>(
    scenario === '6x1' ? '5x2-6h' : '5x2-8h'
  );
  const [minInterjornadaHours, setMinInterjornadaHours] = useState(
    rules.minInterjornadaHours
  );
  const [intrajornadaMode, setIntrajornadaMode] = useState<'1h' | 'frac'>('1h');
  const [enableCasamentos, setEnableCasamentos] = useState(true);
  const [simulationVersion, setSimulationVersion] = useState(1);
  const [selectedBlock, setSelectedBlock] = useState<{
    track: string;
    block: GanttBlock;
  } | null>(null);
  const [generationBanner, setGenerationBanner] = useState<string | null>(null);

  useEffect(() => {
    setLineName(activeLine.name);
    setAvgTripMinutes(activeLine.avgTripMinutes);
    setAvailableFleet(activeLine.vehicles);
    setGarageDistanceKm(activeLine.garageDistanceKm);
  }, [activeLine.id]);

  useEffect(() => {
    setMinInterjornadaHours(rules.minInterjornadaHours);
  }, [rules.minInterjornadaHours]);

  const scheduleResult = useMemo(
    () =>
      generateSchedule({
        line: activeLine,
        lineName,
        avgTripMinutes,
        availableFleet,
        garageDistanceKm,
        scaleModel,
        minInterjornadaHours,
        intrajornadaMin: rules.minIntrajornadaMin,
        intrajornadaMode,
        enableCasamentos,
        rules,
        preloadedCar: preloadedTableCar,
      }),
    [
      activeLine,
      lineName,
      avgTripMinutes,
      availableFleet,
      garageDistanceKm,
      scaleModel,
      minInterjornadaHours,
      rules,
      intrajornadaMode,
      enableCasamentos,
      preloadedTableCar,
      simulationVersion,
    ]
  );

  const costDeltaPct =
    scheduleResult.baselineCostPerKm > 0
      ? ((scheduleResult.estimatedCostPerKm - scheduleResult.baselineCostPerKm) /
          scheduleResult.baselineCostPerKm) *
        100
      : 0;

  function handleGenerateSchedule() {
    setSimulationVersion((v) => v + 1);
    setSelectedBlock(null);
    setGenerationBanner(
      `Quadro gerado com ${scheduleResult.tracks.length} veículos exibidos (frota ${availableFleet}), ${
        enableCasamentos
          ? `${scheduleResult.totalCasamentos} casamentos encaixados`
          : 'sem viagens suplementares'
      } e interjornada mínima de ${minInterjornadaHours}h.`
    );
  }

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6">
      {/* Page Title & Export CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[22px] leading-7 font-bold tracking-tight text-on-surface text-balance">
            Construtor de Horários &amp; Casamentos
          </h1>
          <p className="text-sm text-on-surface-variant text-pretty">
            Simule quadros de horários compatíveis com a transição do fim da 6x1 e encaixe viagens suplementares para reduzir ociosidade e KM morta.
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportScheduleToCSV(lineName, scheduleResult)}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded bg-surface-container text-on-surface border border-outline hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
          <span>Exportar quadro gerado (.csv)</span>
        </button>
      </div>

      {/* Two-Column Builder Split */}
      <div className="grid grid-cols-12 gap-6 items-start">
        {/* Left Column: Configuration Form */}
        <section
          aria-label="Configuração do Quadro"
          className="col-span-12 xl:col-span-4 bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-5"
        >
          <header className="pb-3 border-b border-outline">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Parâmetros da Simulação
            </h2>
            <p className="text-[13px] text-on-surface-variant">
              Configure a linha e as regras trabalhistas aplicáveis.
            </p>
          </header>

          {/* Group 1 */}
          <fieldset className="flex flex-col gap-3">
            <legend className="text-xs font-semibold text-on-surface uppercase tracking-wider mb-1">
              1. Dados da Linha
            </legend>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-on-surface-variant">
                Nome / Número da Linha
              </span>
              <input
                type="text"
                value={lineName}
                onChange={(e) => setLineName(e.target.value)}
                className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  Tempo médio (min)
                </span>
                <input
                  type="number"
                  min={15}
                  max={180}
                  value={avgTripMinutes}
                  onChange={(e) => setAvgTripMinutes(Math.max(15, Number(e.target.value) || 45))}
                  className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  Qtd. de veículos
                </span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={availableFleet}
                  onChange={(e) => setAvailableFleet(Math.max(1, Number(e.target.value) || 10))}
                  className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-on-surface-variant">
                Distância da garagem ao terminal (km)
              </span>
              <input
                type="number"
                step="0.5"
                min={0.5}
                max={60}
                value={garageDistanceKm}
                onChange={(e) =>
                  setGarageDistanceKm(Math.max(0.5, Number(e.target.value) || 5))
                }
                className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>
          </fieldset>

          {/* Group 2 */}
          <fieldset className="flex flex-col gap-3 pt-3 border-t border-outline">
            <legend className="text-xs font-semibold text-on-surface uppercase tracking-wider mb-1">
              2. Regras Legislativas (CLT)
            </legend>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-on-surface-variant">
                Regime de Escala
              </span>
              <select
                value={scaleModel}
                onChange={(e) => setScaleModel(e.target.value as ScaleModel)}
                className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                <option value="5x2-8h">5x2 — Turnos de 8h (40h/44h)</option>
                <option value="4x3-10h">4x3 — Turnos estendidos (10h)</option>
                <option value="5x2-6h">Turnos de 6h contínuos (36h)</option>
                <option value="8h-padrao">Turnos de 8h com revezamento</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  Interjornada mín. (h)
                </span>
                <input
                  type="number"
                  min={8}
                  max={16}
                  step="0.5"
                  value={minInterjornadaHours}
                  onChange={(e) =>
                    setMinInterjornadaHours(Number(e.target.value) || 11)
                  }
                  className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface-variant">
                  Regra de Intervalos
                </span>
                <select
                  value={intrajornadaMode}
                  onChange={(e) =>
                    setIntrajornadaMode(e.target.value as '1h' | 'frac')
                  }
                  className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                >
                  <option value="1h">
                    {rules.minIntrajornadaMin} min fixa
                  </option>
                  <option value="frac">Fracionada (CCT)</option>
                </select>
              </label>
            </div>
          </fieldset>

          {/* Toggle: Gerar Casamentos */}
          <div className="p-3 rounded bg-success-container/60 border border-success/30 flex items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <p className="text-[13px] font-medium text-on-surface">
                Gerar Casamentos (viagens suplementares)
              </p>
              <p className="text-xs text-on-surface-variant">
                Aproveita janelas ociosas para reduzir KM morta.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enableCasamentos}
              aria-label="Gerar Casamentos (viagens suplementares)"
              onClick={() => setEnableCasamentos((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                enableCasamentos ? 'bg-success' : 'bg-outline-strong'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-surface-container transition duration-150 ${
                  enableCasamentos ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={handleGenerateSchedule}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded bg-primary text-on-primary hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-150 text-[13px] font-semibold cursor-pointer"
          >
            <Wand2 className="w-4 h-4" aria-hidden="true" />
            <span>Gerar Quadro de Horários</span>
          </button>

          {generationBanner && (
            <p className="text-xs text-on-success-container bg-success-container px-3 py-2 rounded border border-success/20">
              {generationBanner}
            </p>
          )}
        </section>

        {/* Right Column: Visual Gantt Preview & Financial Summary */}
        <section
          aria-label="Prévia Visual do Quadro Gerado"
          className="col-span-12 xl:col-span-8 bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-5"
        >
          <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Grade Horária Simulada — Linha {activeLine.code}
                </h2>
                {scheduleResult.cltCompliant ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-success-container text-on-success-container border border-success/20 text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                    <span>CLT 100% Conforme</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-error-container text-on-error-container border border-error/25 text-xs font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 text-error" aria-hidden="true" />
                    <span>Interjornada &lt; {rules.minInterjornadaHours}h</span>
                  </span>
                )}
              </div>
              <p className="text-[13px] text-on-surface-variant">
                Linha do tempo por veículo/motorista (05:00 às 19:00) · Simulação #{simulationVersion} · Clique nos blocos para detalhes.
              </p>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-primary inline-block" aria-hidden="true" />
                <span className="text-xs font-medium text-on-surface-variant">
                  Viagem Normal
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-sm bg-surface-container-low border border-outline-strong inline-block"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-on-surface-variant">
                  Intervalo (Intrajornada)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-sm bg-success-container border border-success inline-block"
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-on-success-container">
                  Casamento (Suplementar)
                </span>
              </div>
            </div>
          </header>

          {/* Gantt Timeline */}
          <div className="overflow-x-auto">
            <div className="min-w-[680px] flex flex-col gap-3">
              {/* Hour Header */}
              <div className="grid grid-cols-12 items-center border-b border-outline pb-1.5">
                <div className="col-span-3">
                  <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">
                    Veículo / Motorista
                  </span>
                </div>
                <div className="col-span-9 grid grid-cols-7 text-left">
                  {['05:00', '07:00', '09:00', '11:00', '13:00', '15:00', '17:00'].map(
                    (hour) => (
                      <span
                        key={hour}
                        className="text-[11px] font-semibold text-muted tabular-nums"
                      >
                        {hour}
                      </span>
                    )
                  )}
                </div>
              </div>

              {/* Vehicle Tracks */}
              {scheduleResult.tracks.map((track, idx) => (
                <div
                  key={track.id}
                  className={`grid grid-cols-12 items-center py-1.5 ${
                    idx < scheduleResult.tracks.length - 1
                      ? 'border-b border-outline'
                      : ''
                  }`}
                >
                  <div className="col-span-3 pr-2 flex flex-col">
                    <span className="text-[13px] font-semibold text-on-surface tabular-nums">
                      {track.vehicleLabel}
                    </span>
                    <span className="text-[13px] text-on-surface-variant">
                      {track.driverName}
                    </span>
                  </div>
                  <div className="col-span-9 flex items-center gap-1 h-10">
                    {track.blocks.map((block) => {
                      if (block.type === 'gap') {
                        return (
                          <div
                            key={block.id}
                            style={{ width: `${block.widthPct}%` }}
                            className="shrink-0"
                          />
                        );
                      }

                      const blockClasses =
                        block.type === 'trip'
                          ? 'bg-primary text-on-primary hover:bg-on-primary-container'
                          : block.type === 'break'
                          ? 'bg-surface-container-low border border-outline-strong text-on-surface-variant hover:bg-outline/40'
                          : 'bg-success-container border border-success text-on-success-container hover:bg-success/20';

                      return (
                        <button
                          key={block.id}
                          type="button"
                          onClick={() =>
                            setSelectedBlock({
                              track: `${track.vehicleLabel} · ${track.driverName}`,
                              block,
                            })
                          }
                          style={{ width: `${block.widthPct}%` }}
                          className={`h-8 rounded-sm px-1.5 flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${blockClasses}`}
                        >
                          <span className="text-[11px] font-semibold tabular-nums truncate">
                            {block.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Clicked Block Detail Strip */}
          {selectedBlock && (
            <div className="px-3.5 py-2.5 rounded bg-primary-container/60 border border-primary/20 flex flex-wrap items-center justify-between gap-2 text-xs text-on-primary-container">
              <div>
                <span className="font-semibold">{selectedBlock.track}</span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>{selectedBlock.block.detail || selectedBlock.block.label}</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBlock(null)}
                className="font-semibold hover:underline cursor-pointer"
              >
                Fechar
              </button>
            </div>
          )}

          {/* Automatic Financial Summary Footer */}
          <footer className="border-t border-outline grid grid-cols-12 gap-3 bg-surface-container-low rounded-lg p-4">
            <div className="col-span-12 sm:col-span-6 lg:col-span-3 flex flex-col gap-1">
              <span className="text-xs font-medium text-on-surface-variant">
                Custo estimado / km
              </span>
              <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                R$ {formatBRL(scheduleResult.estimatedCostPerKm)}/km
              </span>
              <span
                className={`text-xs font-medium tabular-nums ${
                  costDeltaPct <= 0
                    ? 'text-on-success-container'
                    : 'text-on-warning-container'
                }`}
              >
                {costDeltaPct > 0 ? '+' : ''}
                {formatNumberBR(costDeltaPct)}% vs base atual
              </span>
            </div>

            <div className="col-span-12 sm:col-span-6 lg:col-span-3 flex flex-col gap-1">
              <span className="text-xs font-medium text-on-surface-variant">
                Receita estimada / km
              </span>
              <span className="font-headline text-lg font-semibold text-on-success-container tabular-nums">
                R$ {formatBRL(scheduleResult.estimatedRevenuePerKm)}/km
              </span>
              <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                Tarifa base R$ {formatBRL(rules.avgFare)}
              </span>
            </div>

            <div className="col-span-12 sm:col-span-6 lg:col-span-3 flex flex-col gap-1">
              <span className="text-xs font-medium text-on-surface-variant">
                Saldo operacional
              </span>
              <span
                className={`font-headline text-lg font-semibold tabular-nums ${
                  scheduleResult.operationalBalancePerKm >= 0
                    ? 'text-on-success-container'
                    : 'text-error'
                }`}
              >
                {scheduleResult.operationalBalancePerKm >= 0 ? '+' : ''}R${' '}
                {formatBRL(scheduleResult.operationalBalancePerKm)}/km
              </span>
              <span className="text-xs font-medium text-on-surface-variant tabular-nums">
                {scheduleResult.totalCasamentos} casamentos na frota
              </span>
            </div>

            <div className="col-span-12 sm:col-span-6 lg:col-span-3 flex flex-col gap-1">
              <span className="text-xs font-medium text-on-surface-variant">
                KM morta projetada
              </span>
              <span className="font-headline text-lg font-semibold text-on-surface tabular-nums">
                {formatNumberBR(scheduleResult.projectedDeadheadPct)}% (
                {formatIntBR(scheduleResult.projectedDeadheadKm)} km)
              </span>
              <span
                className={`text-xs font-medium tabular-nums ${
                  enableCasamentos
                    ? 'text-on-success-container'
                    : 'text-on-warning-container'
                }`}
              >
                {enableCasamentos
                  ? `-${formatIntBR(scheduleResult.deadheadSavedKmMonth)} km/mês`
                  : 'Sem encaixes'}
              </span>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
}
