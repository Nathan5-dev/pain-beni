import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Flame,
  History,
  Home,
  Menu,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  UserCircle,
  Users,
  Wallet,
  Wheat,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageId } from '../types/painbeni';
import { PAGE_METADATA, ROLE_ALLOWED_PAGES, ROLE_LABELS } from '../utils/rules';
import { ProfileDrawer } from './ProfileDrawer';

const PAGE_ICONS: Record<PageId, React.ComponentType<{ className?: string }>> = {
  P1: Home,
  P2: ClipboardList,
  P3: Flame,
  P4: Package,
  P5: ArrowLeftRight,
  P6: ShoppingBag,
  P7: FileText,
  P8: Wallet,
  P9: ClipboardCheck,
  P10: ShieldCheck,
  P11: Users,
  P13: Building2,
  P14: History,
  P15: Receipt,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { currentUser, currentEspace, activePage, setActivePage, toast, dismissToast } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  if (!currentUser || !currentUser.role) return null;

  const allowedPages = ROLE_ALLOWED_PAGES[currentUser.role];
  const spaceTitle =
    currentUser.role === 'gestionnaire_principal'
      ? 'Gestionnaire principal'
      : currentEspace?.nom ?? ROLE_LABELS[currentUser.role];

  const handleNav = (page: PageId) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F6F3] dark:bg-[#0E1014] text-zinc-900 dark:text-zinc-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-[#14171C] border-r border-[#E4E4E0] dark:border-[#262B33] sticky top-0 h-screen no-print">
        <div className="px-5 py-4 border-b border-[#E4E4E0] dark:border-[#262B33] flex items-center gap-2.5">
          <Wheat className="w-5 h-5 text-amber-700 dark:text-amber-500 shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-base font-bold leading-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
              PainBeni
            </div>
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">{spaceTitle}</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Navigation principale">
          {allowedPages.map((pageId) => {
            const Icon = PAGE_ICONS[pageId];
            const meta = PAGE_METADATA[pageId];
            const isActive = activePage === pageId;
            return (
              <button
                key={pageId}
                type="button"
                onClick={() => handleNav(pageId)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-amber-700/10 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 font-semibold'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1C2028]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{meta.shortTitle}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-3 border-t border-[#E4E4E0] dark:border-[#262B33]">
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="w-full flex items-center gap-2.5 text-left hover:bg-zinc-50 dark:hover:bg-[#1C2028] rounded-md p-1.5 transition-colors cursor-pointer"
          >
            <UserCircle className="w-7 h-7 text-zinc-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {currentUser.nom}
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {ROLE_LABELS[currentUser.role]}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-white dark:bg-[#14171C] h-full flex flex-col border-r border-[#E4E4E0] dark:border-[#262B33]">
            <div className="px-5 py-4 border-b border-[#E4E4E0] dark:border-[#262B33] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wheat className="w-5 h-5 text-amber-700 dark:text-amber-500" />
                <span className="font-display font-bold text-base">PainBeni</span>
              </div>
              <button
                type="button"
                aria-label="Fermer le menu"
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-2.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400 border-b border-[#E4E4E0] dark:border-[#262B33]">
              {spaceTitle}
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
              {allowedPages.map((pageId) => {
                const Icon = PAGE_ICONS[pageId];
                const meta = PAGE_METADATA[pageId];
                const isActive = activePage === pageId;
                return (
                  <button
                    key={pageId}
                    type="button"
                    onClick={() => handleNav(pageId)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer ${
                      isActive
                        ? 'bg-amber-700/10 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 font-semibold'
                        : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#1C2028]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{meta.shortTitle}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/95 dark:bg-[#14171C]/95 backdrop-blur border-b border-[#E4E4E0] dark:border-[#262B33] flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Ouvrir le menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {activePage !== 'P1' ? (
              <button
                type="button"
                onClick={() => setActivePage('P1')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-200 hover:text-amber-700 dark:hover:text-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Retour</span>
              </button>
            ) : (
              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap truncate">
                Pain Béni · {spaceTitle}
              </span>
            )}

            {activePage !== 'P1' && (
              <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                <span>/</span>
                <span className="truncate">{spaceTitle}</span>
                <span>/</span>
                <span className="text-zinc-800 dark:text-zinc-200 font-medium truncate">
                  {PAGE_METADATA[activePage].title}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            aria-label="Profil et paramètres"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1E2228] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="hidden sm:inline">{currentUser.nom}</span>
            <UserCircle className="w-5 h-5 text-zinc-500 dark:text-zinc-400" />
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 right-4 z-50 max-w-sm bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2.5 rounded-lg shadow-lg flex items-center justify-between gap-3 text-xs font-medium no-print"
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Fermer la notification"
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <ProfileDrawer open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
