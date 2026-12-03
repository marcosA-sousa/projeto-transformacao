import {
  Activity,
  Banknote,
  GitMerge,
  Route,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatBRL,
  formatIntBR,
  formatNumberBR,
} from '../data/transitData';
import {
  AuditRow,
  AuditStatus,
  BusLineMetric,
  CompanyRules,
  KpiCategory,
  ScenarioMode,
} from '../types/transit';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  scenario: ScenarioMode;
  selectedLine: string;
  lines: BusLineMetric[];
  auditRows: AuditRow[];
  rules: CompanyRules;
  categories: KpiCategory[];
  onEditCategories: () => void;
  onOpenLineDetails: (lineId: string) => void;
}

interface ChartDatum {
  id: string;
  name: string;
  shortName: string;
  receitaKm: number;
  custoKm: number;
  kmMortaPct: number;
}

export function DashboardView({
  scenario,
  selectedLine,
  lines,
  auditRows,
  rules,
  categories,
  onEditCategories,
  onOpenLineDetails,
}: DashboardViewProps) {
  const is5x2 = scenario === '5x2';
  const visibleLines =
    selectedLine === 'all'
      ? lines
      : lines.filter((line) => line.id === selectedLine);

  const baseCompanyCost =
    rules.fuelCostPerKm + rules.maintenanceCostPerKm + rules.laborCostPerKm;
  const costMultiplier = baseCompanyCost / 6.58;
  const revMultiplier = rules.avgRevenuePerKm / 7.94;

  // Dynamic audit-aware line metrics
  const computedLines = lines.map((line) => {
    const lineAuditErrors = auditRows.filter(
      (r) => r.lineCode === line.code && r.status === 'error'
    ).length;
    const baseAlerts = is5x2
      ? Math.max(line.alerts5x2, lineAuditErrors)
      : Math.min(line.alerts6x1, lineAuditErrors > 0 ? line.alerts6x1 + 1 : line.alerts6x1);

    const deadKm = is5x2 ? line.deadheadKm5x2 : line.deadheadKm6x1;
    const deadPct = is5x2 ? line.deadheadPct5x2 : line.deadheadPct6x1;
    const costKm = Number(
      ((is5x2 ? line.costPerKm5x2 : line.costPerKm6x1) * costMultiplier).toFixed(2)
    );
    const revKm = Number((line.revenuePerKm * revMultiplier).toFixed(2));

    let status: AuditStatus = 'ok';
    if (baseAlerts > 0) {
      status = 'error';
    } else if (deadPct > rules.maxDeadheadPct || costKm > revKm) {
      status = 'warning';
    }

    return {
      ...line,
      alerts: baseAlerts,
      deadKm,
      deadPct,
      costKm,
      revKm,
      status,
    };
  });

  const filteredComputedLines =
    selectedLine === 'all'
      ? computedLines
      : computedLines.filter((l) => l.id === selectedLine);

  const totalAlerts = filteredComputedLines.reduce((acc, l) => acc + l.alerts, 0);
  const affectedLinesCount = filteredComputedLines.filter((l) => l.alerts > 0).length;

  const totalDeadheadKm = filteredComputedLines.reduce(
    (acc, l) => acc + l.deadKm,
    0
  );
  const avgDeadheadPct =
    filteredComputedLines.length > 0
      ? filteredComputedLines.reduce((acc, l) => acc + l.deadPct, 0) /
        filteredComputedLines.length
      : 0;

  const avgCostKm =
    filteredComputedLines.length > 0
      ? filteredComputedLines.reduce((acc, l) => acc + l.costKm, 0) /
        filteredComputedLines.length
      : baseCompanyCost;

  const avgRevKm =
    filteredComputedLines.length > 0
      ? filteredComputedLines.reduce((acc, l) => acc + l.revKm, 0) /
        filteredComputedLines.length
      : rules.avgRevenuePerKm;

  const marginKm = avgRevKm - avgCostKm;
  const marginPct = avgRevKm > 0 ? (marginKm / avgRevKm) * 100 : 0;

  const casamentosCount =
    selectedLine === 'all'
      ? is5x2
        ? 18
        : 9
      : Math.max(
          2,
          Math.round(filteredComputedLines[0].vehicles * (is5x2 ? 0.25 : 0.14))
        );
  const casamentosEconomy = Math.round(
    casamentosCount * 96 * baseCompanyCost
  );

  const isCategoryEnabled = (key: KpiCategory['key']) => {
    const found = categories.find((c) => c.key === key);
    return found ? found.enabled : true;
  };

  const activeCustomCategories = categories.filter(
    (c) => c.key === 'custom' && c.enabled
  );

  const chartData: ChartDatum[] = computedLines.map((l) => ({
    id: l.id,
    name: `Linha ${l.code}`,
    shortName: l.shortName,
    receitaKm: l.revKm,
    custoKm: l.costKm,
    kmMortaPct: l.deadPct,
  }));

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6">
      {/* Page Title & KPI Category Control */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[22px] leading-7 font-bold tracking-tight text-on-surface text-balance">
            Visão Geral da Operação
          </h1>
          <p className="text-sm text-on-surface-variant text-pretty">
            {is5x2
              ? 'Comparativo de conformidade CLT, KM morta e rentabilidade por quilômetro na transição para jornada 5x2.'
              : 'Auditoria operacional da escala vigente (jornada 6x1) com base nos parâmetros configurados.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onEditCategories}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded bg-surface-container text-on-surface border border-outline hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal
            className="w-4 h-4 text-on-surface-variant"
            aria-hidden="true"
          />
          <span>Editar Categorias KPI</span>
        </button>
      </div>

      {/* Row 1: Standard Transport KPI Cards */}
      <section
        aria-label="Indicadores Principais do Setor"
        className="grid grid-cols-12 gap-4 items-stretch"
      >
        {isCategoryEnabled('interjornada') && (
          <article className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-3">
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-xs font-medium text-on-surface-variant truncate">
                  Interjornadas Irregulares
                </span>
                <h2 className="font-headline text-[22px] leading-7 font-bold text-on-surface tabular-nums">
                  {totalAlerts} {totalAlerts === 1 ? 'alerta' : 'alertas'}
                </h2>
              </div>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-error-container text-on-error-container shrink-0">
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div className="flex flex-col gap-1 pt-2 border-t border-outline">
              <span className="text-[13px] text-on-surface-variant tabular-nums">
                &lt; {rules.minInterjornadaHours}h descanso CLT ({affectedLinesCount}{' '}
                {affectedLinesCount === 1 ? 'linha' : 'linhas'})
              </span>
              <span
                className={`text-xs font-medium tabular-nums ${
                  is5x2 ? 'text-error' : 'text-on-surface-variant'
                }`}
              >
                {is5x2
                  ? `+${Math.max(0, totalAlerts - 3)} alertas vs 6x1`
                  : 'Base vigente 6x1'}
              </span>
            </div>
          </article>
        )}

        {isCategoryEnabled('km_morta') && (
          <article className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-3">
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-xs font-medium text-on-surface-variant truncate">
                  KM Morta (Ociosa)
                </span>
                <h2 className="font-headline text-[22px] leading-7 font-bold text-on-surface tabular-nums">
                  {formatIntBR(totalDeadheadKm)} km
                </h2>
              </div>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-warning-container text-on-warning-container shrink-0">
                <Route className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div className="flex flex-col gap-1 pt-2 border-t border-outline">
              <span className="text-[13px] text-on-surface-variant">
                Rodagem sem passageiros/mês
              </span>
              <span className="text-xs font-medium text-on-warning-container tabular-nums">
                {formatNumberBR(avgDeadheadPct)}% da frota (teto{' '}
                {formatNumberBR(rules.maxDeadheadPct, 0)}%)
              </span>
            </div>
          </article>
        )}

        {isCategoryEnabled('margem_km') && (
          <article className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-3">
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-xs font-medium text-on-surface-variant truncate">
                  Receita vs. Custo / KM
                </span>
                <h2 className="font-headline text-[22px] leading-7 font-bold text-on-surface tabular-nums">
                  R$ {formatBRL(avgRevKm)} / {formatBRL(avgCostKm)}
                </h2>
              </div>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-primary-container text-on-primary-container shrink-0">
                <Banknote className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div className="flex flex-col gap-1 pt-2 border-t border-outline">
              <span className="text-[13px] text-on-surface-variant">
                Margem operacional líquida
              </span>
              <span
                className={`text-xs font-medium tabular-nums ${
                  marginKm >= 0 ? 'text-on-success-container' : 'text-error'
                }`}
              >
                {marginKm >= 0 ? '+' : ''}R$ {formatBRL(marginKm)}/km (
                {formatNumberBR(marginPct)}%)
              </span>
            </div>
          </article>
        )}

        {isCategoryEnabled('casamentos') && (
          <article className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-3">
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-xs font-medium text-on-surface-variant truncate">
                  Viagens Suplementares
                </span>
                <h2 className="font-headline text-[22px] leading-7 font-bold text-on-surface tabular-nums">
                  {casamentosCount} encaixes
                </h2>
              </div>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-success-container text-on-success-container shrink-0">
                <GitMerge className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div className="flex flex-col gap-1 pt-2 border-t border-outline">
              <span className="text-[13px] text-on-surface-variant">
                Casamentos sugeridos no quadro
              </span>
              <span className="text-xs font-medium text-on-success-container tabular-nums">
                Economia de R$ {formatIntBR(casamentosEconomy)}/mês
              </span>
            </div>
          </article>
        )}

        {/* Active Custom Categories created in Regras & Parâmetros */}
        {activeCustomCategories.map((cat) => (
          <article
            key={cat.id}
            className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-3"
          >
            <header className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-xs font-medium text-on-surface-variant truncate">
                  {cat.name}
                </span>
                <h2 className="font-headline text-[22px] leading-7 font-bold text-on-surface tabular-nums">
                  {cat.customMetricValue || 'Ativo'}
                </h2>
              </div>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-primary-container text-on-primary-container shrink-0">
                <Activity className="w-4 h-4" aria-hidden="true" />
              </span>
            </header>
            <div className="flex flex-col gap-1 pt-2 border-t border-outline">
              <span className="text-[13px] text-on-surface-variant truncate">
                {cat.customMetricLabel || 'Categoria personalizada'}
              </span>
              <span className="text-xs font-medium text-primary tabular-nums truncate">
                {cat.customMetricSubtext || cat.description}
              </span>
            </div>
          </article>
        ))}
      </section>

      {/* Row 2: Main Comparative Interactive Recharts Chart */}
      <section aria-label="Gráfico Comparativo de Linhas" className="grid grid-cols-12 gap-6">
        <article className="col-span-12 bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-4">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Comparativo por Linha: Receita vs. Custo por KM e Evolução da KM Morta
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Análise financeira direta (R$/km) cruzada com o percentual de quilometragem ociosa entre terminais ({scenario}).
              </p>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-primary inline-block" aria-hidden="true" />
                <span className="text-xs font-medium text-on-surface-variant">
                  Receita / KM (R$)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-secondary inline-block" aria-hidden="true" />
                <span className="text-xs font-medium text-on-surface-variant">
                  Custo / KM (R$)
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-warning inline-block" aria-hidden="true" />
                <span className="text-xs font-medium text-on-surface-variant">
                  KM Morta (%)
                </span>
              </div>
            </div>
          </header>

          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{ top: 14, right: 16, left: 4, bottom: 8 }}
                onClick={(state) => {
                  const activeIdx =
                    typeof state?.activeTooltipIndex === 'number'
                      ? state.activeTooltipIndex
                      : -1;
                  if (activeIdx >= 0 && chartData[activeIdx]) {
                    onOpenLineDetails(chartData[activeIdx].id);
                  }
                }}
              >
                <CartesianGrid strokeDasharray="4 4" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#0F172A', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  domain={[0, 10]}
                  tickFormatter={(v: number) => `R$ ${v.toFixed(0)}`}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 32]}
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#92400E', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9', opacity: 0.7 }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const datum = payload[0].payload as ChartDatum;
                    const margin = datum.receitaKm - datum.custoKm;
                    return (
                      <div className="bg-surface-container border border-outline rounded-lg shadow-lg p-3 text-xs flex flex-col gap-1.5 min-w-[200px]">
                        <div className="font-semibold text-on-surface border-b border-outline pb-1">
                          {datum.name} · {datum.shortName}
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-on-surface-variant">Receita / KM:</span>
                          <span className="font-semibold text-primary">
                            R$ {formatBRL(datum.receitaKm)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-on-surface-variant">Custo / KM:</span>
                          <span className="font-semibold text-on-surface">
                            R$ {formatBRL(datum.custoKm)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-on-surface-variant">Margem:</span>
                          <span
                            className={`font-semibold ${
                              margin >= 0 ? 'text-on-success-container' : 'text-error'
                            }`}
                          >
                            {margin >= 0 ? '+' : ''}R$ {formatBRL(margin)}/km
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums pt-1 border-t border-outline">
                          <span className="text-on-surface-variant">KM Morta:</span>
                          <span className="font-semibold text-on-warning-container">
                            {formatNumberBR(datum.kmMortaPct)}%
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="receitaKm"
                  name="Receita / KM"
                  fill="#1D4ED8"
                  radius={[4, 4, 0, 0]}
                  barSize={28}
                  className="cursor-pointer"
                />
                <Bar
                  yAxisId="left"
                  dataKey="custoKm"
                  name="Custo / KM"
                  fill="#0F172A"
                  radius={[4, 4, 0, 0]}
                  barSize={28}
                  className="cursor-pointer"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="kmMortaPct"
                  name="KM Morta (%)"
                  stroke="#D97706"
                  strokeWidth={2.5}
                  dot={{ r: 5, fill: '#FFFFFF', stroke: '#D97706', strokeWidth: 2.5 }}
                  activeDot={{ r: 6, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      {/* Row 3: Summary Table of Lines */}
      <section aria-label="Tabela Resumo de Linhas" className="grid grid-cols-12 gap-6">
        <div className="col-span-12 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Resumo de Auditoria por Linha
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Status consolidado de interjornada CLT, KM morta e margem por quilômetro.
              </p>
            </div>
            <span className="text-xs font-medium text-on-surface-variant tabular-nums">
              Exibindo {visibleLines.length} de 12 linhas principais
            </span>
          </div>

          <div className="bg-surface-container border border-outline rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low border-b border-outline">
                  <tr>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                      Linha / Operação
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      Interjornada
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      KM Morta
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      Custo/KM
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      Receita/KM
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                      Status
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      Detalhes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {filteredComputedLines.map((line) => (
                    <tr
                      key={line.id}
                      className="hover:bg-surface transition-colors duration-150"
                    >
                      <td className="px-3 py-3">
                        <div className="flex flex-col">
                          <span className="text-[13px] font-semibold text-on-surface">
                            {line.name}
                          </span>
                          <span className="text-[13px] text-on-surface-variant tabular-nums">
                            {line.vehicles} veículos · {line.drivers} motoristas
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <span
                          className={`text-sm tabular-nums ${
                            line.alerts > 0
                              ? 'font-semibold text-error'
                              : 'text-on-surface'
                          }`}
                        >
                          {line.alerts} {line.alerts === 1 ? 'alerta' : 'alertas'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <span
                          className={`text-sm tabular-nums ${
                            line.deadPct > rules.maxDeadheadPct
                              ? 'font-semibold text-on-warning-container'
                              : 'text-on-surface'
                          }`}
                        >
                          {line.deadKm} km ({formatNumberBR(line.deadPct)}%)
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <span
                          className={`text-sm tabular-nums ${
                            line.costKm > line.revKm
                              ? 'font-semibold text-error'
                              : 'text-on-surface'
                          }`}
                        >
                          R$ {formatBRL(line.costKm)}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <span
                          className={`text-[13px] font-semibold tabular-nums ${
                            line.revKm >= line.costKm
                              ? 'text-on-success-container'
                              : 'text-on-surface'
                          }`}
                        >
                          R$ {formatBRL(line.revKm)}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <StatusBadge status={line.status} />
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenLineDetails(line.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container text-primary border border-outline hover:bg-primary-container transition-colors duration-150 text-xs font-medium whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span>Abrir Detalhes</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
