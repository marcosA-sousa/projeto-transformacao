import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  Bus,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Hourglass,
  Lightbulb,
  Route,
  ShieldAlert,
  Upload,
  Wrench,
} from 'lucide-react';
import {
  EXAMPLE_DEMO_AUDIT_ENTRIES,
  formatNumberBR,
} from '../data/transitData';
import {
  AuditRow,
  CompanyRules,
  RawAuditEntry,
  ScenarioMode,
} from '../types/transit';
import { parseUploadedScheduleFile } from '../utils/auditEngine';
import { StatusBadge } from './StatusBadge';

interface AuditViewProps {
  scenario: ScenarioMode;
  selectedLine: string;
  auditRows: AuditRow[];
  rules: CompanyRules;
  activeFileName: string;
  onImportEntries: (fileName: string, entries: RawAuditEntry[]) => void;
  onSimulateInBuilder: (lineCode: string, tableCar: string) => void;
}

const ACCEPTED_FORMATS = [
  '.xlsx',
  '.xls',
  '.ods',
  '.csv',
  '.txt',
  '.html',
  '.docs',
  '.word',
  '.xlsml',
  '.xlt',
  '.xlml',
  '.pdf',
  '.png',
  '.jpeg',
  '.jpg',
];

export function AuditView({
  selectedLine,
  auditRows,
  rules,
  activeFileName,
  onImportEntries,
  onSimulateInBuilder,
}: AuditViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'error' | 'warning'>('all');
  const [selectedRowId, setSelectedRowId] = useState<string>(
    auditRows[0]?.id ?? ''
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

  const lineFilteredRows =
    selectedLine === 'all'
      ? auditRows
      : auditRows.filter((row) => row.lineCode === selectedLine);

  const visibleRows = lineFilteredRows.filter((row) => {
    if (statusFilter === 'all') return true;
    return row.status === statusFilter;
  });

  const selectedRow =
    visibleRows.find((r) => r.id === selectedRowId) ??
    lineFilteredRows.find((r) => r.id === selectedRowId) ??
    visibleRows[0] ??
    lineFilteredRows[0] ??
    auditRows[0];

  // Computed real summary counts from validation engine
  const totalCount = lineFilteredRows.length;
  const cltErrors = lineFilteredRows.filter((r) => r.status === 'error').length;
  const breakAlerts = lineFilteredRows.filter(
    (r) =>
      r.violationType === 'intrajornada' ||
      (r.shiftMinutes > 360 && r.breakMinutes < rules.minIntrajornadaMin)
  ).length;
  const deadheadAlerts = lineFilteredRows.filter(
    (r) => r.deadheadPct > rules.maxDeadheadPct
  ).length;
  const compliantRows = lineFilteredRows.filter((r) => r.status === 'ok').length;
  const compliancePct =
    totalCount > 0 ? (compliantRows / totalCount) * 100 : 100;

  async function processUploadedFile(file: File) {
    setIsParsing(true);
    setUploadFeedback(null);
    try {
      const result = await parseUploadedScheduleFile(file);
      onImportEntries(file.name, result.entries);
      if (result.entries[0]) {
        setSelectedRowId(result.entries[0].id);
      }
      setUploadFeedback(result.message);
    } catch {
      setUploadFeedback(
        `Não foi possível ler "${file.name}". Verifique o formato ou baixe o modelo (.csv).`
      );
    } finally {
      setIsParsing(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void processUploadedFile(file);
      e.target.value = '';
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processUploadedFile(file);
    }
  }

  function handleDownloadTemplate() {
    const csvContent = [
      'Linha;Tabela_Carro;Inicio;Intervalo;Fim;Fim_Turno_Anterior;KM_Morta;KM_Total',
      '208;208-04 / 4118;05:20;09:40-10:40;14:15;19:50;14.2;132',
      '315;315-02 / 3205;06:00;10:15-10:40;14:50;17:50;28.4;148',
      '102;102-01 / 1104;05:45;10:00-11:10;14:15;16:00;6.8;142',
      '401;401-07 / 5512;06:20;11:30-12:30;15:10;20:15;9.5;160',
      '208;208-11 / 4129;14:00;18:10-19:10;22:45;02:15;34.0;152',
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'modelo_escala_transporte_em_movimento.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleLoadDemoSchedule() {
    onImportEntries(
      'escala_demonstracao_erros_clt.xlsx',
      EXAMPLE_DEMO_AUDIT_ENTRIES
    );
    setStatusFilter('all');
    setSelectedRowId(EXAMPLE_DEMO_AUDIT_ENTRIES[0].id);
    setUploadFeedback(
      `Quadro de exemplo carregado com ${EXAMPLE_DEMO_AUDIT_ENTRIES.length} tabelas (incluindo erros propositais de interjornada, intrajornada e KM morta).`
    );
  }

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[22px] leading-7 font-bold tracking-tight text-on-surface text-balance">
            Auditoria de Quadros de Horários
          </h1>
          <p className="text-sm text-on-surface-variant text-pretty">
            Importe planilhas, relatórios do ERP ou imagens de quadros para auditar violações da CLT, intervalos e KM morta automaticamente.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-primary-container text-on-primary-container border border-outline text-xs font-medium tabular-nums">
          <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{activeFileName} · Auditado localmente</span>
        </div>
      </div>

      {/* Top Drag & Drop Upload Zone */}
      <section aria-label="Área de Importação de Quadros" className="grid grid-cols-12 gap-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`col-span-12 bg-surface-container border-2 border-dashed rounded-lg p-6 transition-colors duration-150 ${
            isDragging
              ? 'border-primary bg-primary-container/30'
              : 'border-outline-strong hover:border-primary'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_FORMATS.join(',')}
            onChange={handleFileChange}
            className="hidden"
            aria-label="Selecionar arquivo de quadro de horários"
          />

          <div className="flex flex-col gap-5">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-primary-container text-primary flex items-center justify-center shrink-0">
                  <Upload className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                      Arraste e solte o quadro de horários aqui, ou clique para selecionar
                    </h2>
                    <p className="text-[13px] text-on-surface-variant">
                      Leitura real via navegador de planilhas (.xlsx, .xls, .csv, .ods) e extração estruturada para PDFs, Word e imagens.
                    </p>
                  </div>
                  <div
                    className="flex flex-wrap items-center gap-1"
                    aria-label="Formatos de arquivo aceitos"
                  >
                    {ACCEPTED_FORMATS.map((fmt) => (
                      <span
                        key={fmt}
                        className="text-[11px] font-semibold font-mono px-2 py-0.5 rounded-sm bg-surface-container-low text-on-surface-variant border border-outline"
                      >
                        {fmt}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded bg-surface-container text-on-surface border border-outline hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 text-[13px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
                  <span>Baixar modelo (.csv)</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadDemoSchedule}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded bg-surface-container text-primary border border-primary/30 hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 text-[13px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                  <span>Carregar quadro de exemplo</span>
                </button>
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-on-primary-container disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-150 text-[13px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  <FolderOpen className="w-4 h-4" aria-hidden="true" />
                  <span>{isParsing ? 'Lendo arquivo...' : 'Selecionar Arquivo'}</span>
                </button>
              </div>
            </div>

            {uploadFeedback && (
              <div className="px-3.5 py-2 rounded bg-success-container text-on-success-container border border-success/20 text-xs font-medium">
                {uploadFeedback}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Compliance Summary Cards (4 KPIs) */}
      <section
        aria-label="Resumo de Conformidade da Auditoria"
        className="grid grid-cols-12 gap-4 items-stretch"
      >
        <article className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-on-surface-variant truncate">
              Tabelas analisadas no quadro
            </span>
            <Bus className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-headline text-[22px] font-bold text-on-surface tabular-nums">
              {totalCount} {totalCount === 1 ? 'tabela' : 'tabelas'}
            </span>
            <span className="text-xs font-medium text-on-success-container tabular-nums">
              {formatNumberBR(compliancePct)}% conformes
            </span>
          </div>
        </article>

        <article className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-on-surface-variant truncate">
              Erros de CLT encontrados
            </span>
            <ShieldAlert className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-headline text-[22px] font-bold text-error tabular-nums">
              {cltErrors} {cltErrors === 1 ? 'erro' : 'erros'}
            </span>
            <span className="text-xs font-medium text-on-error-container tabular-nums">
              Interjornada &lt; {rules.minInterjornadaHours}h / Intrajornada
            </span>
          </div>
        </article>

        <article className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-on-surface-variant truncate">
              Alertas de intervalo
            </span>
            <Hourglass
              className="w-4 h-4 text-on-warning-container shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-headline text-[22px] font-bold text-on-warning-container tabular-nums">
              {breakAlerts} {breakAlerts === 1 ? 'alerta' : 'alertas'}
            </span>
            <span className="text-xs font-medium text-on-surface-variant tabular-nums">
              Mín. {rules.minIntrajornadaMin} min (&gt; 6h)
            </span>
          </div>
        </article>

        <article className="col-span-12 sm:col-span-6 xl:col-span-3 h-full bg-surface-container border border-outline rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-on-surface-variant truncate">
              Alertas de KM morta
            </span>
            <Route
              className="w-4 h-4 text-on-warning-container shrink-0"
              aria-hidden="true"
            />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-headline text-[22px] font-bold text-on-surface tabular-nums">
              {deadheadAlerts} {deadheadAlerts === 1 ? 'alerta' : 'alertas'}
            </span>
            <span className="text-xs font-medium text-on-warning-container tabular-nums">
              &gt; {formatNumberBR(rules.maxDeadheadPct, 0)}% ociosidade
            </span>
          </div>
        </article>
      </section>

      {/* Results Split: Audit Table (8 cols) + Diagnostic Side Panel (4 cols) */}
      <section
        aria-label="Detalhamento da Auditoria Linha por Linha"
        className="grid grid-cols-12 gap-6 items-start"
      >
        <div className="col-span-12 xl:col-span-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-lg font-semibold text-on-surface">
                Auditoria Linha por Linha
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Clique em qualquer linha destacada para visualizar a violação exata e a sugestão prática de ajuste.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-surface-container-low rounded-lg border border-outline">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Todos ({lineFilteredRows.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('error')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  statusFilter === 'error'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Erros CLT ({cltErrors})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('warning')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  statusFilter === 'warning'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Alertas
              </button>
            </div>
          </div>

          <div className="bg-surface-container border border-outline rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-container-low border-b border-outline">
                  <tr>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                      Linha
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                      Tabela/Carro
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      Início
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                      Intervalo
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      Fim
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      Descanso
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider text-right whitespace-nowrap">
                      KM Morta
                    </th>
                    <th className="px-3 py-3 text-xs font-medium text-on-surface-variant uppercase tracking-wider whitespace-nowrap">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {visibleRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-8 text-center text-sm text-on-surface-variant"
                      >
                        Nenhuma tabela encontrada com os filtros atuais.
                      </td>
                    </tr>
                  ) : (
                    visibleRows.map((row) => {
                      const isSelected = selectedRow?.id === row.id;
                      const rowBg =
                        row.status === 'error'
                          ? 'bg-error-container/50 hover:bg-error-container/75'
                          : row.status === 'warning'
                          ? 'bg-warning-container/50 hover:bg-warning-container/75'
                          : 'hover:bg-surface';

                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedRowId(row.id)}
                          aria-selected={isSelected}
                          className={`cursor-pointer transition-colors duration-150 ${rowBg} ${
                            isSelected ? 'ring-1 ring-inset ring-primary' : ''
                          }`}
                        >
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span className="text-[13px] font-semibold text-on-surface">
                              {row.lineLabel}
                            </span>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span className="text-[13px] text-on-surface tabular-nums">
                              {row.tableCar}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <span className="text-[13px] text-on-surface tabular-nums">
                              {row.startTime}
                            </span>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span
                              className={`text-[13px] tabular-nums ${
                                row.violationType === 'intrajornada'
                                  ? 'font-semibold text-on-error-container'
                                  : 'text-on-surface'
                              }`}
                            >
                              {row.breakWindow}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <span className="text-[13px] text-on-surface tabular-nums">
                              {row.endTime}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <span
                              className={`text-[13px] tabular-nums ${
                                row.violationType === 'interjornada'
                                  ? 'font-semibold text-on-error-container'
                                  : 'text-on-surface'
                              }`}
                            >
                              {row.restDuration}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <span
                              className={`text-[13px] tabular-nums ${
                                row.deadheadPct > rules.maxDeadheadPct
                                  ? 'font-semibold text-on-warning-container'
                                  : 'text-on-surface'
                              }`}
                            >
                              {formatNumberBR(row.deadheadKm)} km (
                              {formatNumberBR(row.deadheadPct)}%)
                            </span>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <StatusBadge status={row.status} label={row.badgeLabel} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 4 cols: Error Explanation & Adjustment Side Panel */}
        {selectedRow && (
          <aside
            aria-label="Painel de Diagnóstico e Sugestão"
            className="col-span-12 xl:col-span-4 bg-surface-container border border-outline rounded-lg p-6 flex flex-col gap-4 sticky top-20"
          >
            <header className="flex items-start justify-between gap-3 pb-3 border-b border-outline">
              <div className="flex flex-col gap-1 min-w-0">
                <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                  Diagnóstico da Linha
                </span>
                <h3 className="text-[15px] font-semibold text-on-surface">
                  {selectedRow.title}
                </h3>
              </div>
              <StatusBadge status={selectedRow.status} label={selectedRow.badgeLabel} />
            </header>

            <div
              className={`p-3 rounded border flex flex-col gap-1 ${
                selectedRow.status === 'error'
                  ? 'bg-error-container border-error/20 text-on-error-container'
                  : selectedRow.status === 'warning'
                  ? 'bg-warning-container border-warning/20 text-on-warning-container'
                  : 'bg-success-container border-success/20 text-on-success-container'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-[13px] font-semibold">
                  {selectedRow.status === 'ok'
                    ? 'Conformidade Verificada'
                    : 'Violação Identificada'}
                </span>
              </div>
              <p className="text-[13px] text-pretty">{selectedRow.errorSummary}</p>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-on-surface">
                Impacto Operacional
              </span>
              <p className="text-[13px] text-on-surface-variant text-pretty">
                {selectedRow.operationalImpact}
              </p>
            </div>

            <div className="p-3 rounded bg-primary-container border border-primary/20 flex flex-col gap-1 text-on-primary-container">
              <div className="flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-[13px] font-semibold">Sugestão de Ajuste</span>
              </div>
              <p className="text-[13px] text-pretty">{selectedRow.suggestion}</p>
            </div>

            <footer className="pt-3 border-t border-outline flex flex-col gap-2">
              <button
                type="button"
                onClick={() =>
                  onSimulateInBuilder(selectedRow.lineCode, selectedRow.tableCar)
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-on-primary-container transition-colors duration-150 text-[13px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Wrench className="w-4 h-4" aria-hidden="true" />
                <span>Abrir no Simulador de Escalas</span>
              </button>
            </footer>
          </aside>
        )}
      </section>
    </div>
  );
}
