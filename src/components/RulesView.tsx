import { useState } from 'react';
import { Check, Plus, Save, Trash2 } from 'lucide-react';
import { formatBRL, formatNumberBR } from '../data/transitData';
import { CompanyRules, KpiCategory, RulesTab } from '../types/transit';

interface RulesViewProps {
  rules: CompanyRules;
  onSaveRules: (updated: CompanyRules) => void;
  categories: KpiCategory[];
  onToggleCategory: (categoryId: string) => void;
  onAddCategory: (payload: {
    name: string;
    description: string;
    metricLabel: string;
    metricValue: string;
  }) => void;
  onRemoveCategory: (categoryId: string) => void;
  initialTab?: RulesTab;
}

export function RulesView({
  rules,
  onSaveRules,
  categories,
  onToggleCategory,
  onAddCategory,
  onRemoveCategory,
  initialTab = 'custos',
}: RulesViewProps) {
  const [activeTab, setActiveTab] = useState<RulesTab>(initialTab);
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Cost & Revenue inputs (PT-BR formatted strings)
  const [fuelStr, setFuelStr] = useState(formatBRL(rules.fuelCostPerKm));
  const [maintStr, setMaintStr] = useState(formatBRL(rules.maintenanceCostPerKm));
  const [laborHourStr, setLaborHourStr] = useState(
    formatBRL(rules.laborCostPerHour)
  );
  const [taxStr, setTaxStr] = useState(formatNumberBR(rules.payrollTaxPct));
  const [fareStr, setFareStr] = useState(formatBRL(rules.avgFare));
  const [revStr, setRevStr] = useState(formatBRL(rules.avgRevenuePerKm));

  // CLT & Scale rules inputs
  const [minInterHoursStr, setMinInterHoursStr] = useState(
    String(rules.minInterjornadaHours)
  );
  const [minIntraMinStr, setMinIntraMinStr] = useState(
    String(rules.minIntrajornadaMin)
  );
  const [maxIntraMinStr, setMaxIntraMinStr] = useState(
    String(rules.maxIntrajornadaMin)
  );
  const [maxDeadheadPctStr, setMaxDeadheadPctStr] = useState(
    String(rules.maxDeadheadPct)
  );
  const [maxCasDeadheadStr, setMaxCasDeadheadStr] = useState(
    formatNumberBR(rules.maxCasamentoDeadheadKm)
  );
  const [maxWaitMinStr, setMaxWaitMinStr] = useState(
    String(rules.maxTerminalWaitMin)
  );

  // Custom KPI Category form state
  const [showNewCatForm, setShowNewCatForm] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatValue, setNewCatValue] = useState('');

  function parseBRNumber(str: string, fallback: number): number {
    const cleaned = str.replace(/[^\d.,]/g, '').replace(',', '.');
    const val = parseFloat(cleaned);
    return Number.isFinite(val) ? val : fallback;
  }

  const liveFuel = parseBRNumber(fuelStr, rules.fuelCostPerKm);
  const liveMaint = parseBRNumber(maintStr, rules.maintenanceCostPerKm);
  const liveLaborHour = parseBRNumber(laborHourStr, rules.laborCostPerHour);
  // Assuming average commercial speed 18 km/h to convert labor cost/hour -> labor cost/km
  const liveLaborKm = Number((liveLaborHour / 18).toFixed(2));
  const liveRev = parseBRNumber(revStr, rules.avgRevenuePerKm);

  const liveTotalCost = liveFuel + liveMaint + liveLaborKm;
  const liveMargin = liveRev - liveTotalCost;
  const liveMarginPct = liveRev > 0 ? (liveMargin / liveRev) * 100 : 0;
  const savingsPer100Km = liveTotalCost * 100;

  function handleSaveAll() {
    const updated: CompanyRules = {
      fuelCostPerKm: liveFuel,
      maintenanceCostPerKm: liveMaint,
      laborCostPerHour: liveLaborHour,
      laborCostPerKm: liveLaborKm,
      payrollTaxPct: parseBRNumber(taxStr, rules.payrollTaxPct),
      avgFare: parseBRNumber(fareStr, rules.avgFare),
      avgRevenuePerKm: liveRev,
      minInterjornadaHours: Math.max(
        8,
        Math.min(16, parseBRNumber(minInterHoursStr, rules.minInterjornadaHours))
      ),
      minIntrajornadaMin: Math.max(
        15,
        Math.round(parseBRNumber(minIntraMinStr, rules.minIntrajornadaMin))
      ),
      maxIntrajornadaMin: Math.max(
        60,
        Math.round(parseBRNumber(maxIntraMinStr, rules.maxIntrajornadaMin))
      ),
      maxDeadheadPct: Math.max(
        3,
        Math.min(40, parseBRNumber(maxDeadheadPctStr, rules.maxDeadheadPct))
      ),
      maxCasamentoDeadheadKm: parseBRNumber(
        maxCasDeadheadStr,
        rules.maxCasamentoDeadheadKm
      ),
      maxTerminalWaitMin: Math.round(
        parseBRNumber(maxWaitMinStr, rules.maxTerminalWaitMin)
      ),
    };
    onSaveRules(updated);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2600);
  }

  function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory({
      name: newCatName.trim(),
      description:
        newCatDesc.trim() ||
        'Categoria personalizada · Monitoramento operacional no Dashboard',
      metricLabel: newCatDesc.trim() || 'Indicador personalizado ativo',
      metricValue: newCatValue.trim() || 'Monitorado',
    });
    setNewCatName('');
    setNewCatDesc('');
    setNewCatValue('');
    setShowNewCatForm(false);
  }

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6">
      {/* Page Title & Save Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[22px] leading-7 font-bold tracking-tight text-on-surface text-balance">
            Regras &amp; Parâmetros da Empresa
          </h1>
          <p className="text-sm text-on-surface-variant text-pretty">
            Ensine os custos reais por quilômetro, acordos coletivos e categorias de auditoria da sua operação para recalcular Dashboard, Auditoria e Construtor.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          {savedFeedback ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Parâmetros Salvos</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Salvar Parâmetros</span>
            </>
          )}
        </button>
      </div>

      {/* Tabs Navigation */}
      <div
        role="tablist"
        aria-label="Seções de Configuração"
        className="flex items-center gap-6 border-b border-outline overflow-x-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'custos'}
          onClick={() => setActiveTab('custos')}
          className={`pb-3 border-b-2 text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'custos'
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Custos e Receitas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'regras'}
          onClick={() => setActiveTab('regras')}
          className={`pb-3 border-b-2 text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'regras'
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Regras CLT e Escala
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categorias'}
          onClick={() => setActiveTab('categorias')}
          className={`pb-3 border-b-2 text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'categorias'
              ? 'border-primary text-primary'
              : 'border-transparent text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Categorias de Análise
        </button>
      </div>

      {/* TAB 1: Custos e Receitas */}
      {activeTab === 'custos' && (
        <section
          role="tabpanel"
          aria-label="Custos e Receitas"
          className="grid grid-cols-12 gap-6 items-start"
        >
          <div className="col-span-12 xl:col-span-8 flex flex-col gap-4">
            {/* Card 1: Custos Operacionais */}
            <article className="bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-4">
              <header className="pb-3 border-b border-outline">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Custos Operacionais Diretos
                </h2>
                <p className="text-[13px] text-on-surface-variant">
                  Valores médios utilizados no cálculo de KM morta, margem operacional e projeções do Construtor.
                </p>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Custo de combustível / km (Diesel S10)
                  </span>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-[13px] text-muted">R$</span>
                    <input
                      type="text"
                      value={fuelStr}
                      onChange={(e) => setFuelStr(e.target.value)}
                      className="w-full rounded bg-surface border border-outline text-on-surface text-[13px] pl-9 pr-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Manutenção, peças e pneus / km
                  </span>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-[13px] text-muted">R$</span>
                    <input
                      type="text"
                      value={maintStr}
                      onChange={(e) => setMaintStr(e.target.value)}
                      className="w-full rounded bg-surface border border-outline text-on-surface text-[13px] pl-9 pr-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Encargos trabalhistas e motorista / hora
                  </span>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-[13px] text-muted">R$</span>
                    <input
                      type="text"
                      value={laborHourStr}
                      onChange={(e) => setLaborHourStr(e.target.value)}
                      className="w-full rounded bg-surface border border-outline text-on-surface text-[13px] pl-9 pr-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <span className="text-[11px] text-muted tabular-nums">
                    Equivalente a R$ {formatBRL(liveLaborKm)}/km (vel. comercial 18 km/h)
                  </span>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Percentual de encargos sobre folha (INSS/FGTS)
                  </span>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={taxStr}
                      onChange={(e) => setTaxStr(e.target.value)}
                      className="w-full rounded bg-surface border border-outline text-on-surface text-[13px] pl-3 pr-9 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                    <span className="absolute right-3 text-[13px] text-muted">%</span>
                  </div>
                </label>
              </div>
            </article>

            {/* Card 2: Receitas e Tarifas */}
            <article className="bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-4">
              <header className="pb-3 border-b border-outline">
                <h2 className="font-headline text-lg font-semibold text-on-surface">
                  Tarifas e Receita por Quilômetro
                </h2>
                <p className="text-[13px] text-on-surface-variant">
                  Base tarifária para comparação direta entre quanto a linha gera e quanto custa operar.
                </p>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Valor da tarifa média / passagem
                  </span>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-[13px] text-muted">R$</span>
                    <input
                      type="text"
                      value={fareStr}
                      onChange={(e) => setFareStr(e.target.value)}
                      className="w-full rounded bg-surface border border-outline text-on-surface text-[13px] pl-9 pr-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Receita média operacional / km
                  </span>
                  <div className="relative flex items-center">
                    <span className="absolute left-3 text-[13px] text-muted">R$</span>
                    <input
                      type="text"
                      value={revStr}
                      onChange={(e) => setRevStr(e.target.value)}
                      className="w-full rounded bg-surface border border-outline text-on-surface text-[13px] pl-9 pr-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </label>
              </div>
            </article>
          </div>

          {/* Right 4 cols: Live Cost Summary */}
          <aside className="col-span-12 xl:col-span-4 bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-4">
            <header className="pb-3 border-b border-outline">
              <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                Resumo Calibrado
              </span>
              <h3 className="font-headline text-lg font-semibold text-on-surface">
                Equilíbrio Financeiro Base
              </h3>
            </header>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between py-1 border-b border-outline">
                <span className="text-[13px] text-on-surface-variant">
                  Custo Total / KM
                </span>
                <span className="text-[15px] font-semibold text-on-surface tabular-nums">
                  R$ {formatBRL(liveTotalCost)}/km
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-outline">
                <span className="text-[13px] text-on-surface-variant">
                  Receita Média / KM
                </span>
                <span className="text-[15px] font-semibold text-on-success-container tabular-nums">
                  R$ {formatBRL(liveRev)}/km
                </span>
              </div>
              <div className="flex flex-col gap-1 py-1">
                <span className="text-[13px] font-semibold text-on-surface">
                  Margem Operacional
                </span>
                <span
                  className={`text-[15px] font-semibold tabular-nums ${
                    liveMargin >= 0 ? 'text-on-success-container' : 'text-error'
                  }`}
                >
                  {liveMargin >= 0 ? '+' : ''}R$ {formatBRL(liveMargin)}/km (
                  {formatNumberBR(liveMarginPct)}%)
                </span>
              </div>
            </div>

            <div className="p-3 rounded bg-primary-container text-on-primary-container flex flex-col gap-1">
              <span className="text-xs font-semibold">Impacto na KM Morta</span>
              <p className="text-[13px] text-pretty">
                Cada 100 km ociosos eliminados por casamentos representam uma economia direta de R$ {formatBRL(savingsPer100Km)} na operação mensal.
              </p>
            </div>
          </aside>
        </section>
      )}

      {/* TAB 2: Regras CLT e Escala */}
      {activeTab === 'regras' && (
        <section
          role="tabpanel"
          aria-label="Regras CLT e Escala"
          className="grid grid-cols-12 gap-6"
        >
          <article className="col-span-12 lg:col-span-6 bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-4">
            <header className="pb-3 border-b border-outline">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Limites Legais e Acordo Coletivo (CLT)
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Parâmetros rígidos que disparam alertas vermelhos na Auditoria de Quadros.
              </p>
            </header>

            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface">
                  Descanso mínimo entre jornadas — Interjornada CLT (horas)
                </span>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min={8}
                    max={16}
                    step="0.5"
                    value={minInterHoursStr}
                    onChange={(e) => setMinInterHoursStr(e.target.value)}
                    className="w-full rounded bg-surface border border-outline text-on-surface text-[13px] px-3 pr-14 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                  <span className="absolute right-3 text-xs text-muted">horas</span>
                </div>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Intrajornada mínima (min)
                  </span>
                  <input
                    type="number"
                    min={15}
                    max={120}
                    step={5}
                    value={minIntraMinStr}
                    onChange={(e) => setMinIntraMinStr(e.target.value)}
                    className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Intrajornada máxima (min)
                  </span>
                  <input
                    type="number"
                    min={60}
                    max={240}
                    step={15}
                    value={maxIntraMinStr}
                    onChange={(e) => setMaxIntraMinStr(e.target.value)}
                    className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </article>

          <article className="col-span-12 lg:col-span-6 bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-4">
            <header className="pb-3 border-b border-outline">
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Limite de KM Morta e Critérios de Casamentos
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Regras usadas para gerar alertas âmbar e sugerir viagens suplementares válidas.
              </p>
            </header>

            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface">
                  Limite aceitável de KM morta sobre o total rodado (%)
                </span>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min={3}
                    max={40}
                    step={1}
                    value={maxDeadheadPctStr}
                    onChange={(e) => setMaxDeadheadPctStr(e.target.value)}
                    className="w-full rounded bg-surface border border-outline text-on-surface text-[13px] px-3 pr-9 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                  <span className="absolute right-3 text-[13px] text-muted">%</span>
                </div>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Desloc. máx. p/ casamento (km)
                  </span>
                  <input
                    type="text"
                    value={maxCasDeadheadStr}
                    onChange={(e) => setMaxCasDeadheadStr(e.target.value)}
                    className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-on-surface">
                    Espera máx. no terminal (min)
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={90}
                    value={maxWaitMinStr}
                    onChange={(e) => setMaxWaitMinStr(e.target.value)}
                    className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </article>
        </section>
      )}

      {/* TAB 3: Categorias de Análise */}
      {activeTab === 'categorias' && (
        <section
          role="tabpanel"
          aria-label="Categorias de Análise"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Categorias de Auditoria e KPIs
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Ative, desative ou crie novas categorias personalizadas que aparecem imediatamente no Dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewCatForm((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-primary text-on-primary hover:bg-on-primary-container transition-colors duration-150 text-[13px] font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nova Categoria Personalizada</span>
            </button>
          </div>

          {showNewCatForm && (
            <form
              onSubmit={handleCreateCategory}
              className="bg-surface-container border border-primary/30 rounded-lg p-4 grid grid-cols-12 gap-3 items-end"
            >
              <label className="col-span-12 md:col-span-4 flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface">
                  Nome da Categoria
                </span>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Hora Extra Dominical (100%)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label className="col-span-12 md:col-span-4 flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface">
                  Regra / Descrição de Monitoramento
                </span>
                <input
                  type="text"
                  placeholder="Ex.: Alerta acima de 2h semanais por motorista"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label className="col-span-12 md:col-span-2 flex flex-col gap-1">
                <span className="text-xs font-medium text-on-surface">
                  Valor / Meta Inicial
                </span>
                <input
                  type="text"
                  placeholder="Ex.: 42 h/mês"
                  value={newCatValue}
                  onChange={(e) => setNewCatValue(e.target.value)}
                  className="rounded bg-surface border border-outline text-on-surface text-[13px] px-3 py-2 tabular-nums focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <div className="col-span-12 md:col-span-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewCatForm(false)}
                  className="px-3 py-2 rounded border border-outline text-xs font-medium text-on-surface hover:bg-surface-container-low cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded bg-primary text-on-primary text-xs font-semibold hover:bg-on-primary-container cursor-pointer"
                >
                  Adicionar
                </button>
              </div>
            </form>
          )}

          <div className="bg-surface-container border border-outline rounded-lg divide-y divide-outline">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="p-4 flex items-center justify-between gap-4"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-on-surface">
                      {cat.name}
                    </span>
                    {!cat.isDefault && (
                      <span className="text-[11px] font-medium text-primary">
                        · Personalizada
                      </span>
                    )}
                  </div>
                  <span className="text-[13px] text-on-surface-variant">
                    {cat.description}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {!cat.isDefault && (
                    <button
                      type="button"
                      onClick={() => onRemoveCategory(cat.id)}
                      aria-label={`Remover categoria ${cat.name}`}
                      className="w-8 h-8 rounded flex items-center justify-center text-muted hover:text-error hover:bg-error-container transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  <span className="text-xs font-medium text-on-surface-variant w-12 text-right">
                    {cat.enabled ? 'Ativa' : 'Inativa'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={cat.enabled}
                    aria-label={`Ativar ou desativar categoria ${cat.name}`}
                    onClick={() => onToggleCategory(cat.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                      cat.enabled ? 'bg-success' : 'bg-outline-strong'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-surface-container transition duration-150 ${
                        cat.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
