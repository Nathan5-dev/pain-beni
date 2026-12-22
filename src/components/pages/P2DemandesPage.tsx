import React, { useState } from 'react';
import { PackageCheck, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Demande, DemandeLigne, Expedition } from '../../types/painbeni';
import { formatDateFr } from '../../utils/rules';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  DisclosurePanel,
  EmptyState,
  inputCls,
  labelCls,
  Modal,
  PageHeader,
  StatusText,
} from '../ui/Primitives';

const STATUT_LABEL: Record<Demande['statut'], { label: string; tone: 'neutral' | 'amber' | 'green' | 'red' | 'blue' }> = {
  brouillon: { label: 'Brouillon', tone: 'neutral' },
  validee: { label: 'Validée', tone: 'blue' },
  partiellement_livree: { label: 'Partiellement livrée', tone: 'amber' },
  livree: { label: 'Livrée', tone: 'green' },
  annulee: { label: 'Annulée', tone: 'red' },
};

export function P2DemandesPage() {
  const {
    db,
    currentUser,
    getEspaceName,
    getProduitName,
    saveDemande,
    cancelDemande,
    deleteDemandeBrouillon,
    allocateDemande,
    confirmReceptionFromDemande,
  } = useApp();
  const isGuichet = currentUser?.role === 'guichetier';
  const isMagasin = currentUser?.role === 'magasinier';

  const [panelOpen, setPanelOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [observations, setObservations] = useState('');
  const [lines, setLines] = useState<Array<{ produitId: string; quantiteDemandee: number }>>([
    { produitId: db.produits[0]?.id ?? '', quantiteDemandee: 50 },
  ]);

  const [allocModal, setAllocModal] = useState<Demande | null>(null);
  const [allocValues, setAllocValues] = useState<Record<string, number>>({});
  const [statusFilter, setStatusFilter] = useState<'toutes' | Demande['statut']>('toutes');

  // Accuser réception modal (guichetier on P2)
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [recDemandeId, setRecDemandeId] = useState('');
  const [recExpeditionId, setRecExpeditionId] = useState<string | undefined>(undefined);
  const [recValues, setRecValues] = useState<Record<string, number>>({});
  const [recComment, setRecComment] = useState('');

  const myActiveDemandes = db.demandes.filter(
    (d) =>
      (!isGuichet || d.guichetId === currentUser?.espaceId) &&
      (d.statut === 'validee' || d.statut === 'partiellement_livree')
  );

  const visibleDemandes = db.demandes
    .filter((d) => (isGuichet ? d.guichetId === currentUser?.espaceId : true))
    .filter((d) => (statusFilter === 'toutes' ? true : d.statut === statusFilter));

  const openNew = () => {
    setEditingId(undefined);
    setObservations('');
    setLines([{ produitId: db.produits[0]?.id ?? '', quantiteDemandee: 50 }]);
    setPanelOpen(true);
  };

  const openEditDraft = (dem: Demande) => {
    setEditingId(dem.id);
    setObservations(dem.observations);
    setLines(dem.lignes.map((l) => ({ produitId: l.produitId, quantiteDemandee: l.quantiteDemandee })));
    setPanelOpen(true);
  };

  const handleSave = (valider: boolean) => {
    const clean = lines.filter((l) => l.produitId && l.quantiteDemandee > 0);
    if (clean.length === 0) return;
    const payloadLines: DemandeLigne[] = clean.map((l) => ({
      produitId: l.produitId,
      quantiteDemandee: l.quantiteDemandee,
      quantiteAllouee: 0,
      quantiteExpediee: 0,
      quantiteRecue: 0,
    }));
    saveDemande({ id: editingId, lignes: payloadLines, observations, valider });
    setPanelOpen(false);
    setEditingId(undefined);
  };

  const openAllocation = (dem: Demande) => {
    const map: Record<string, number> = {};
    dem.lignes.forEach((l) => {
      map[l.produitId] = l.quantiteAllouee > 0 ? l.quantiteAllouee : l.quantiteDemandee;
    });
    setAllocValues(map);
    setAllocModal(dem);
  };

  const getPendingExpeditionsForDemande = (demandeId: string): Expedition[] =>
    db.expeditions.filter((e) => e.demandeId === demandeId && e.statut === 'en_transit');

  const initReceptionState = (dem: Demande, exp?: Expedition) => {
    setRecDemandeId(dem.id);
    const chosenExp = exp ?? getPendingExpeditionsForDemande(dem.id)[0];
    setRecExpeditionId(chosenExp?.id);
    const values: Record<string, number> = {};
    if (chosenExp) {
      chosenExp.lignes.forEach((l) => {
        values[l.produitId] = l.quantiteExpediee;
      });
    } else {
      dem.lignes.forEach((l) => {
        const cible = l.quantiteAllouee > 0 ? l.quantiteAllouee : l.quantiteDemandee;
        values[l.produitId] = Math.max(0, cible - l.quantiteRecue);
      });
    }
    setRecValues(values);
    setRecComment('');
  };

  const openReceptionModal = (dem?: Demande) => {
    const target = dem ?? myActiveDemandes[0];
    if (!target) return;
    initReceptionState(target);
    setRecModalOpen(true);
  };

  const selectedRecDem = db.demandes.find((d) => d.id === recDemandeId);
  const selectedRecExps = selectedRecDem ? getPendingExpeditionsForDemande(selectedRecDem.id) : [];
  const activeExp = recExpeditionId ? selectedRecExps.find((e) => e.id === recExpeditionId) : undefined;

  const handleConfirmReception = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecDem) return;
    confirmReceptionFromDemande(selectedRecDem.id, recValues, recComment, activeExp?.id);
    setRecModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Demandes de produits"
        description={
          isGuichet
            ? 'Préparez la demande matinale de votre guichet et accusez réception des produits livrés sur vos demandes en cours pour les ajouter à votre stock.'
            : 'Examinez les demandes des guichets et répartissez les quantités à livrer selon la disponibilité des stocks.'
        }
        actions={
          isGuichet && (
            <>
              <button
                type="button"
                disabled={myActiveDemandes.length === 0}
                onClick={() => openReceptionModal()}
                className={btnSecondary}
              >
                <PackageCheck className="w-4 h-4" />
                <span>Accuser réception</span>
              </button>
              <button type="button" onClick={openNew} className={btnPrimary}>
                <Plus className="w-4 h-4" />
                <span>Nouvelle demande</span>
              </button>
            </>
          )
        }
      />

      {isGuichet && (
        <DisclosurePanel
          title={editingId ? `Modifier le brouillon ${editingId}` : 'Saisir une demande matinale'}
          subtitle="Cliquez pour déplier ou replier le formulaire de saisie"
          open={panelOpen}
          onToggle={() => setPanelOpen((o) => !o)}
        >
          <div className="space-y-4">
            <div className="space-y-2.5">
              {lines.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-7 sm:col-span-8">
                    <label className={labelCls}>Produit</label>
                    <select
                      value={line.produitId}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, produitId: e.target.value } : item))
                        )
                      }
                      className={inputCls}
                    >
                      {db.produits.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nom} ({p.unite})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-3 sm:col-span-3">
                    <label className={labelCls}>Quantité</label>
                    <input
                      type="number"
                      min={1}
                      value={line.quantiteDemandee}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, quantiteDemandee: Math.max(0, Number(e.target.value)) } : item
                          )
                        )
                      }
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      aria-label="Retirer cette ligne"
                      disabled={lines.length === 1}
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-2 text-zinc-500 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [...prev, { produitId: db.produits[0]?.id ?? '', quantiteDemandee: 20 }])
                }
                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                + Ajouter un produit
              </button>
            </div>

            <div>
              <label htmlFor="dem-obs" className={labelCls}>
                Observations
              </label>
              <textarea
                id="dem-obs"
                rows={2}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Précisions éventuelles (heure souhaitée, urgence...)"
                className={inputCls}
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" onClick={() => handleSave(false)} className={btnSecondary}>
                Enregistrer en brouillon
              </button>
              <button type="button" onClick={() => handleSave(true)} className={btnPrimary}>
                Valider et transmettre
              </button>
            </div>
          </div>
        </DisclosurePanel>
      )}

      {/* Filter tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg w-fit">
        {(['toutes', 'brouillon', 'validee', 'partiellement_livree', 'livree', 'annulee'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              statusFilter === st
                ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {st === 'toutes' ? 'Toutes' : STATUT_LABEL[st].label}
          </button>
        ))}
      </div>

      {visibleDemandes.length === 0 ? (
        <EmptyState
          title="Aucune demande trouvée"
          description="Aucune demande ne correspond au filtre sélectionné."
        />
      ) : (
        <div className="space-y-3">
          {visibleDemandes.map((dem) => {
            const st = STATUT_LABEL[dem.statut];
            const pendingExps = getPendingExpeditionsForDemande(dem.id);
            const isInProgress = dem.statut === 'validee' || dem.statut === 'partiellement_livree';
            return (
              <div
                key={dem.id}
                className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#EFEFEB] dark:border-[#232832]">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">{dem.id}</span>
                      <span className="text-zinc-400">·</span>
                      <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                        {getEspaceName(dem.guichetId)}
                      </span>
                      <span className="text-zinc-400">·</span>
                      <StatusText label={st.label} tone={st.tone} />
                      {pendingExps.length > 0 && (
                        <>
                          <span className="text-zinc-400">·</span>
                          <StatusText
                            label={`${pendingExps.length} livraison(s) en transit`}
                            tone="amber"
                          />
                        </>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {formatDateFr(dem.date)} · Demandé par {dem.creePar}
                      {dem.observations ? ` · ${dem.observations}` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isGuichet && dem.statut === 'brouillon' && (
                      <>
                        <button type="button" onClick={() => openEditDraft(dem)} className={btnSecondary}>
                          Modifier
                        </button>
                        <button type="button" onClick={() => deleteDemandeBrouillon(dem.id)} className={btnDanger}>
                          Supprimer
                        </button>
                      </>
                    )}
                    {isGuichet && isInProgress && (
                      <>
                        <button
                          type="button"
                          onClick={() => openReceptionModal(dem)}
                          className={btnPrimary}
                        >
                          <PackageCheck className="w-4 h-4" />
                          <span>Accuser réception</span>
                        </button>
                        <button type="button" onClick={() => cancelDemande(dem.id)} className={btnDanger}>
                          Annuler la demande
                        </button>
                      </>
                    )}
                    {isMagasin && isInProgress && (
                      <button type="button" onClick={() => openAllocation(dem)} className={btnPrimary}>
                        Répartir les quantités
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFEB] dark:border-[#232832]">
                        <th className="py-2 pr-3 font-medium">Produit</th>
                        <th className="py-2 px-3 font-medium text-right">Demandée</th>
                        <th className="py-2 px-3 font-medium text-right">Allouée</th>
                        <th className="py-2 px-3 font-medium text-right">Expédiée</th>
                        <th className="py-2 px-3 font-medium text-right">Reçue</th>
                        <th className="py-2 pl-3 font-medium text-right">Reste à livrer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dem.lignes.map((l) => {
                        const cible = l.quantiteAllouee > 0 ? l.quantiteAllouee : l.quantiteDemandee;
                        const reste = Math.max(0, cible - l.quantiteRecue);
                        return (
                          <tr key={l.produitId} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                            <td className="py-2 pr-3 font-medium text-zinc-900 dark:text-zinc-100">
                              {getProduitName(l.produitId)}
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums">{l.quantiteDemandee}</td>
                            <td className="py-2 px-3 text-right tabular-nums">{l.quantiteAllouee || '—'}</td>
                            <td className="py-2 px-3 text-right tabular-nums">{l.quantiteExpediee}</td>
                            <td className="py-2 px-3 text-right tabular-nums">{l.quantiteRecue}</td>
                            <td className={`py-2 pl-3 text-right tabular-nums font-semibold ${reste > 0 && dem.statut !== 'annulee' ? 'text-amber-700 dark:text-amber-400' : 'text-zinc-500'}`}>
                              {dem.statut === 'annulee' ? '—' : reste}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Accuser réception modal (Guichetier) */}
      <Modal
        open={recModalOpen}
        onClose={() => setRecModalOpen(false)}
        title="Accuser réception d'une demande en cours"
      >
        <form onSubmit={handleConfirmReception} className="space-y-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Sélectionnez la demande en cours concernée et indiquez les quantités effectivement reçues.
            Elles seront immédiatement ajoutées au stock de <strong>{getEspaceName(currentUser?.espaceId ?? null)}</strong> sans nouvelle déduction au dépôt.
          </p>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="rec-demande" className={labelCls}>
                Demande en cours
              </label>
              <select
                id="rec-demande"
                value={recDemandeId}
                onChange={(e) => {
                  const nextDem = db.demandes.find((d) => d.id === e.target.value);
                  if (nextDem) initReceptionState(nextDem);
                }}
                className={inputCls}
              >
                {myActiveDemandes.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} — {formatDateFr(d.date)} ({STATUT_LABEL[d.statut].label})
                  </option>
                ))}
              </select>
            </div>

            {selectedRecExps.length > 0 && (
              <div>
                <label htmlFor="rec-exp" className={labelCls}>
                  Expédition en transit liée
                </label>
                <select
                  id="rec-exp"
                  value={recExpeditionId ?? ''}
                  onChange={(e) => {
                    if (!selectedRecDem) return;
                    const chosen = selectedRecExps.find((x) => x.id === e.target.value);
                    initReceptionState(selectedRecDem, chosen);
                  }}
                  className={inputCls}
                >
                  {selectedRecExps.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.id} ({formatDateFr(e.date)})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {selectedRecDem && (
            <div className="space-y-2.5 pt-2 border-t border-[#EFEFEB] dark:border-[#232832]">
              <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Produits reçus ({activeExp ? `selon l'expédition ${activeExp.id}` : 'sur le reste à livrer'})
              </div>
              {(activeExp ? activeExp.lignes : selectedRecDem.lignes).map((line) => {
                const refQty = 'quantiteExpediee' in line && activeExp
                  ? line.quantiteExpediee
                  : Math.max(
                      0,
                      (('quantiteAllouee' in line && line.quantiteAllouee > 0 ? line.quantiteAllouee : ('quantiteDemandee' in line ? line.quantiteDemandee : 0)) -
                        ('quantiteRecue' in line && line.quantiteRecue ? line.quantiteRecue : 0))
                    );
                return (
                  <div key={line.produitId} className="grid grid-cols-12 gap-3 items-center">
                    <div className="col-span-7">
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {getProduitName(line.produitId)}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {activeExp ? 'Quantité expédiée' : 'Reste attendu'} :{' '}
                        <span className="font-mono tabular-nums">{refQty}</span>
                      </div>
                    </div>
                    <div className="col-span-5">
                      <label className={labelCls}>Quantité reçue</label>
                      <input
                        type="number"
                        min={0}
                        value={recValues[line.produitId] ?? 0}
                        onChange={(e) =>
                          setRecValues((prev) => ({
                            ...prev,
                            [line.produitId]: Math.max(0, Number(e.target.value)),
                          }))
                        }
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <label htmlFor="rec-comment" className={labelCls}>
              Observation / Écart constaté
            </label>
            <textarea
              id="rec-comment"
              rows={2}
              value={recComment}
              onChange={(e) => setRecComment(e.target.value)}
              placeholder="Ex. Livraison conforme, ou quantité manquante à signaler..."
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRecModalOpen(false)} className={btnSecondary}>
              Annuler
            </button>
            <button type="submit" className={btnPrimary}>
              Confirmer la réception
            </button>
          </div>
        </form>
      </Modal>

      {/* Allocation Modal for Magasin */}
      <Modal
        open={Boolean(allocModal)}
        onClose={() => setAllocModal(null)}
        title={`Répartition des quantités — ${allocModal?.id ?? ''}`}
      >
        {allocModal && (
          <div className="space-y-4">
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Guichet : <strong>{getEspaceName(allocModal.guichetId)}</strong>. Ajustez les quantités à servir selon le stock disponible au dépôt.
            </p>
            <div className="space-y-3">
              {allocModal.lignes.map((l) => {
                const depotDispo = db.stocks.produitsFinis[currentUser?.espaceId ?? 'MAG-1']?.[l.produitId] ?? 0;
                return (
                  <div key={l.produitId} className="grid grid-cols-12 gap-3 items-center pb-3 border-b border-[#EFEFEB] dark:border-[#232832]">
                    <div className="col-span-6">
                      <div className="text-sm font-semibold">{getProduitName(l.produitId)}</div>
                      <div className="text-xs text-zinc-500">
                        Demandée : <span className="tabular-nums">{l.quantiteDemandee}</span> · Dispo dépôt : <span className="tabular-nums">{depotDispo}</span>
                      </div>
                    </div>
                    <div className="col-span-6">
                      <label className={labelCls}>Quantité allouée à servir</label>
                      <input
                        type="number"
                        min={0}
                        value={allocValues[l.produitId] ?? 0}
                        onChange={(e) =>
                          setAllocValues((prev) => ({
                            ...prev,
                            [l.produitId]: Math.max(0, Number(e.target.value)),
                          }))
                        }
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAllocModal(null)} className={btnSecondary}>
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  allocateDemande(allocModal.id, allocValues);
                  setAllocModal(null);
                }}
                className={btnPrimary}
              >
                Enregistrer la répartition
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
