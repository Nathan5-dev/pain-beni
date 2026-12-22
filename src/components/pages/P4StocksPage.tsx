import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Expedition } from '../../types/painbeni';
import { formatDateFr } from '../../utils/rules';
import {
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
  Modal,
  PageHeader,
  StatusText,
} from '../ui/Primitives';

export function P4StocksPage() {
  const {
    db,
    currentUser,
    getEspaceName,
    getProduitName,
    getMatiereName,
    getMatiereUnite,
    createExpedition,
    confirmReception,
    declarePerte,
    recordStockCorrection,
  } = useApp();

  const role = currentUser?.role;
  const isGuichet = role === 'guichetier';
  const isMagasin = role === 'magasinier';
  const isManager = role === 'gestionnaire_principal';

  const activeSiteId = currentUser?.espaceId ?? 'MAG-1';

  const [tab, setTab] = useState<'stocks' | 'expeditions' | 'pertes'>('stocks');

  // Shipment modal (Magasin)
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [expDemandeId, setExpDemandeId] = useState(
    db.demandes.find((d) => d.statut === 'validee' || d.statut === 'partiellement_livree')?.id ?? ''
  );
  const [expLines, setExpLines] = useState<Record<string, number>>({});
  const [expError, setExpError] = useState<string | null>(null);

  // Reception modal (Guichet)
  const [recModal, setRecModal] = useState<Expedition | null>(null);
  const [recValues, setRecValues] = useState<Record<string, number>>({});
  const [recComment, setRecComment] = useState('');

  // Damaged modal
  const [perteModalOpen, setPerteModalOpen] = useState(false);
  const [perteProdId, setPerteProdId] = useState(db.produits[0]?.id ?? '');
  const [perteQty, setPerteQty] = useState(1);
  const [perteMotif, setPerteMotif] = useState('');
  const [perteError, setPerteError] = useState<string | null>(null);

  // Correction modal (Magasin)
  const [corModalOpen, setCorModalOpen] = useState(false);
  const [corType, setCorType] = useState<'produit_fini' | 'matiere_premiere'>('produit_fini');
  const [corArticle, setCorArticle] = useState(db.produits[0]?.id ?? '');
  const [corDelta, setCorDelta] = useState(-1);
  const [corMotif, setCorMotif] = useState('');

  const visibleExpeditions = db.expeditions.filter((e) =>
    isGuichet ? e.guichetId === currentUser?.espaceId : true
  );
  const visiblePertes = db.pertes.filter((p) =>
    isGuichet ? p.espaceId === currentUser?.espaceId : true
  );

  const openExpModal = () => {
    const dem = db.demandes.find((d) => d.id === expDemandeId) ?? db.demandes.find((d) => d.statut === 'validee' || d.statut === 'partiellement_livree');
    if (dem) {
      setExpDemandeId(dem.id);
      const map: Record<string, number> = {};
      dem.lignes.forEach((l) => {
        const cible = l.quantiteAllouee > 0 ? l.quantiteAllouee : l.quantiteDemandee;
        const reste = Math.max(0, cible - l.quantiteExpediee);
        map[l.produitId] = reste;
      });
      setExpLines(map);
    }
    setExpError(null);
    setExpModalOpen(true);
  };

  const selectedDem = db.demandes.find((d) => d.id === expDemandeId);

  const handleSubmitExpedition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDem) return;
    const lignes = Object.entries(expLines).map(([produitId, quantiteExpediee]) => ({
      produitId,
      quantiteExpediee,
    }));
    const res = createExpedition({
      demandeId: selectedDem.id,
      magasinId: activeSiteId,
      guichetId: selectedDem.guichetId,
      lignes,
    });
    if (!res.ok) {
      setExpError(res.error ?? 'Erreur');
    } else {
      setExpModalOpen(false);
    }
  };

  const openReception = (exp: Expedition) => {
    const map: Record<string, number> = {};
    exp.lignes.forEach((l) => {
      map[l.produitId] = l.quantiteExpediee;
    });
    setRecValues(map);
    setRecComment('');
    setRecModal(exp);
  };

  const handlePerte = (e: React.FormEvent) => {
    e.preventDefault();
    setPerteError(null);
    const res = declarePerte({
      espaceId: activeSiteId,
      produitId: perteProdId,
      quantite: perteQty,
      motif: perteMotif,
    });
    if (!res.ok) {
      setPerteError(res.error ?? 'Erreur');
    } else {
      setPerteModalOpen(false);
      setPerteMotif('');
      setPerteQty(1);
    }
  };

  const handleCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    recordStockCorrection({
      espaceId: activeSiteId,
      typeStock: corType,
      articleId: corArticle,
      quantiteDelta: corDelta,
      motif: corMotif,
    });
    setCorModalOpen(false);
    setCorMotif('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stocks, expéditions et réceptions"
        description={
          isGuichet
            ? 'Consultez le stock de votre guichet, confirmez les livraisons (y compris partielles) et déclarez les produits abîmés. Aucun produit n’est retourné au dépôt.'
            : isMagasin
              ? 'Gérez les stocks du dépôt, préparez les expéditions vers les guichets (en transit), déclarez les pertes et validez les corrections.'
              : 'Vue globale en lecture seule des stocks et livraisons sur l’ensemble des sites.'
        }
        actions={
          <>
            {isMagasin && (
              <>
                <button type="button" onClick={() => setCorModalOpen(true)} className={btnSecondary}>
                  Correction stock
                </button>
                <button type="button" onClick={openExpModal} className={btnPrimary}>
                  <Plus className="w-4 h-4" />
                  <span>Nouvelle expédition</span>
                </button>
              </>
            )}
            {(isGuichet || isMagasin) && (
              <button type="button" onClick={() => setPerteModalOpen(true)} className={btnSecondary}>
                Déclarer perte / abîmés
              </button>
            )}
          </>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('stocks')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            tab === 'stocks' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Stocks actuels
        </button>
        <button
          type="button"
          onClick={() => setTab('expeditions')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            tab === 'expeditions' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Expéditions &amp; réceptions ({visibleExpeditions.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('pertes')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
            tab === 'pertes' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Produits abîmés ({visiblePertes.length})
        </button>
      </div>

      {tab === 'stocks' && (
        <div className="space-y-6">
          {/* Produits finis */}
          <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E4E4E0] dark:border-[#262B33]">
              <h2 className="text-sm font-bold">
                {isGuichet
                  ? `Stock produits finis — ${getEspaceName(activeSiteId)}`
                  : 'Stock produits finis par emplacement'}
              </h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFEB] dark:border-[#232832]">
                  <th className="py-2.5 px-4 font-medium">Produit</th>
                  {isGuichet ? (
                    <th className="py-2.5 px-4 font-medium text-right">Quantité disponible</th>
                  ) : (
                    <>
                      {db.espaces
                        .filter((e) => e.type === 'magasin' || e.type === 'guichet')
                        .map((site) => (
                          <th key={site.id} className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                            {site.code}
                          </th>
                        ))}
                      <th className="py-2.5 px-4 font-medium text-right">Total</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {db.produits.map((p) => {
                  const sites = db.espaces.filter((e) => e.type === 'magasin' || e.type === 'guichet');
                  const total = sites.reduce((sum, s) => sum + (db.stocks.produitsFinis[s.id]?.[p.id] ?? 0), 0);
                  return (
                    <tr key={p.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                      <td className="py-2.5 px-4 font-medium">
                        {p.nom} <span className="text-xs text-zinc-400">({p.code})</span>
                      </td>
                      {isGuichet ? (
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                          {db.stocks.produitsFinis[activeSiteId]?.[p.id] ?? 0}
                        </td>
                      ) : (
                        <>
                          {sites.map((s) => (
                            <td key={s.id} className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {db.stocks.produitsFinis[s.id]?.[p.id] ?? 0}
                            </td>
                          ))}
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">{total}</td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Matières premières for Magasin & Manager */}
          {(isMagasin || isManager) && (
            <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
              <div className="px-5 py-3.5 border-b border-[#E4E4E0] dark:border-[#262B33]">
                <h2 className="text-sm font-bold">Matières premières — Magasin Central</h2>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFEB] dark:border-[#232832]">
                    <th className="py-2.5 px-4 font-medium">Matière</th>
                    <th className="py-2.5 px-4 font-medium text-right">Stock actuel</th>
                    <th className="py-2.5 px-4 font-medium text-right">Seuil d’alerte</th>
                    <th className="py-2.5 px-4 font-medium">État</th>
                  </tr>
                </thead>
                <tbody>
                  {db.matieresPremieres.map((m) => {
                    const qty = db.stocks.matieresPremieres['MAG-1']?.[m.id] ?? 0;
                    const low = qty <= m.seuilAlerte;
                    return (
                      <tr key={m.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                        <td className="py-2.5 px-4 font-medium">{m.nom}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                          {qty} {m.unite}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-zinc-500">
                          {m.seuilAlerte} {m.unite}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusText label={low ? 'À commander' : 'Nominal'} tone={low ? 'amber' : 'green'} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'expeditions' && (
        <div className="space-y-3">
          {visibleExpeditions.map((exp) => (
            <div key={exp.id} className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#EFEFEB] dark:border-[#232832]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold">{exp.id}</span>
                    <span className="text-zinc-400">·</span>
                    <span className="text-sm font-semibold">
                      {getEspaceName(exp.magasinId)} → {getEspaceName(exp.guichetId)}
                    </span>
                    <span className="text-zinc-400">·</span>
                    <StatusText
                      label={
                        exp.statut === 'en_transit'
                          ? 'En transit'
                          : exp.statut === 'recue_partielle'
                            ? 'Reçue avec écart'
                            : 'Reçue conforme'
                      }
                      tone={exp.statut === 'en_transit' ? 'amber' : exp.statut === 'recue_partielle' ? 'red' : 'green'}
                    />
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {formatDateFr(exp.date)} · Demande : <span className="font-mono">{exp.demandeId}</span> · Expédiée par {exp.expediePar}
                    {exp.recuPar ? ` · Reçue par ${exp.recuPar}` : ''}
                  </div>
                </div>
                {isGuichet && exp.statut === 'en_transit' && (
                  <button type="button" onClick={() => openReception(exp)} className={btnPrimary}>
                    Confirmer la réception
                  </button>
                )}
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400">
                      <th className="py-1.5 pr-3 font-medium">Produit</th>
                      <th className="py-1.5 px-3 font-medium text-right">Expédiée</th>
                      <th className="py-1.5 px-3 font-medium text-right">Reçue</th>
                      <th className="py-1.5 pl-3 font-medium text-right">Écart</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exp.lignes.map((l) => (
                      <tr key={l.produitId}>
                        <td className="py-1.5 pr-3 font-medium">{getProduitName(l.produitId)}</td>
                        <td className="py-1.5 px-3 text-right font-mono tabular-nums">{l.quantiteExpediee}</td>
                        <td className="py-1.5 px-3 text-right font-mono tabular-nums">{l.quantiteRecue ?? '—'}</td>
                        <td className={`py-1.5 pl-3 text-right font-mono tabular-nums font-semibold ${l.ecart < 0 ? 'text-red-600 dark:text-red-400' : 'text-zinc-500'}`}>
                          {l.quantiteRecue === null ? '—' : l.ecart === 0 ? '0' : l.ecart}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {exp.commentaireEcart && (
                <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">{exp.commentaireEcart}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'pertes' && (
        <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#E4E4E0] dark:border-[#262B33]">
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-4 font-medium">Site</th>
                <th className="py-2.5 px-4 font-medium">Produit</th>
                <th className="py-2.5 px-4 font-medium text-right">Quantité</th>
                <th className="py-2.5 px-4 font-medium">Motif</th>
                <th className="py-2.5 px-4 font-medium">Déclaré par</th>
              </tr>
            </thead>
            <tbody>
              {visiblePertes.map((p) => (
                <tr key={p.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                  <td className="py-2.5 px-4 font-mono text-xs">{formatDateFr(p.date)}</td>
                  <td className="py-2.5 px-4">{getEspaceName(p.espaceId)}</td>
                  <td className="py-2.5 px-4 font-medium">{getProduitName(p.produitId)}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700 dark:text-red-400 font-semibold">
                    -{p.quantite}
                  </td>
                  <td className="py-2.5 px-4 text-zinc-600 dark:text-zinc-400">{p.motif}</td>
                  <td className="py-2.5 px-4 text-xs text-zinc-500">{p.declarePar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Expedition Modal */}
      <Modal open={expModalOpen} onClose={() => setExpModalOpen(false)} title="Nouvelle expédition vers un guichet">
        <form onSubmit={handleSubmitExpedition} className="space-y-4">
          {expError && (
            <div className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-md px-3 py-2">
              {expError}
            </div>
          )}
          <div>
            <label className={labelCls}>Demande guichet concernée</label>
            <select
              value={expDemandeId}
              onChange={(e) => {
                setExpDemandeId(e.target.value);
                const dem = db.demandes.find((d) => d.id === e.target.value);
                if (dem) {
                  const m: Record<string, number> = {};
                  dem.lignes.forEach((l) => {
                    const cible = l.quantiteAllouee > 0 ? l.quantiteAllouee : l.quantiteDemandee;
                    m[l.produitId] = Math.max(0, cible - l.quantiteExpediee);
                  });
                  setExpLines(m);
                }
              }}
              className={inputCls}
            >
              {db.demandes
                .filter((d) => d.statut === 'validee' || d.statut === 'partiellement_livree')
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} — {getEspaceName(d.guichetId)}
                  </option>
                ))}
            </select>
          </div>
          {selectedDem && (
            <div className="space-y-2.5">
              {selectedDem.lignes.map((l) => {
                const dispo = db.stocks.produitsFinis[activeSiteId]?.[l.produitId] ?? 0;
                return (
                  <div key={l.produitId} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-7">
                      <div className="text-sm font-medium">{getProduitName(l.produitId)}</div>
                      <div className="text-xs text-zinc-500">Dispo dépôt : {dispo}</div>
                    </div>
                    <div className="col-span-5">
                      <input
                        type="number"
                        min={0}
                        value={expLines[l.produitId] ?? 0}
                        onChange={(e) =>
                          setExpLines((prev) => ({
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
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpModalOpen(false)} className={btnSecondary}>
              Annuler
            </button>
            <button type="submit" className={btnPrimary}>
              Expédier (mettre en transit)
            </button>
          </div>
        </form>
      </Modal>

      {/* Reception Modal */}
      <Modal
        open={Boolean(recModal)}
        onClose={() => setRecModal(null)}
        title={`Confirmation de réception — ${recModal?.id ?? ''}`}
      >
        {recModal && (
          <div className="space-y-4">
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Seules les quantités effectivement reçues entrent dans le stock du guichet, sans nouvelle déduction au dépôt.
            </p>
            {recModal.lignes.map((l) => (
              <div key={l.produitId} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-7">
                  <div className="text-sm font-medium">{getProduitName(l.produitId)}</div>
                  <div className="text-xs text-zinc-500">Quantité expédiée : {l.quantiteExpediee}</div>
                </div>
                <div className="col-span-5">
                  <input
                    type="number"
                    min={0}
                    max={l.quantiteExpediee}
                    value={recValues[l.produitId] ?? 0}
                    onChange={(e) =>
                      setRecValues((prev) => ({ ...prev, [l.produitId]: Math.max(0, Number(e.target.value)) }))
                    }
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              </div>
            ))}
            <div>
              <label className={labelCls}>Commentaire / Justification d’écart</label>
              <textarea
                rows={2}
                value={recComment}
                onChange={(e) => setRecComment(e.target.value)}
                placeholder="Ex. 3 baguettes manquantes ou écrasées à l'arrivée..."
                className={inputCls}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRecModal(null)} className={btnSecondary}>
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmReception(recModal.id, recValues, recComment);
                  setRecModal(null);
                }}
                className={btnPrimary}
              >
                Confirmer la réception
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Perte Modal */}
      <Modal open={perteModalOpen} onClose={() => setPerteModalOpen(false)} title="Déclarer des produits abîmés" maxWidth="max-w-md">
        <form onSubmit={handlePerte} className="space-y-3">
          {perteError && (
            <div className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-md px-3 py-2">
              {perteError}
            </div>
          )}
          <div>
            <label className={labelCls}>Produit</label>
            <select value={perteProdId} onChange={(e) => setPerteProdId(e.target.value)} className={inputCls}>
              {db.produits.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nom} (dispo : {db.stocks.produitsFinis[activeSiteId]?.[p.id] ?? 0})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Quantité abîmée (déduite immédiatement)</label>
            <input
              type="number"
              min={1}
              value={perteQty}
              onChange={(e) => setPerteQty(Math.max(1, Number(e.target.value)))}
              className={`${inputCls} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>Motif</label>
            <input
              type="text"
              required
              value={perteMotif}
              onChange={(e) => setPerteMotif(e.target.value)}
              placeholder="Ex. Chute lors de la manutention"
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPerteModalOpen(false)} className={btnSecondary}>
              Annuler
            </button>
            <button type="submit" className={btnPrimary}>
              Enregistrer la perte
            </button>
          </div>
        </form>
      </Modal>

      {/* Correction Modal */}
      <Modal open={corModalOpen} onClose={() => setCorModalOpen(false)} title="Valider une correction de stock" maxWidth="max-w-md">
        <form onSubmit={handleCorrection} className="space-y-3">
          <div>
            <label className={labelCls}>Type de stock</label>
            <select
              value={corType}
              onChange={(e) => {
                const t = e.target.value as 'produit_fini' | 'matiere_premiere';
                setCorType(t);
                setCorArticle(t === 'produit_fini' ? db.produits[0]?.id ?? '' : db.matieresPremieres[0]?.id ?? '');
              }}
              className={inputCls}
            >
              <option value="produit_fini">Produit fini</option>
              <option value="matiere_premiere">Matière première</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Article</label>
            <select value={corArticle} onChange={(e) => setCorArticle(e.target.value)} className={inputCls}>
              {corType === 'produit_fini'
                ? db.produits.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nom}
                    </option>
                  ))
                : db.matieresPremieres.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nom} ({getMatiereUnite(m.id)})
                    </option>
                  ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Ajustement (+ ajout / - retrait)</label>
            <input
              type="number"
              value={corDelta}
              onChange={(e) => setCorDelta(Number(e.target.value))}
              className={`${inputCls} tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>Justification</label>
            <input
              type="text"
              required
              value={corMotif}
              onChange={(e) => setCorMotif(e.target.value)}
              placeholder="Ex. Écart constaté lors du recomptage physique"
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCorModalOpen(false)} className={btnSecondary}>
              Annuler
            </button>
            <button type="submit" className={btnPrimary}>
              Valider la correction
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
