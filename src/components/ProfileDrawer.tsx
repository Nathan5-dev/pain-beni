import React, { useState } from 'react';
import { LogOut, Mail, Moon, Phone, RotateCcw, Send, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLE_LABELS } from '../utils/rules';
import { btnPrimary, btnSecondary, inputCls, labelCls, Modal } from './ui/Primitives';

export function ProfileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { currentUser, currentEspace, theme, toggleTheme, logout, resetDatabase, submitFeedback } = useApp();
  const [feedback, setFeedback] = useState('');

  if (!currentUser) return null;

  const handleFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    submitFeedback(feedback);
    setFeedback('');
  };

  return (
    <Modal open={open} onClose={onClose} title="Profil et paramètres" maxWidth="max-w-lg">
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E4E4E0] dark:border-[#262B33]">
          <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">{currentUser.nom}</div>
          <div className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">{currentUser.email}</div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-zinc-500 dark:text-zinc-400">Rôle attribué</div>
              <div className="font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                {currentUser.role ? ROLE_LABELS[currentUser.role] : '—'}
              </div>
            </div>
            <div>
              <div className="text-zinc-500 dark:text-zinc-400">Espace d’affectation</div>
              <div className="font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                {currentEspace ? currentEspace.nom : 'Supervision globale'}
              </div>
            </div>
            <div>
              <div className="text-zinc-500 dark:text-zinc-400">Téléphone</div>
              <div className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                {currentUser.telephone || '—'}
              </div>
            </div>
            <div>
              <div className="text-zinc-500 dark:text-zinc-400">Membre depuis</div>
              <div className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                {currentUser.dateInscription}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2.5 pb-5 border-b border-[#E4E4E0] dark:border-[#262B33]">
          <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Apparence et session</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={toggleTheme} className={btnSecondary}>
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span>{theme === 'light' ? 'Passer au thème sombre' : 'Passer au thème clair'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                logout();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-md border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Déconnexion</span>
            </button>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                resetDatabase();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-amber-700 dark:text-zinc-400 dark:hover:text-amber-400 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser les données démo (recharger les JSON de Bukavu)</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Informations du développeur</div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
              PainBeni — Boulangerie multi-guichets · Bukavu, Sud-Kivu (RDC). Application prototype conçue avec React &amp; Tailwind CSS.
            </p>
            <div className="mt-2.5 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                <Phone className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                <a href="tel:+243995245899" className="font-mono hover:text-amber-700 dark:hover:text-amber-400 underline underline-offset-2">
                  +243 99 52 45 899
                </a>
              </div>
              <div className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                <Mail className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                <a href="mailto:nathancirhuza5@gmail.com" className="hover:text-amber-700 dark:hover:text-amber-400 underline underline-offset-2">
                  nathancirhuza5@gmail.com
                </a>
              </div>
            </div>
          </div>
          <form onSubmit={handleFeedback} className="space-y-2.5 pt-2">
            <label htmlFor="dev-feedback" className={labelCls}>
              Envoyer un retour au développeur
            </label>
            <textarea
              id="dev-feedback"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Décrivez votre suggestion ou remarque..."
              className={inputCls}
            />
            <button type="submit" className={btnPrimary}>
              <Send className="w-3.5 h-3.5" />
              <span>Envoyer le retour</span>
            </button>
          </form>
        </div>
      </div>
    </Modal>
  );
}
