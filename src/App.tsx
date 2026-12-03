import { useEffect, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { AuditView } from './components/AuditView';
import { BuilderView } from './components/BuilderView';
import { DashboardView } from './components/DashboardView';
import { NewAnalysisModal } from './components/NewAnalysisModal';
import { RulesView } from './components/RulesView';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { BUS_LINES } from './data/transitData';
import {
  CompanyRules,
  NavRoute,
  PersistedAppState,
  RawAuditEntry,
  RulesTab,
} from './types/transit';
import { evaluateAllEntries } from './utils/auditEngine';
import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
} from './utils/storage';

export default function App() {
  const [persisted, setPersisted] = useState<PersistedAppState>(() =>
    loadPersistedState()
  );
  const [activeRoute, setActiveRoute] = useState<NavRoute>('visao-geral');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [rulesInitialTab, setRulesInitialTab] = useState<RulesTab>('custos');
  const [preloadedTableCar, setPreloadedTableCar] = useState<string | null>(null);
  const [isNewAnalysisOpen, setIsNewAnalysisOpen] = useState(false);

  // Persist every change automatically to localStorage
  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  // Live re-evaluation of all audit rows whenever rules or imported entries change
  const evaluatedAuditRows = useMemo(
    () => evaluateAllEntries(persisted.rawAuditEntries, persisted.rules),
    [persisted.rawAuditEntries, persisted.rules]
  );

  const sidebarErrorCount = useMemo(() => {
    const auditErrors = evaluatedAuditRows.filter(
      (r) => r.status === 'error'
    ).length;
    if (persisted.scenario === '6x1') {
      return Math.max(auditErrors, 3);
    }
    return Math.max(auditErrors, 14);
  }, [evaluatedAuditRows, persisted.scenario]);

  function handleNavigate(route: NavRoute) {
    setActiveRoute(route);
    if (route === 'construtor-horarios' && persisted.selectedLine === 'all') {
      setPersisted((prev) => ({ ...prev, selectedLine: '208' }));
    }
  }

  function handleEditCategories() {
    setRulesInitialTab('categorias');
    setActiveRoute('regras-parametros');
  }

  function handleOpenLineDetails(lineId: string) {
    setPersisted((prev) => ({ ...prev, selectedLine: lineId }));
    setActiveRoute('auditoria-quadros');
  }

  function handleImportEntries(fileName: string, entries: RawAuditEntry[]) {
    setPersisted((prev) => ({
      ...prev,
      activeFileName: fileName,
      rawAuditEntries: entries,
    }));
  }

  function handleSimulateInBuilder(lineCode: string, tableCar: string) {
    setPersisted((prev) => ({ ...prev, selectedLine: lineCode }));
    setPreloadedTableCar(tableCar);
    setActiveRoute('construtor-horarios');
  }

  function handleSaveRules(updated: CompanyRules) {
    setPersisted((prev) => ({ ...prev, rules: updated }));
  }

  function handleToggleCategory(categoryId: string) {
    setPersisted((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.id === categoryId ? { ...cat, enabled: !cat.enabled } : cat
      ),
    }));
  }

  function handleAddCategory(payload: {
    name: string;
    description: string;
    metricLabel: string;
    metricValue: string;
  }) {
    setPersisted((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          id: `cat-custom-${Date.now()}`,
          key: 'custom',
          name: payload.name,
          description: payload.description,
          enabled: true,
          isDefault: false,
          customMetricLabel: payload.metricLabel,
          customMetricValue: payload.metricValue,
          customMetricSubtext: 'Monitoramento personalizado ativo',
        },
      ],
    }));
  }

  function handleRemoveCategory(categoryId: string) {
    setPersisted((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== categoryId),
    }));
  }

  function handleResetLocalData() {
    const fresh = clearPersistedState();
    setPersisted(fresh);
    setPreloadedTableCar(null);
  }

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        errorCount={sidebarErrorCount}
        importedBaseName={persisted.importedBaseName}
        onResetData={handleResetLocalData}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <TopHeader
          scenario={persisted.scenario}
          onScenarioChange={(scenario) =>
            setPersisted((prev) => ({ ...prev, scenario }))
          }
          selectedLine={
            activeRoute === 'construtor-horarios' && persisted.selectedLine === 'all'
              ? '208'
              : persisted.selectedLine
          }
          onSelectLine={(selectedLine) =>
            setPersisted((prev) => ({ ...prev, selectedLine }))
          }
          lines={BUS_LINES}
          onNewAnalysis={() => setIsNewAnalysisOpen(true)}
          showAllOption={activeRoute !== 'construtor-horarios'}
        />

        <main className="flex-1 p-6 pb-16">
          {activeRoute === 'visao-geral' && (
            <DashboardView
              scenario={persisted.scenario}
              selectedLine={persisted.selectedLine}
              lines={BUS_LINES}
              auditRows={evaluatedAuditRows}
              rules={persisted.rules}
              categories={persisted.categories}
              onEditCategories={handleEditCategories}
              onOpenLineDetails={handleOpenLineDetails}
            />
          )}

          {activeRoute === 'auditoria-quadros' && (
            <AuditView
              scenario={persisted.scenario}
              selectedLine={persisted.selectedLine}
              auditRows={evaluatedAuditRows}
              rules={persisted.rules}
              activeFileName={persisted.activeFileName}
              onImportEntries={handleImportEntries}
              onSimulateInBuilder={handleSimulateInBuilder}
            />
          )}

          {activeRoute === 'construtor-horarios' && (
            <BuilderView
              selectedLine={
                persisted.selectedLine === 'all' ? '208' : persisted.selectedLine
              }
              lines={BUS_LINES}
              rules={persisted.rules}
              scenario={persisted.scenario}
              preloadedTableCar={preloadedTableCar}
            />
          )}

          {activeRoute === 'regras-parametros' && (
            <RulesView
              key={`${rulesInitialTab}-${persisted.rules.fuelCostPerKm}-${persisted.rules.minInterjornadaHours}`}
              rules={persisted.rules}
              onSaveRules={handleSaveRules}
              categories={persisted.categories}
              onToggleCategory={handleToggleCategory}
              onAddCategory={handleAddCategory}
              onRemoveCategory={handleRemoveCategory}
              initialTab={rulesInitialTab}
            />
          )}
        </main>

        {/* Mandatory Fixed Privacy Footer */}
        <footer className="sticky bottom-0 z-10 bg-surface-container border-t border-outline px-6 py-2 flex items-center justify-center gap-1.5 text-on-surface-variant">
          <Lock className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
          <span className="text-xs font-medium text-on-surface-variant">
            Seus dados são apenas visíveis para você
          </span>
        </footer>
      </div>

      <NewAnalysisModal
        isOpen={isNewAnalysisOpen}
        onClose={() => setIsNewAnalysisOpen(false)}
        lines={BUS_LINES}
        currentScenario={persisted.scenario}
        onStartAnalysis={({ baseName, scenario, focusLine }) => {
          setPersisted((prev) => ({
            ...prev,
            importedBaseName: baseName,
            scenario,
            selectedLine: focusLine,
          }));
          setActiveRoute('auditoria-quadros');
        }}
      />
    </div>
  );
}
