import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ApprobationItem } from '../../types/painbeni';
import { formatDateFr, formatDateTimeFr, formatMoney } from '../../utils/rules';
import { btnDanger, btnPrimary, EmptyState, inputCls, PageHeader, StatusText } from '../ui/Primitives';

const TYPE_LABELS: Record<ApprobationItem['type'], string> = {
  etat_besoin: 'État de besoin',
  achat_mp: 'Achat matières premières',
  sortie_exceptionnelle: 'Sortie exceptionnelle',
  depense_importante: 'Dépense importante',
  changement_prix: 'Changement de prix',
  investissement_reparation: 'Investissement / Réparation',
  inventaire: 'Inventaire',
  rapport_financier: 'Rapport financier',
};

export function P10ApprobationsPage() {
  const { db, getEspaceName, decideApprobation } = useApp();
  const [filter, setFilter] = useState<'en_attente' | 'toutes' | 'approuve' | 'refuse'>('en_attente');
  const [comments, setComments] = useState<Record<string, string>>({});

  const items = db.approbations.filter((a) => (filter === 'toutes' ? true : a.statut === filter));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approbations"
        description="Approuvez ou refusez les états de besoin, commandes et achats de matières premières, sorties exceptionnelles, dépenses importantes, modifications de prix, réparations et inventaires."
      />

      <div className="flex flex-wrap gap-1 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg w-fit">
        {(['en_attente', 'approuve', 'refuse', 'toutes'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              filter === st ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {st === 'en_attente'
              ? `En attente (${db.approbations.filter((a) => a.statut === 'en_attente').length})`
              : st === 'approuve'
                ? 'Approuvées'
                : st === 'refuse'
                  ? 'Refusées'
                  : 'Toutes'}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState title="Aucune opération dans cette liste" description="Toutes les demandes filtrées ont été traitées." />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                    <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">{item.referenceId}</span>
                    <span>·</span>
                    <span>{TYPE_LABELS[item.type]}</span>
                    <span>·</span>
                    <span>{getEspaceName(item.espaceId)}</span>
                    <span>·</span>
                    <StatusText
                      label={item.statut === 'approuve' ? 'Approuvé' : item.statut === 'refuse' ? 'Refusé' : 'En attente'}
                      tone={item.statut === 'approuve' ? 'green' : item.statut === 'refuse' ? 'red' : 'amber'}
                    />
                  </div>
                  <h2 className="mt-1 text-base font-bold text-zinc-900 dark:text-zinc-100">{item.titre}</h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">{item.description}</p>
                  <div className="text-xs text-zinc-500 mt-1">
                    Demandé par <strong>{item.demandeur}</strong> le {formatDateFr(item.date)}
                  </div>
                </div>
                {item.montant !== null && (
                  <div className="font-mono text-lg font-bold tabular-nums text-zinc-900 dark:text-zinc-100 shrink-0">
                    {formatMoney(item.montant)}
                  </div>
                )}
              </div>

              {item.statut === 'en_attente' ? (
                <div className="pt-3 border-t border-[#EFEFEB] dark:border-[#232832] flex flex-col sm:flex-row gap-2 sm:items-center">
                  <input
                    type="text"
                    placeholder="Commentaire de décision (facultatif)..."
                    value={comments[item.id] ?? ''}
                    onChange={(e) => setComments((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    className={`${inputCls} flex-1`}
                  />
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => decideApprobation(item.id, 'refuse', comments[item.id] ?? '')}
                      className={btnDanger}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Refuser</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => decideApprobation(item.id, 'approuve', comments[item.id] ?? '')}
                      className={btnPrimary}
                    >
                      <Check className="w-4 h-4" />
                      <span>Approuver</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-[#EFEFEB] dark:border-[#232832] text-xs text-zinc-500">
                  Décidé par <strong>{item.decidePar}</strong> le {item.dateDecision ? formatDateTimeFr(item.dateDecision) : '—'}
                  {item.commentaireDecision ? ` — « ${item.commentaireDecision} »` : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
