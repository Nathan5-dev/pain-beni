import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Transfert } from '../../types/painbeni';
import { formatDateFr } from '../../utils/rules';
import {
  btnPrimary,
  btnSecondary,
  DisclosurePanel,
  inputCls,
  labelCls,
  Modal,
  PageHeader,
  StatusText,
} from '../ui/Primitives';

export function P5TransfertsPage() {
  const { db, currentUser, getEspaceName, getProduitName, createTransfert, confirmTransfertReception } = useApp();
  const isGuichet = currentUser?.role === 'guichetier';
  const guichetId = currentUser?.espaceId ?? '';

  const [formOpen, setFormOpen] = useState(false);
  const otherGuichets = db.espaces.filter((e) => e.type === 'guichet' && e.id !== guichetId);
  const [destId, setDestId] = useState(otherGuichets[0]?.id ?? '');
  const [prodId, setProdId] = useState(db.produits[0]?.id ?? '');
  const [qty, setQty] = useState(10);
  const [motif, setMotif] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [recModal, setRecModal] = useState<Transfert | null>(null);
  const [recQty, setRecQty] = useState(0);

  const visibleTransferts = db.transferts.filter((t) =>
    isGuichet ? t.sourceGuichetId === guichetId || t.destinationGuichetId === guichetId : true
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = createTransfert({
      sourceGuichetId: guichetId,
      destinationGuichetId: destId,
      produitId: prodId,
      quantiteEnvoyee: qty,
      motif,
    });
    if (!res.ok) {
      setError(res.error ?? 'Erreur');
    } else {
      setFormOpen(false);
      setMotif('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transferts entre guichets"
        description={
          isGuichet
            ? 'Enregistrez les dépannages exceptionnels au départ de votre guichet et confirmez les réceptions entrantes. Aucun produit ne retourne au dépôt.'
            : 'Consultation en lecture seule des quantités envoyées, en transit et reçues entre les guichets.'
        }
        actions={
          isGuichet && (
            <button type="button" onClick={() => setFormOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>Nouveau transfert</span>
            </button>
          )
        }
      />

      {isGuichet && (
        <DisclosurePanel
          title="Envoyer des produits vers un autre guichet"
          subtitle="La quantité envoyée est immédiatement déduite de votre stock et placée en transit"
          open={formOpen}
          onToggle={() => setFormOpen((o) => !o)}
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-md px-3 py-2">
                {error}
              </div>
            )}
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Guichet destinataire</label>
                <select value={destId} onChange={(e) => setDestId(e.target.value)} className={inputCls}>
                  {otherGuichets.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nom}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Produit</label>
                <select value={prodId} onChange={(e) => setProdId(e.target.value)} className={inputCls}>
                  {db.produits.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nom} (dispo : {db.stocks.produitsFinis[guichetId]?.[p.id] ?? 0})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Quantité envoyée</label>
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Motif du transfert</label>
              <input
                type="text"
                required
                value={motif}
                onChange={(e) => setMotif(e.target.value)}
                placeholder="Ex. Rupture temporaire au guichet destinataire"
                className={inputCls}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className={btnSecondary}>
                Annuler
              </button>
              <button type="submit" className={btnPrimary}>
                Enregistrer le départ
              </button>
            </div>
          </form>
        </DisclosurePanel>
      )}

      <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#E4E4E0] dark:border-[#262B33]">
              <th className="py-2.5 px-4 font-medium">Réf.</th>
              <th className="py-2.5 px-4 font-medium">Date</th>
              <th className="py-2.5 px-4 font-medium">Origine → Destination</th>
              <th className="py-2.5 px-4 font-medium">Produit</th>
              <th className="py-2.5 px-4 font-medium text-right">Envoyée</th>
              <th className="py-2.5 px-4 font-medium text-right">Reçue</th>
              <th className="py-2.5 px-4 font-medium">Statut</th>
              <th className="py-2.5 px-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleTransferts.map((t) => (
              <tr key={t.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                <td className="py-2.5 px-4 font-mono text-xs font-semibold">{t.id}</td>
                <td className="py-2.5 px-4 font-mono text-xs">{formatDateFr(t.date)}</td>
                <td className="py-2.5 px-4">
                  <div className="font-medium">
                    {getEspaceName(t.sourceGuichetId)} → {getEspaceName(t.destinationGuichetId)}
                  </div>
                  <div className="text-xs text-zinc-500">{t.motif}</div>
                </td>
                <td className="py-2.5 px-4 font-medium">{getProduitName(t.produitId)}</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">{t.quantiteEnvoyee}</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">{t.quantiteRecue ?? '—'}</td>
                <td className="py-2.5 px-4">
                  <StatusText
                    label={t.statut === 'recu' ? 'Reçu' : 'En transit'}
                    tone={t.statut === 'recu' ? 'green' : 'amber'}
                  />
                </td>
                <td className="py-2.5 px-4 text-right">
                  {isGuichet && t.destinationGuichetId === guichetId && t.statut === 'en_transit' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setRecQty(t.quantiteEnvoyee);
                        setRecModal(t);
                      }}
                      className={btnPrimary}
                    >
                      Réceptionner
                    </button>
                  ) : (
                    <span className="text-xs text-zinc-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(recModal)} onClose={() => setRecModal(null)} title={`Réception transfert ${recModal?.id ?? ''}`} maxWidth="max-w-md">
        {recModal && (
          <div className="space-y-4">
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {getProduitName(recModal.produitId)} en provenance de {getEspaceName(recModal.sourceGuichetId)}. Envoyée :{' '}
              <strong>{recModal.quantiteEnvoyee}</strong>.
            </p>
            <div>
              <label className={labelCls}>Quantité effectivement reçue</label>
              <input
                type="number"
                min={0}
                max={recModal.quantiteEnvoyee}
                value={recQty}
                onChange={(e) => setRecQty(Math.max(0, Number(e.target.value)))}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRecModal(null)} className={btnSecondary}>
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmTransfertReception(recModal.id, recQty);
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
    </div>
  );
}
