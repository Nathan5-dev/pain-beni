import React, { useState } from 'react';
import { Plus, Printer, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Facture, Vente } from '../../types/painbeni';
import { formatDateFr, formatMoney } from '../../utils/rules';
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

export function P6VentesPage() {
  const { db, currentUser, getEspaceName, getProduitName, createVente, recordVentePaiement, createFacture } = useApp();
  const isGuichet = currentUser?.role === 'guichetier';
  const guichetId = currentUser?.espaceId ?? '';

  const [tab, setTab] = useState<'ventes' | 'credits' | 'factures'>(isGuichet ? 'ventes' : 'credits');
  const [formOpen, setFormOpen] = useState(false);

  // New sale form
  const [typePaiement, setTypePaiement] = useState<'comptant' | 'credit'>('comptant');
  const [clientNom, setClientNom] = useState('');
  const [acompte, setAcompte] = useState(0);
  const [saleLines, setSaleLines] = useState<Array<{ produitId: string; quantite: number }>>([
    { produitId: db.produits[0]?.id ?? '', quantite: 10 },
  ]);

  // Credit payment modal
  const [payModal, setPayModal] = useState<Vente | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMode, setPayMode] = useState('Espèces');
  const [payError, setPayError] = useState<string | null>(null);

  // Invoice preview modal
  const [invoiceModal, setInvoiceModal] = useState<Facture | null>(null);

  const visibleVentes = db.ventes.filter((v) => (isGuichet ? v.guichetId === guichetId : true));
  const creditVentes = visibleVentes.filter((v) => v.typePaiement === 'credit');
  const visibleFactures = db.factures.filter((f) => (isGuichet ? f.guichetId === guichetId : true));

  const computedTotal = saleLines.reduce((sum, l) => {
    const p = db.produits.find((x) => x.id === l.produitId);
    return sum + (p ? p.prixVente * l.quantite : 0);
  }, 0);

  const handleCreateSale = (e: React.FormEvent) => {
    e.preventDefault();
    const lignes = saleLines
      .filter((l) => l.quantite > 0)
      .map((l) => {
        const p = db.produits.find((x) => x.id === l.produitId);
        return { produitId: l.produitId, quantite: l.quantite, prixUnitaire: p?.prixVente ?? 0 };
      });
    const res = createVente({
      guichetId,
      typePaiement,
      clientNom,
      lignes,
      montantPayeInitial: typePaiement === 'comptant' ? computedTotal : acompte,
    });
    if (res.ok) {
      setFormOpen(false);
      setClientNom('');
      setAcompte(0);
    }
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal) return;
    setPayError(null);
    const res = recordVentePaiement(payModal.id, payAmount, payMode);
    if (!res.ok) {
      setPayError(res.error ?? 'Erreur');
    } else {
      setPayModal(null);
    }
  };

  const handleEmitInvoice = (v: Vente) => {
    const f = createFacture(v.id, '');
    if (f) setInvoiceModal(f);
  };

  const statusTone = (s: Vente['statut']) =>
    s === 'payee' ? { label: 'Payée', tone: 'green' as const } : s === 'partielle' ? { label: 'Paiement partiel', tone: 'amber' as const } : { label: 'Impayée', tone: 'red' as const };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ventes, crédits et factures"
        description={
          isGuichet
            ? 'Enregistrez les ventes au comptant et à crédit. Les ventes à crédit n’entrent dans le livre de caisse qu’au moment de leur règlement.'
            : 'Consultez l’ensemble des ventes à crédit enregistrées par les guichets et les factures émises.'
        }
        actions={
          isGuichet && (
            <button type="button" onClick={() => setFormOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>Enregistrer une vente</span>
            </button>
          )
        }
      />

      {isGuichet && (
        <DisclosurePanel
          title="Saisie d'une vente (comptant ou à crédit)"
          subtitle={`Total estimé : ${formatMoney(computedTotal)}`}
          open={formOpen}
          onToggle={() => setFormOpen((o) => !o)}
        >
          <form onSubmit={handleCreateSale} className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Mode de vente</label>
                <select
                  value={typePaiement}
                  onChange={(e) => setTypePaiement(e.target.value as 'comptant' | 'credit')}
                  className={inputCls}
                >
                  <option value="comptant">Vente au comptant</option>
                  <option value="credit">Vente à crédit</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>{typePaiement === 'credit' ? 'Nom du client (obligatoire)' : 'Libellé / Client'}</label>
                <input
                  type="text"
                  required={typePaiement === 'credit'}
                  value={clientNom}
                  onChange={(e) => setClientNom(e.target.value)}
                  placeholder={typePaiement === 'credit' ? 'Ex. Hôtel Grand Lac' : 'Ventes comptoir'}
                  className={inputCls}
                />
              </div>
              {typePaiement === 'credit' && (
                <div>
                  <label className={labelCls}>Acompte versé immédiatement (FC)</label>
                  <input
                    type="number"
                    min={0}
                    max={computedTotal}
                    value={acompte}
                    onChange={(e) => setAcompte(Math.max(0, Number(e.target.value)))}
                    className={`${inputCls} tabular-nums`}
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              {saleLines.map((l, idx) => {
                const prod = db.produits.find((x) => x.id === l.produitId);
                return (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-6">
                      <label className={labelCls}>Produit</label>
                      <select
                        value={l.produitId}
                        onChange={(e) =>
                          setSaleLines((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, produitId: e.target.value } : it))
                          )
                        }
                        className={inputCls}
                      >
                        {db.produits.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nom} — {formatMoney(p.prixVente)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-3">
                      <label className={labelCls}>Quantité</label>
                      <input
                        type="number"
                        min={1}
                        value={l.quantite}
                        onChange={(e) =>
                          setSaleLines((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, quantite: Math.max(1, Number(e.target.value)) } : it))
                          )
                        }
                        className={`${inputCls} tabular-nums`}
                      />
                    </div>
                    <div className="col-span-2 text-right pb-2 font-mono text-xs tabular-nums">
                      {formatMoney((prod?.prixVente ?? 0) * l.quantite)}
                    </div>
                    <div className="col-span-1 flex justify-end pb-1">
                      <button
                        type="button"
                        aria-label="Retirer la ligne"
                        disabled={saleLines.length === 1}
                        onClick={() => setSaleLines((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-zinc-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => setSaleLines((prev) => [...prev, { produitId: db.produits[0]?.id ?? '', quantite: 1 }])}
                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                + Ajouter un article
              </button>
            </div>

            <div className="pt-3 border-t border-[#E4E4E0] dark:border-[#262B33] flex items-center justify-between">
              <div className="text-sm font-bold tabular-nums">Total : {formatMoney(computedTotal)}</div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setFormOpen(false)} className={btnSecondary}>
                  Annuler
                </button>
                <button type="submit" className={btnPrimary}>
                  Valider la vente
                </button>
              </div>
            </div>
          </form>
        </DisclosurePanel>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('ventes')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
            tab === 'ventes' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Toutes les ventes ({visibleVentes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('credits')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
            tab === 'credits' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Ventes à crédit ({creditVentes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('factures')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
            tab === 'factures' ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Factures ({visibleFactures.length})
        </button>
      </div>

      {tab !== 'factures' ? (
        <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#E4E4E0] dark:border-[#262B33]">
                <th className="py-2.5 px-4 font-medium">Réf. / Date</th>
                <th className="py-2.5 px-4 font-medium">Guichet / Client</th>
                <th className="py-2.5 px-4 font-medium">Mode</th>
                <th className="py-2.5 px-4 font-medium text-right">Total</th>
                <th className="py-2.5 px-4 font-medium text-right">Encaissé</th>
                <th className="py-2.5 px-4 font-medium">Statut</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(tab === 'credits' ? creditVentes : visibleVentes).map((v) => {
                const st = statusTone(v.statut);
                const reste = v.montantTotal - v.montantPaye;
                return (
                  <tr key={v.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                    <td className="py-2.5 px-4">
                      <div className="font-mono text-xs font-semibold">{v.id}</div>
                      <div className="text-xs text-zinc-500">{formatDateFr(v.date)}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium">{v.clientNom}</div>
                      <div className="text-xs text-zinc-500">{getEspaceName(v.guichetId)}</div>
                    </td>
                    <td className="py-2.5 px-4 text-xs">{v.typePaiement === 'comptant' ? 'Comptant' : 'Crédit'}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatMoney(v.montantTotal)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                      {formatMoney(v.montantPaye)}
                      {reste > 0 && <div className="text-[11px] text-red-600 dark:text-red-400">Reste : {formatMoney(reste)}</div>}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusText label={st.label} tone={st.tone} />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {isGuichet && v.typePaiement === 'credit' && reste > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayAmount(reste);
                              setPayError(null);
                              setPayModal(v);
                            }}
                            className={btnPrimary}
                          >
                            Régler
                          </button>
                        )}
                        <button type="button" onClick={() => handleEmitInvoice(v)} className={btnSecondary}>
                          Facture
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#E4E4E0] dark:border-[#262B33]">
                <th className="py-2.5 px-4 font-medium">N° Facture</th>
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-4 font-medium">Client</th>
                <th className="py-2.5 px-4 font-medium">Guichet</th>
                <th className="py-2.5 px-4 font-medium text-right">Montant</th>
                <th className="py-2.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleFactures.map((f) => (
                <tr key={f.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                  <td className="py-2.5 px-4 font-mono text-xs font-semibold">{f.numero}</td>
                  <td className="py-2.5 px-4 font-mono text-xs">{formatDateFr(f.date)}</td>
                  <td className="py-2.5 px-4 font-medium">{f.clientNom}</td>
                  <td className="py-2.5 px-4 text-xs text-zinc-500">{getEspaceName(f.guichetId)}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                    {formatMoney(f.montantTotal)}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button type="button" onClick={() => setInvoiceModal(f)} className={btnSecondary}>
                      Consulter
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Payment Modal */}
      <Modal open={Boolean(payModal)} onClose={() => setPayModal(null)} title={`Règlement créance — ${payModal?.clientNom ?? ''}`} maxWidth="max-w-md">
        {payModal && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            {payError && (
              <div className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-md px-3 py-2">
                {payError}
              </div>
            )}
            <div className="text-xs text-zinc-600 dark:text-zinc-400">
              Total : {formatMoney(payModal.montantTotal)} · Déjà payé : {formatMoney(payModal.montantPaye)} · Reste :{' '}
              <strong className="text-zinc-900 dark:text-zinc-100">
                {formatMoney(payModal.montantTotal - payModal.montantPaye)}
              </strong>
            </div>
            <div>
              <label className={labelCls}>Montant réglé (FC)</label>
              <input
                type="number"
                min={1}
                max={payModal.montantTotal - payModal.montantPaye}
                value={payAmount}
                onChange={(e) => setPayAmount(Math.max(0, Number(e.target.value)))}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Mode de règlement</label>
              <select value={payMode} onChange={(e) => setPayMode(e.target.value)} className={inputCls}>
                <option>Espèces</option>
                <option>Mobile Money</option>
                <option>Virement bancaire</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(null)} className={btnSecondary}>
                Annuler
              </button>
              <button type="submit" className={btnPrimary}>
                Encaisser le règlement
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Invoice Modal */}
      <Modal open={Boolean(invoiceModal)} onClose={() => setInvoiceModal(null)} title={`Facture ${invoiceModal?.numero ?? ''}`}>
        {invoiceModal && (() => {
          const linkedVente = db.ventes.find((v) => v.id === invoiceModal.venteId);
          return (
            <div className="space-y-5">
              <div className="flex justify-between items-start pb-4 border-b border-[#E4E4E0] dark:border-[#262B33]">
                <div>
                  <div className="font-display text-xl font-bold">Pain Béni</div>
                  <div className="text-xs text-zinc-500">{getEspaceName(invoiceModal.guichetId)}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold">{invoiceModal.numero}</div>
                  <div className="text-xs text-zinc-500">Date : {formatDateFr(invoiceModal.date)}</div>
                </div>
              </div>
              <div className="text-sm">
                <div className="text-xs text-zinc-500">Client facturé</div>
                <div className="font-bold">{invoiceModal.clientNom}</div>
              </div>
              {linkedVente && (
                <table className="w-full text-sm border-t border-b border-[#E4E4E0] dark:border-[#262B33]">
                  <thead>
                    <tr className="text-left text-xs text-zinc-500">
                      <th className="py-2 font-medium">Désignation</th>
                      <th className="py-2 font-medium text-right">Qté</th>
                      <th className="py-2 font-medium text-right">Prix unitaire</th>
                      <th className="py-2 font-medium text-right">Montant</th>
                    </tr>
                  </thead>
                  <tbody>
                    {linkedVente.lignes.map((l) => (
                      <tr key={l.produitId} className="border-t border-[#F4F4F0] dark:border-[#20252E]">
                        <td className="py-2">{getProduitName(l.produitId)}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{l.quantite}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{formatMoney(l.prixUnitaire)}</td>
                        <td className="py-2 text-right font-mono tabular-nums font-semibold">
                          {formatMoney(l.quantite * l.prixUnitaire)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className="flex items-center justify-between pt-1">
                <div className="text-xs text-zinc-500">Émise par {invoiceModal.emisePar}</div>
                <div className="text-lg font-bold font-mono tabular-nums">
                  Total : {formatMoney(invoiceModal.montantTotal)}
                </div>
              </div>
              <div className="flex justify-end gap-2 no-print">
                <button type="button" onClick={() => window.print()} className={btnSecondary}>
                  <Printer className="w-4 h-4" />
                  <span>Imprimer</span>
                </button>
                <button type="button" onClick={() => setInvoiceModal(null)} className={btnPrimary}>
                  Fermer
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
