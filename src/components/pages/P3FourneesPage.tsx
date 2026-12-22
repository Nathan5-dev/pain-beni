import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateFr } from '../../utils/rules';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  DisclosurePanel,
  inputCls,
  labelCls,
  Modal,
  PageHeader,
  StatusText,
} from '../ui/Primitives';

export function P3FourneesPage() {
  const {
    db,
    currentUser,
    getProduitName,
    getMatiereName,
    getMatiereUnite,
    getEspaceName,
    createFournee,
    deleteFournee,
    recordFourneeProduction,
    recordMouvementMP,
  } = useApp();

  const isFour = currentUser?.role === 'responsable_production';
  const isMagasin = currentUser?.role === 'magasinier';
  const magId = currentUser?.espaceId ?? 'MAG-1';

  const [tab, setTab] = useState<'fournees' | 'recettes' | 'mouvements'>('fournees');

  // Four batch form
  const [batchOpen, setBatchOpen] = useState(false);
  const [recetteId, setRecetteId] = useState(db.recettes[0]?.id ?? '');
  const [nombreLots, setNombreLots] = useState(1);
  const [heureDebut, setHeureDebut] = useState('08:30');
  const [heureFin, setHeureFin] = useState('09:45');
  const [notes, setNotes] = useState('');
  const [consommations, setConsommations] = useState<Array<{ matiereId: string; quantiteReelle: number }>>(() => {
    const r = db.recettes[0];
    return r ? r.ingredients.map((i) => ({ matiereId: i.matiereId, quantiteReelle: i.quantite })) : [];
  });

  // Magasin production quantity modal
  const [prodModalId, setProdModalId] = useState<string | null>(null);
  const [qtyProduite, setQtyProduite] = useState(0);

  // Magasin MP movement form
  const [mvtOpen, setMvtOpen] = useState(false);
  const [mvtMatId, setMvtMatId] = useState(db.matieresPremieres[0]?.id ?? '');
  const [mvtType, setMvtType] = useState<'entree' | 'sortie'>('entree');
  const [mvtQty, setMvtQty] = useState(25);
  const [mvtMotif, setMvtMotif] = useState('');
  const [mvtError, setMvtError] = useState<string | null>(null);

  const handleSelectRecette = (newId: string) => {
    setRecetteId(newId);
    const r = db.recettes.find((x) => x.id === newId);
    if (r) {
      setConsommations(
        r.ingredients.map((i) => ({
          matiereId: i.matiereId,
          quantiteReelle: Number((i.quantite * nombreLots).toFixed(2)),
        }))
      );
    }
  };

  const handleSubmitFournee = (e: React.FormEvent) => {
    e.preventDefault();
    const r = db.recettes.find((x) => x.id === recetteId);
    if (!r) return;
    createFournee({
      date: '2026-12-22',
      heureDebut,
      heureFin,
      produitId: r.produitId,
      recetteId: r.id,
      demandeRefs: db.demandes
        .filter((d) => d.statut === 'validee' || d.statut === 'partiellement_livree')
        .map((d) => d.id),
      nombreLots,
      matieresConsommees: consommations.filter((c) => c.quantiteReelle > 0),
      notes,
    });
    setBatchOpen(false);
    setNotes('');
  };

  const handleMvtSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMvtError(null);
    const res = recordMouvementMP({
      matiereId: mvtMatId,
      type: mvtType,
      quantite: mvtQty,
      motif: mvtMotif || (mvtType === 'entree' ? 'Réception stock MP' : 'Sortie vers le Four Principal'),
      espaceId: magId,
    });
    if (!res.ok) {
      setMvtError(res.error ?? 'Erreur');
    } else {
      setMvtOpen(false);
      setMvtMotif('');
    }
  };

  const activeDemandes = db.demandes.filter((d) => d.statut === 'validee' || d.statut === 'partiellement_livree');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fournées et recettes"
        description={
          isFour
            ? 'Supervisez les fournées à partir des demandes validées des guichets, consultez les recettes et enregistrez les matières premières réellement consommées.'
            : 'Enregistrez les quantités produites par fournée ainsi que les entrées et sorties de matières premières au magasin.'
        }
        actions={
          isFour ? (
            <button type="button" onClick={() => setBatchOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>Nouvelle fournée</span>
            </button>
          ) : isMagasin ? (
            <button
              type="button"
              onClick={() => {
                setTab('mouvements');
                setMvtOpen(true);
              }}
              className={btnPrimary}
            >
              <Plus className="w-4 h-4" />
              <span>Mouvement matière première</span>
            </button>
          ) : undefined
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('fournees')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            tab === 'fournees' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Fournées ({db.fournees.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('recettes')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            tab === 'recettes' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Recettes ({db.recettes.length})
        </button>
        {isMagasin && (
          <button
            type="button"
            onClick={() => setTab('mouvements')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
              tab === 'mouvements' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Entrées / sorties MP ({db.stocks.mouvementsMP.length})
          </button>
        )}
      </div>

      {tab === 'fournees' && (
        <div className="space-y-5">
          {isFour && (
            <DisclosurePanel
              title="Enregistrer une fournée (matières réellement consommées)"
              subtitle="La saisie des quantités produites finales relève du magasinier dans l'espace Magasin"
              open={batchOpen}
              onToggle={() => setBatchOpen((o) => !o)}
            >
              <form onSubmit={handleSubmitFournee} className="space-y-4">
                <div className="grid sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Recette / Produit</label>
                    <select value={recetteId} onChange={(e) => handleSelectRecette(e.target.value)} className={inputCls}>
                      {db.recettes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {getProduitName(r.produitId)} — lot de {r.rendement}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Nombre de lots</label>
                    <input
                      type="number"
                      min={1}
                      value={nombreLots}
                      onChange={(e) => {
                        const n = Math.max(1, Number(e.target.value));
                        setNombreLots(n);
                        const r = db.recettes.find((x) => x.id === recetteId);
                        if (r) {
                          setConsommations(
                            r.ingredients.map((i) => ({
                              matiereId: i.matiereId,
                              quantiteReelle: Number((i.quantite * n).toFixed(2)),
                            }))
                          );
                        }
                      }}
                      className={`${inputCls} tabular-nums`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelCls}>Début</label>
                      <input type="time" value={heureDebut} onChange={(e) => setHeureDebut(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Fin</label>
                      <input type="time" value={heureFin} onChange={(e) => setHeureFin(e.target.value)} className={inputCls} />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                    Matières premières réellement consommées
                  </div>
                  <div className="space-y-2">
                    {consommations.map((c, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-7">
                          <select
                            value={c.matiereId}
                            onChange={(e) =>
                              setConsommations((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, matiereId: e.target.value } : it))
                              )
                            }
                            className={inputCls}
                          >
                            {db.matieresPremieres.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.nom} ({m.unite})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-4">
                          <input
                            type="number"
                            step="0.05"
                            min={0}
                            value={c.quantiteReelle}
                            onChange={(e) =>
                              setConsommations((prev) =>
                                prev.map((it, i) =>
                                  i === idx ? { ...it, quantiteReelle: Math.max(0, Number(e.target.value)) } : it
                                )
                              )
                            }
                            className={`${inputCls} tabular-nums`}
                          />
                        </div>
                        <div className="col-span-1 flex justify-end">
                          <button
                            type="button"
                            aria-label="Supprimer l'ingrédient"
                            onClick={() => setConsommations((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Notes de production</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ajustement d'hydratation, observations de cuisson..."
                    className={inputCls}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setBatchOpen(false)} className={btnSecondary}>
                    Annuler
                  </button>
                  <button type="submit" className={btnPrimary}>
                    Enregistrer la fournée
                  </button>
                </div>
              </form>
            </DisclosurePanel>
          )}

          {isFour && activeDemandes.length > 0 && (
            <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5">
              <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                Demandes guichets guidant la production
              </div>
              <div className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                {activeDemandes.map((d) => (
                  <div key={d.id} className="flex flex-wrap items-center gap-x-2">
                    <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">{d.id}</span>
                    <span>·</span>
                    <span>{getEspaceName(d.guichetId)}</span>
                    <span>·</span>
                    <span>
                      {d.lignes.map((l) => `${l.quantiteDemandee} ${getProduitName(l.produitId)}`).join(', ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {db.fournees.map((f) => (
              <div
                key={f.id}
                className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#EFEFEB] dark:border-[#232832]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold">{f.id}</span>
                      <span className="text-zinc-400">·</span>
                      <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {getProduitName(f.produitId)} ({f.nombreLots} lot{f.nombreLots > 1 ? 's' : ''})
                      </span>
                      <span className="text-zinc-400">·</span>
                      <StatusText
                        label={f.statut === 'enregistree_magasin' ? 'Quantité produite enregistrée' : 'En attente saisie magasin'}
                        tone={f.statut === 'enregistree_magasin' ? 'green' : 'amber'}
                      />
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {formatDateFr(f.date)} · {f.heureDebut}–{f.heureFin} · Responsable : {f.responsableFour}
                      {f.quantiteProduiteMagasin !== null && (
                        <>
                          {' '}· Produit : <strong className="tabular-nums text-zinc-800 dark:text-zinc-200">{f.quantiteProduiteMagasin} unités</strong>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isMagasin && f.statut === 'en_attente_magasin' && (
                      <button
                        type="button"
                        onClick={() => {
                          const r = db.recettes.find((x) => x.id === f.recetteId);
                          setQtyProduite(r ? r.rendement * f.nombreLots : 100);
                          setProdModalId(f.id);
                        }}
                        className={btnPrimary}
                      >
                        Saisir quantité produite
                      </button>
                    )}
                    {isFour && f.statut === 'en_attente_magasin' && (
                      <button type="button" onClick={() => deleteFournee(f.id)} className={btnDanger}>
                        Supprimer
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                  {f.matieresConsommees.map((m) => (
                    <span key={m.matiereId} className="tabular-nums">
                      {getMatiereName(m.matiereId)} : <strong>{m.quantiteReelle} {getMatiereUnite(m.matiereId)}</strong>
                    </span>
                  ))}
                </div>
                {f.notes && <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 italic">{f.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'recettes' && (
        <div className="grid md:grid-cols-2 gap-4">
          {db.recettes.map((r) => (
            <div key={r.id} className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5">
              <div className="text-base font-bold text-zinc-900 dark:text-zinc-100">{getProduitName(r.produitId)}</div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Rendement : <span className="tabular-nums">{r.rendement} pièces</span> · Cuisson :{' '}
                <span className="tabular-nums">{r.tempsCuissonMin} min</span> à{' '}
                <span className="tabular-nums">{r.temperatureC} °C</span>
              </div>
              <div className="mt-4 pt-3 border-t border-[#EFEFEB] dark:border-[#232832] space-y-1.5">
                {r.ingredients.map((i) => (
                  <div key={i.matiereId} className="flex justify-between text-sm">
                    <span className="text-zinc-700 dark:text-zinc-300">{getMatiereName(i.matiereId)}</span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                      {i.quantite} {getMatiereUnite(i.matiereId)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'mouvements' && isMagasin && (
        <div className="space-y-4">
          <DisclosurePanel
            title="Saisir une entrée ou sortie de matière première"
            subtitle="Met à jour immédiatement la fiche de stock du Magasin"
            open={mvtOpen}
            onToggle={() => setMvtOpen((o) => !o)}
          >
            <form onSubmit={handleMvtSubmit} className="space-y-3">
              {mvtError && (
                <div className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-md px-3 py-2">
                  {mvtError}
                </div>
              )}
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Matière première</label>
                  <select value={mvtMatId} onChange={(e) => setMvtMatId(e.target.value)} className={inputCls}>
                    {db.matieresPremieres.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nom} (dispo : {db.stocks.matieresPremieres[magId]?.[m.id] ?? 0} {m.unite})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Type de mouvement</label>
                  <select value={mvtType} onChange={(e) => setMvtType(e.target.value as 'entree' | 'sortie')} className={inputCls}>
                    <option value="entree">Entrée en stock</option>
                    <option value="sortie">Sortie vers le Four</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Quantité ({getMatiereUnite(mvtMatId)})</label>
                  <input
                    type="number"
                    min={0.1}
                    step="0.1"
                    value={mvtQty}
                    onChange={(e) => setMvtQty(Math.max(0, Number(e.target.value)))}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Motif / Référence</label>
                <input
                  type="text"
                  required
                  value={mvtMotif}
                  onChange={(e) => setMvtMotif(e.target.value)}
                  placeholder="Ex. Réception fournisseur ou sortie fournées du jour"
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setMvtOpen(false)} className={btnSecondary}>
                  Annuler
                </button>
                <button type="submit" className={btnPrimary}>
                  Enregistrer le mouvement
                </button>
              </div>
            </form>
          </DisclosurePanel>

          <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#E4E4E0] dark:border-[#262B33]">
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Matière</th>
                  <th className="py-2.5 px-4 font-medium">Type</th>
                  <th className="py-2.5 px-4 font-medium text-right">Quantité</th>
                  <th className="py-2.5 px-4 font-medium">Motif</th>
                  <th className="py-2.5 px-4 font-medium">Auteur</th>
                </tr>
              </thead>
              <tbody>
                {db.stocks.mouvementsMP.map((m) => (
                  <tr key={m.id} className="border-b border-[#F2F2EE] dark:border-[#20252E] last:border-b-0">
                    <td className="py-2.5 px-4 font-mono text-xs">{formatDateFr(m.date)}</td>
                    <td className="py-2.5 px-4 font-medium">{getMatiereName(m.matiereId)}</td>
                    <td className="py-2.5 px-4">
                      <StatusText
                        label={m.type === 'entree' ? 'Entrée' : 'Sortie'}
                        tone={m.type === 'entree' ? 'green' : 'amber'}
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {m.type === 'entree' ? '+' : '-'}
                      {m.quantite} {getMatiereUnite(m.matiereId)}
                    </td>
                    <td className="py-2.5 px-4 text-zinc-600 dark:text-zinc-400">{m.motif}</td>
                    <td className="py-2.5 px-4 text-xs text-zinc-500">{m.auteur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Magasin production entry modal */}
      <Modal
        open={Boolean(prodModalId)}
        onClose={() => setProdModalId(null)}
        title={`Enregistrer la quantité produite — ${prodModalId ?? ''}`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Cette quantité sera ajoutée immédiatement au stock de produits finis du {getEspaceName(magId)}.
          </p>
          <div>
            <label className={labelCls}>Quantité réellement produite (unités)</label>
            <input
              type="number"
              min={1}
              value={qtyProduite}
              onChange={(e) => setQtyProduite(Math.max(0, Number(e.target.value)))}
              className={`${inputCls} tabular-nums`}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setProdModalId(null)} className={btnSecondary}>
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                if (prodModalId) recordFourneeProduction(prodModalId, qtyProduite, magId);
                setProdModalId(null);
              }}
              className={btnPrimary}
            >
              Valider et mettre en stock
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
