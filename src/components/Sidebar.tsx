import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  LayoutDashboard,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { NavRoute } from '../types/transit';

interface SidebarProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  errorCount: number;
  importedBaseName: string;
  onResetData: () => void;
}

const APP_LOGO_SRC = '/assets/aistudio/logo-app_8fbfa415.jpg';

export function Sidebar({
  activeRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  errorCount,
  importedBaseName,
  onResetData,
}: SidebarProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const navItems: {
    id: NavRoute;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'visao-geral', label: 'Visão Geral', icon: LayoutDashboard },
    {
      id: 'auditoria-quadros',
      label: 'Auditoria de Quadros',
      icon: ClipboardCheck,
      badge: errorCount,
    },
    { id: 'construtor-horarios', label: 'Construtor & Casamentos', icon: Clock },
    { id: 'regras-parametros', label: 'Regras & Parâmetros', icon: SlidersHorizontal },
  ];

  return (
    <aside
      aria-label="Menu Lateral"
      className={`${
        collapsed ? 'w-[76px]' : 'w-64'
      } shrink-0 min-h-screen bg-secondary text-on-secondary flex flex-col justify-between border-r border-outline transition-all duration-150 ease-out`}
    >
      <div>
        {/* Brand Header with Attached Logo */}
        <div
          className={`${
            collapsed ? 'px-2.5' : 'px-4'
          } py-3 min-h-[72px] flex items-center justify-between gap-2 border-b border-on-surface-variant/30`}
        >
          <button
            type="button"
            onClick={() => onNavigate('visao-geral')}
            aria-label="Ir para Visão Geral — Projeto Transporte em Movimento"
            className="flex items-center justify-center rounded-md bg-white p-1.5 overflow-hidden shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            <img
              src={APP_LOGO_SRC}
              alt="Projeto Transporte em Movimento"
              referrerPolicy="no-referrer"
              className={`${
                collapsed ? 'h-9 w-9' : 'h-10 w-auto max-w-[164px]'
              } object-contain block`}
            />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
            className="w-7 h-7 rounded flex items-center justify-center text-outline-strong hover:text-on-secondary hover:bg-on-surface-variant/30 transition-colors duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Navegação Principal" className="p-3 flex flex-col gap-1">
          {!collapsed && (
            <span className="px-3 py-1.5 text-[11px] font-semibold tracking-wider text-outline-strong uppercase">
              Operação &amp; Auditoria
            </span>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-2' : 'justify-between px-3'
                } py-2.5 rounded text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-outline-strong hover:text-on-secondary hover:bg-on-surface-variant/30'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  {!collapsed && (
                    <span className="text-[13px] font-semibold truncate whitespace-nowrap">
                      {item.label}
                    </span>
                  )}
                </div>
                {!collapsed && typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    role="status"
                    className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-error text-on-error text-[11px] font-semibold tabular-nums shrink-0"
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Context Info Box + Local Data Reset */}
      {!collapsed && (
        <div className="p-4 border-t border-on-surface-variant/30 flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold tracking-wider text-outline-strong uppercase">
              Base Importada
            </span>
            <span className="text-[13px] text-on-secondary font-medium truncate">
              {importedBaseName}
            </span>
            <span className="text-xs text-outline-strong tabular-nums">
              12 linhas · 148 motoristas
            </span>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border border-on-surface-variant/40 text-outline-strong hover:text-on-secondary hover:bg-on-surface-variant/25 transition-colors duration-150 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Resetar dados locais</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetData();
                  setConfirmReset(false);
                }}
                className="flex-1 px-2 py-1.5 rounded bg-error text-on-error text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 px-2 py-1.5 rounded border border-on-surface-variant/40 text-outline-strong hover:text-on-secondary text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
