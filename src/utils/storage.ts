import {
  INITIAL_KPI_CATEGORIES,
  INITIAL_RAW_AUDIT_ENTRIES,
  INITIAL_RULES,
} from '../data/transitData';
import { PersistedAppState } from '../types/transit';

const STORAGE_KEY = 'transporte_em_movimento_state_v1';

export function getDefaultPersistedState(): PersistedAppState {
  return {
    scenario: '5x2',
    selectedLine: 'all',
    importedBaseName: 'Viação Metropolitana Sul',
    activeFileName: 'quadro_novembro_5x2.xlsx',
    rawAuditEntries: INITIAL_RAW_AUDIT_ENTRIES,
    rules: INITIAL_RULES,
    categories: INITIAL_KPI_CATEGORIES,
  };
}

export function loadPersistedState(): PersistedAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultPersistedState();
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const defaults = getDefaultPersistedState();
    return {
      scenario: parsed.scenario === '6x1' ? '6x1' : '5x2',
      selectedLine:
        typeof parsed.selectedLine === 'string'
          ? parsed.selectedLine
          : defaults.selectedLine,
      importedBaseName:
        typeof parsed.importedBaseName === 'string' && parsed.importedBaseName.trim()
          ? parsed.importedBaseName
          : defaults.importedBaseName,
      activeFileName:
        typeof parsed.activeFileName === 'string' && parsed.activeFileName.trim()
          ? parsed.activeFileName
          : defaults.activeFileName,
      rawAuditEntries:
        Array.isArray(parsed.rawAuditEntries) && parsed.rawAuditEntries.length > 0
          ? parsed.rawAuditEntries
          : defaults.rawAuditEntries,
      rules: {
        ...defaults.rules,
        ...(parsed.rules ?? {}),
      },
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : defaults.categories,
    };
  } catch {
    return getDefaultPersistedState();
  }
}

export function savePersistedState(state: PersistedAppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted sandboxes
  }
}

export function clearPersistedState(): PersistedAppState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
  return getDefaultPersistedState();
}
