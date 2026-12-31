import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { t } from '../../shared/i18n';
import type { Language, WsNotification } from '../../shared/types';

export function ConfirmModal({
  open,
  lang,
  title,
  message,
  confirmLabel,
  danger = false,
  noteValue,
  notePlaceholder,
  onNoteChange,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  lang: Language;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  noteValue?: string;
  notePlaceholder?: string;
  onNoteChange?: (v: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onCancel}
    >
      <div
        className="qg-surface-elevated w-full max-w-md rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-xl font-bold text-[#faf5f0]">{title}</h3>
        <p className="text-sm text-[#d4c0c7] mt-2 leading-relaxed">{message}</p>

        {onNoteChange !== undefined && (
          <div className="mt-4">
            <input
              type="text"
              value={noteValue ?? ''}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder={notePlaceholder}
              className="w-full rounded-lg bg-[#16050b] border border-[#d4a64a]/30 px-3 py-2.5 text-sm text-[#faf5f0] placeholder:text-[#8f7680] focus:border-[#f0cb72] focus:outline-none"
            />
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[#e4d5da] bg-[#2a0a16] border border-[#d4a64a]/25 hover:border-[#d4a64a]/60 whitespace-nowrap"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${
              danger
                ? 'bg-[#be123c] hover:bg-[#e11d48] text-white border border-[#fb7185]/50'
                : 'qg-gold-button'
            }`}
          >
            {confirmLabel ?? t(lang, 'confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastStack({
  toasts,
  lang,
  onDismiss,
}: {
  toasts: WsNotification[];
  lang: Language;
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-16 end-4 z-50 flex flex-col gap-1.5 w-[calc(100%-2rem)] max-w-xs pointer-events-none">
      {toasts.map((toast) => {
        const msg = lang === 'ar' ? toast.messageAr : toast.messageEn;
        const border =
          toast.level === 'success'
            ? 'border-[#10b981]/60'
            : toast.level === 'danger'
              ? 'border-[#ef4444]/60'
              : toast.level === 'warning'
                ? 'border-[#f0cb72]/70'
                : 'border-[#22d3ee]/50';
        const Icon =
          toast.level === 'success'
            ? CheckCircle2
            : toast.level === 'danger' || toast.level === 'warning'
              ? AlertTriangle
              : Info;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl bg-[#220711]/95 border ${border} px-4 py-3 shadow-2xl flex items-start gap-3`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0 text-[#f0cb72]" />
            <p className="text-xs sm:text-sm text-[#faf5f0] flex-1 leading-snug">{msg}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label={t(lang, 'close')}
              className="text-[#cbb8be] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
