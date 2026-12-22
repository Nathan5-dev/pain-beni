import React, { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { EtatBesoin, EtatBesoinElement } from '../../types/painbeni';
import { computeEtatBesoinTotal, formatDateFr, formatDateTimeFr, formatMoney } from '../../utils/rules';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  DisclosurePanel,
  EmptyState,
  inputCls,
  labelCls,
  PageHeader,
  StatusText,
} from '../ui/Primitives';

export function P15EtatsBesoinPage() {
  const { db, currentUser, getEspaceName, createEtatBesoin, deleteEtatBesoin, decideEtatBesoin } = useApp();
  const isManager = currentUser?.role === 'gestionnaire_principal';
  const mySpaceId = currentUser?.espaceId ?? 'DIRECTION';

  const [formOpen, setFormOpen] = useState(false);
  const [titre, setTitre] = useState('');
  const [elements, setElements] = useState<EtatBesoinElement[]>([
    { designation: '', quantite: 1, prixUnitaire: 10000 },
  ]);

  const [managerSpaceFilter, setManagerSpaceFilter] = useState<string>(db.espaces[0]?.id ?? 'GUI-1');
  const [comments, setComments] = useState<Record<string, string>>({});

  const totalPreview = computeEtatBesoinTotal(elements);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = elements.filter((el) => el.designation.trim() && el.quantite > 0);
    if (!titre.trim() || clean.length === 0) return;
    createEtatBesoin({ titre, elements: clean });
    setTitre('');
    setElements([{ designation: '', quantite: 1, prixUnitaire: 10000 }]);
    setFormOpen(false);
  };

  const renderCard = (eb: EtatBesoin) => (
    <div key={eb.id} className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-3 border-b border-[#EFEFEB] dark:border-[#232832]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">{eb.id}</span>
            <span>·</span>
            <span>{formatDateFr(eb.date)}</span>
            <span>·</span>
            <span>{getEspaceName(eb.espaceId)}</span>
            <span>·</span>
            <StatusText
              label={eb.statut === 'signe' ? 'Signé' : eb.statut === 'refuse' ? 'Refusé' : 'En attente de signature'}
              tone={eb.statut === 'signe' ? 'green' : eb.statut === 'refuse' ? 'red' : 'amber'}
            />
          </div>
          <h3 className="mt-1 text-base font-bold">{eb.titre}</h3>
          <div className="text-xs text-zinc-500">Émis par {eb.emetteur}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xs text-zinc-500">Prix total</div>
          <div className="font-mono text-lg font-bold tabular-nums">{formatMoney(eb.prixTotal)}</div>
        </div>
      </div>

      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-zinc-500">
            <th className="py-1 pr-2 font-medium">Élément demandé</th>
            <th className="py-1 px-2 font-medium text-right">Qté</th>
            <th className="py-1 px-2 font-medium text-right">Prix unitaire</th>
            <th className="py-1 pl-2 font-medium text-right">Sous-total</th>
          </tr>
        </thead>
        <tbody>
          {eb.elements.map((el, i) => (
            <tr key={i} className="border-t border-[#F4F4F0] dark:border-[#1E222A]">
              <td className="py-1.5 pr-2 font-medium">{el.designation}</td>
              <td className="py-1.5 px-2 text-right font-mono tabular-nums">{el.quantite}</td>
              <td className="py-1.5 px-2 text-right font-mono tabular-nums">{formatMoney(el.prixUnitaire)}</td>
              <td className="py-1.5 pl-2 text-right font-mono tabular-nums font-semibold">
                {formatMoney(el.quantite * el.prixUnitaire)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="pt-2 border-t border-[#EFEFEB] dark:border-[#232832]">
        {isManager && eb.statut === 'en_attente' ? (
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <input
              type="text"
              placeholder="Observation ou commentaire..."
              value={comments[eb.id] ?? ''}
              onChange={(e) => setComments((prev) => ({ ...prev, [eb.id]: e.target.value }))}
              className={`${inputCls} flex-1`}
            />
            <div className="flex gap-2 shrink-0">
              <button type="button" onClick={() => decideEtatBesoin(eb.id, 'refuse', comments[eb.id] ?? '')} className={btnDanger}>
                <X className="w-3.5 h-3.5" />
                <span>Refuser</span>
              </button>
              <button type="button" onClick={() => decideEtatBesoin(eb.id, 'signe', comments[eb.id] ?? '')} className={btnPrimary}>
                <Check className="w-4 h-4" />
                <span>Signer</span>
              </button>
            </div>
          </div>
        ) : eb.signePar ? (
          <div className="text-xs text-zinc-500">
            Décision par <strong>{eb.signePar}</strong> le {eb.dateSignature ? formatDateTimeFr(eb.dateSignature) : '—'}
            {eb.commentaire ? ` — « ${eb.commentaire} »` : ''}
          </div>
        ) : (
          !isManager &&
          eb.statut === 'en_attente' && (
            <div className="flex justify-end">
              <button type="button" onClick={() => deleteEtatBesoin(eb.id)} className={btnDanger}>
                Supprimer
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );

  const visibleList = isManager
    ? db.etatsBesoin.filter((e) => e.espaceId === managerSpaceFilter)
    : db.etatsBesoin.filter((e) => e.espaceId === mySpaceId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="États de besoin"
        description={
          isManager
            ? 'Consultez les états de besoin reçus dans des listes distinctes par espace d’origine (guichets, Four, Magasins) et signez chaque état.'
            : 'Émettez un état de besoin pour tout matériel, maintenance ou ressource hors demande de produits (P2). Il sera transmis au gestionnaire principal pour signature.'
        }
        actions={
          !isManager && (
            <button type="button" onClick={() => setFormOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>Nouvel état de besoin</span>
            </button>
          )
        }
      />

      {!isManager && (
        <DisclosurePanel
          title="Émettre un état de besoin"
          subtitle={`Prix total calculé automatiquement : ${formatMoney(totalPreview)}`}
          open={formOpen}
          onToggle={() => setFormOpen((o) => !o)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelCls}>Titre / Objet de l’état de besoin</label>
              <input
                type="text"
                required
                value={titre}
                onChange={(e) => setTitre(e.target.value)}
                placeholder="Ex. Achat petits matériels et consommables d'hygiène"
                className={inputCls}
              />
            </div>

            <div className="space-y-2">
              {elements.map((el, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-6 sm:col-span-6">
                    <label className={labelCls}>Désignation</label>
                    <input
                      type="text"
                      required
                      value={el.designation}
                      onChange={(e) =>
                        setElements((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, designation: e.target.value } : it))
                        )
                      }
                      placeholder="Ex. Pinces inox"
                      className={inputCls}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className={labelCls}>Qté</label>
                    <input
                      type="number"
                      min={1}
                      value={el.quantite}
                      onChange={(e) =>
                        setElements((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, quantite: Math.max(1, Number(e.target.value)) } : it))
                        )
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div className="col-span-3">
                    <label className={labelCls}>Prix unit. (FC)</label>
                    <input
                      type="number"
                      min={0}
                      value={el.prixUnitaire}
                      onChange={(e) =>
                        setElements((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, prixUnitaire: Math.max(0, Number(e.target.value)) } : it))
                        )
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div className="col-span-1 flex justify-end pb-1">
                    <button
                      type="button"
                      aria-label="Retirer cet élément"
                      disabled={elements.length === 1}
                      onClick={() => setElements((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-zinc-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setElements((prev) => [...prev, { designation: '', quantite: 1, prixUnitaire: 0 }])}
                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                + Ajouter un élément
              </button>
            </div>

            <div className="pt-3 border-t border-[#E4E4E0] dark:border-[#262B33] flex items-center justify-between">
              <div className="text-sm font-bold font-mono tabular-nums">Total : {formatMoney(totalPreview)}</div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setFormOpen(false)} className={btnSecondary}>
                  Annuler
                </button>
                <button type="submit" className={btnPrimary}>
                  Transmettre pour signature
                </button>
              </div>
            </div>
          </form>
        </DisclosurePanel>
      )}

      {isManager && (
        <div className="flex flex-wrap gap-1.5 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg w-fit">
          {db.espaces.map((s) => {
            const pendingCount = db.etatsBesoin.filter((e) => e.espaceId === s.id && e.statut === 'en_attente').length;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setManagerSpaceFilter(s.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  managerSpaceFilter === s.id
                    ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {s.nom}
                {pendingCount > 0 ? ` (${pendingCount})` : ''}
              </button>
            );
          })}
        </div>
      )}

      {visibleList.length === 0 ? (
        <EmptyState
          title="Aucun état de besoin"
          description={`Aucun état de besoin enregistré pour ${getEspaceName(isManager ? managerSpaceFilter : mySpaceId)}.`}
        />
      ) : (
        <div className="space-y-3">{visibleList.map(renderCard)}</div>
      )}
    </div>
  );
}
