import React from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 border-b border-[#E4E4E0] dark:border-[#262B33]">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  meta,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  meta?: string;
  tone?: 'neutral' | 'amber' | 'green' | 'red';
}) {
  const toneClass =
    tone === 'amber'
      ? 'text-amber-700 dark:text-amber-400'
      : tone === 'green'
        ? 'text-emerald-700 dark:text-emerald-400'
        : tone === 'red'
          ? 'text-red-700 dark:text-red-400'
          : 'text-zinc-900 dark:text-zinc-100';

  return (
    <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-4">
      <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className={`mt-1.5 text-2xl font-bold tabular-nums font-display ${toneClass}`}>{value}</div>
      {meta && <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{meta}</div>}
    </div>
  );
}

export function StatusText({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue';
}) {
  const cls =
    tone === 'green'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'amber'
        ? 'text-amber-700 dark:text-amber-400'
        : tone === 'red'
          ? 'text-red-700 dark:text-red-400'
          : tone === 'blue'
            ? 'text-sky-700 dark:text-sky-400'
            : 'text-zinc-600 dark:text-zinc-400';

  return <span className={`text-xs font-semibold whitespace-nowrap ${cls}`}>{label}</span>;
}

export function DisclosurePanel({
  title,
  subtitle,
  open,
  onToggle,
  children,
}: {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-zinc-50 dark:hover:bg-[#1E2228] transition-colors cursor-pointer"
      >
        <div>
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</div>
          {subtitle && <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</div>}
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-zinc-500 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-5 py-4 border-t border-[#E4E4E0] dark:border-[#262B33] bg-[#FAFAF8] dark:bg-[#13161B]">
          {children}
        </div>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg shadow-xl`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-3.5 bg-white dark:bg-[#171A1F] border-b border-[#E4E4E0] dark:border-[#262B33]">
          <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-[#171A1F] border border-dashed border-[#D6D6D0] dark:border-[#2D333D] rounded-lg p-8 text-center">
      <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</div>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-md bg-amber-700 hover:bg-amber-800 text-white dark:bg-amber-600 dark:hover:bg-amber-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-medium rounded-md border border-[#D8D8D2] dark:border-[#2E3440] bg-white dark:bg-[#1B1F26] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-[#232832] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50';

export const btnDanger =
  'inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

export const inputCls =
  'w-full px-3 py-2 text-sm rounded-md border border-[#D8D8D2] dark:border-[#2E3440] bg-white dark:bg-[#12151A] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-amber-700 dark:focus:border-amber-500';

export const labelCls = 'block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1';
