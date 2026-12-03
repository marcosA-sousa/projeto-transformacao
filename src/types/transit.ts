export type NavRoute =
  | 'visao-geral'
  | 'auditoria-quadros'
  | 'construtor-horarios'
  | 'regras-parametros';

export type ScenarioMode = '6x1' | '5x2';

export type AuditStatus = 'error' | 'warning' | 'ok';

export type RulesTab = 'custos' | 'regras' | 'categorias';

export type ScaleModel = '5x2-8h' | '4x3-10h' | '5x2-6h' | '8h-padrao';

export interface BusLineMetric {
  id: string;
  code: string;
  name: string;
  shortName: string;
  vehicles: number;
  drivers: number;
  alerts6x1: number;
  alerts5x2: number;
  deadheadKm6x1: number;
  deadheadPct6x1: number;
  deadheadKm5x2: number;
  deadheadPct5x2: number;
  costPerKm6x1: number;
  costPerKm5x2: number;
  revenuePerKm: number;
  avgTripMinutes: number;
  garageDistanceKm: number;
}

export interface RawAuditEntry {
  id: string;
  lineCode: string;
  tableCar: string;
  startTime: string; // HH:MM
  breakStart: string; // HH:MM
  breakEnd: string; // HH:MM
  endTime: string; // HH:MM
  prevShiftEnd: string; // HH:MM of previous day
  totalKm: number;
  deadheadKm: number;
  costPerKm?: number;
  revenuePerKm?: number;
  driverName?: string;
}

export interface AuditRow extends RawAuditEntry {
  lineLabel: string;
  breakWindow: string;
  breakMinutes: number;
  shiftMinutes: number;
  restMinutes: number;
  restDuration: string;
  deadheadPct: number;
  status: AuditStatus;
  badgeLabel: string;
  violationType: 'none' | 'interjornada' | 'intrajornada' | 'km_morta' | 'margem_negativa';
  title: string;
  errorSummary: string;
  operationalImpact: string;
  suggestion: string;
}

export interface GanttBlock {
  id: string;
  type: 'trip' | 'break' | 'casamento' | 'gap';
  label: string;
  startMin: number;
  endMin: number;
  widthPct: number;
  detail: string;
  lineCode?: string;
}

export interface GanttTrack {
  id: string;
  vehicleCode: string;
  tableCode: string;
  vehicleLabel: string;
  driverName: string;
  shiftSummary: string;
  blocks: GanttBlock[];
  productiveKm: number;
  deadheadKm: number;
  casamentosCount: number;
  interjornadaHours: number;
}

export interface GeneratedScheduleResult {
  tracks: GanttTrack[];
  estimatedCostPerKm: number;
  estimatedRevenuePerKm: number;
  operationalBalancePerKm: number;
  projectedDeadheadKm: number;
  projectedDeadheadPct: number;
  deadheadSavedKmMonth: number;
  totalCasamentos: number;
  cltCompliant: boolean;
  baselineCostPerKm: number;
}

export interface CompanyRules {
  fuelCostPerKm: number;
  maintenanceCostPerKm: number;
  laborCostPerHour: number;
  laborCostPerKm: number;
  payrollTaxPct: number;
  avgFare: number;
  avgRevenuePerKm: number;
  minInterjornadaHours: number;
  minIntrajornadaMin: number;
  maxIntrajornadaMin: number;
  maxDeadheadPct: number;
  maxCasamentoDeadheadKm: number;
  maxTerminalWaitMin: number;
}

export interface KpiCategory {
  id: string;
  key: 'interjornada' | 'km_morta' | 'margem_km' | 'casamentos' | 'custom';
  name: string;
  description: string;
  enabled: boolean;
  isDefault: boolean;
  customMetricLabel?: string;
  customMetricValue?: string;
  customMetricSubtext?: string;
}

export interface PersistedAppState {
  scenario: ScenarioMode;
  selectedLine: string;
  importedBaseName: string;
  activeFileName: string;
  rawAuditEntries: RawAuditEntry[];
  rules: CompanyRules;
  categories: KpiCategory[];
}
