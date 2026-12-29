import React from 'react';
import { AlertTriangle, LogOut, Trash2 } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'logout' | 'warning';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

/**
 * Compact Ya / Tidak confirmation popup used across User and Admin views
 * for every delete and logout action.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Ya',
  cancelLabel = 'Tidak',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  const isLogout = variant === 'logout';
  const isWarning = variant === 'warning';

  const iconBg = isWarning
    ? 'bg-amber-100 text-amber-700'
    : 'bg-rose-100 text-rose-600';
  const confirmBtn = isWarning
    ? 'bg-amber-600 hover:bg-amber-700 text-white'
    : 'bg-rose-600 hover:bg-rose-700 text-white';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[95] bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[330px] bg-white rounded-[26px] p-5 flex flex-col items-center text-center gap-3 shadow-2xl animate-aksara-in border border-slate-100"
      >
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${iconBg}`}>
          {isLogout ? (
            <LogOut className="w-6 h-6" />
          ) : isWarning ? (
            <AlertTriangle className="w-6 h-6" />
          ) : (
            <Trash2 className="w-6 h-6" />
          )}
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="text-base font-extrabold text-slate-900 leading-snug">{title}</h3>
          <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{description}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 w-full pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold transition-colors disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className={`h-10 rounded-2xl text-xs sm:text-sm font-bold transition-colors disabled:opacity-60 ${confirmBtn}`}
          >
            {loading ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
