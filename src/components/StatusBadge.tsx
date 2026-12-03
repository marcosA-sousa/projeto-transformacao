import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AuditStatus } from '../types/transit';

interface StatusBadgeProps {
  status: AuditStatus;
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  if (status === 'error') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-error-container text-on-error-container border border-error/25 text-xs font-medium whitespace-nowrap"
      >
        <ShieldAlert className="w-3.5 h-3.5 text-error shrink-0" aria-hidden="true" />
        <span>{label ?? 'Erro CLT'}</span>
      </span>
    );
  }

  if (status === 'warning') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-warning-container text-on-warning-container border border-warning/25 text-xs font-medium whitespace-nowrap"
      >
        <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0" aria-hidden="true" />
        <span>{label ?? 'Atenção'}</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-success-container text-on-success-container border border-success/20 text-xs font-medium whitespace-nowrap"
    >
      <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
      <span>{label ?? 'Conforme'}</span>
    </span>
  );
}
