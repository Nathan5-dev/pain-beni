import React, { useState } from 'react';
import { Plus, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  computeLivreCaisseSolde,
  computeLivreCaisseWithBalances,
  formatDateFr,
  formatMoney,
} from '../../utils/rules';
import {
  btnPrimary,
  btnSecondary,
  DisclosurePanel,
  inputCls,
  labelCls,
  PageHeader,
  StatCard,
  StatusText,
} from '../ui/Primitives';

const CATEGORIES_ENTREE = [
  'Versement recette guichet',
  'Apport propriétaire',
  "Remboursement d'avance",
  'Encaissement créance client',
  'Autre recette exceptionnelle',
];

const CATEGORIES_SORTIE = [
  'Achat matières premières',
  'Transport et livraison',
  'Électricité et eau',
  'Salaires et main-d’œuvre',
  'Réparation machines / équipements',
  'Frais administratifs',
  'Autre dépense autorisée',
];

export function P8CaissePage() {
  const { db, currentUser, createBonCaisse } = useApp();
  const isMagasin = currentUser?.role === 'magasinier';
  const isManager = currentUser?.role === 'gestionnaire_principal';

  const [bonOpen, setBonOpen] = useState(false);
  const [bonType, setBonType] = useState<'entree' | 'sortie'>('entree');
  const [categorie, setCategorie] = useState(CATEGORIES_ENTREE[0]);
  const [libelle, setLibelle] = useState('');
  const [tiers, setTiers] = useState('');
  const [montant, setMontant] = useState(10000);
  const [mode, setMode] = useState('Espèces');

  const [viewFilter, setViewFilter] = useState<'tous' | 'entree' | 'sortie'>('tous');

  const ledgerRows = computeLivreCaisseWithBalances(db.livreCaisse);
  const soldeActuel = computeLivreCaisseSolde(db.livreCaisse);
  const totalEntrees = db.livreCaisse.filter((e) => e.sens === 'entree').reduce((s, e) => s + e.montant, 0);
  const totalSorties = db.livreCaisse.filter((e) => e.sens === 'sortie').reduce((s, e) => s + e.montant, 0);

  const handleCreateBon = (e: React.FormEvent) => {
    e.preventDefault();
    if (montant <= 0 || !libelle.trim()) return;
    createBonCaisse({
      date: '2026-12-22',
      type: bonType,
      categorie,
      libelle: libelle.trim(),
      beneficiaireOuSource: tiers.trim() || '—',
      montant,
      mode,
    });
    setBonOpen(false);
    setLibelle('');
    setTiers('');
    setMontant(10000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bons de caisse et livre de caisse"
        description={
          isMagasin
            ? 'Règle provisoire : en tant que caissier provisoire, vous saisissez manuellement les bons d’entrée et de sortie. Le livre de caisse complet et son solde sont réservés au gestionnaire principal.'
            : 'Vue complète inspirée de Sage : consultez l’ensemble des mouvements de caisse (ventes comptant, règlements clients, bons manuels) et le solde chronologique.'
        }
        actions={
          isMagasin && (
            <button type="button" onClick={() => setBonOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>Nouveau bon de caisse</span>
            </button>
          )
        }
      />

      {/* Manager-only balance KPIs and full Ledger */}
      {isManager ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <StatCard label="Total entrées (livre de caisse)" value={formatMoney(totalEntrees)} tone="green" />
            <StatCard label="Total sorties (livre de caisse)" value={formatMoney(totalSorties)} tone="red" />
            <StatCard label="Solde de caisse actuel" value={formatMoney(soldeActuel)} meta="Calcul chronologique temps réel" tone={soldeActuel >= 0 ? 'neutral' : 'red'} />
          </div>

          <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E4E0] dark:border-[#262B33] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold">Livre de caisse complet</h2>
                <p className="text-xs text-zinc-500">Alimenté automatiquement par les ventes encaissées, règlements de créances et bons saisis.</p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg">
                {(['tous', 'entree', 'sortie'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setViewFilter(f)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                      viewFilter === f ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {f === 'tous' ? 'Tous' : f === 'entree' ? 'Entrées' : 'Sorties'}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#E4E4E0] dark:border-[#262B33] bg-[#FAFAF8] dark:bg-[#13161B]">
                    <th className="py-2.5 px-4 font-medium">Date</th>
                    <th className="py-2.5 px-4 font-medium">Réf.</th>
                    <th className="py-2.5 px-4 font-medium">Libellé</th>
                    <th className="py-2.5 px-4 font-medium">Origine</th>
                    <th className="py-2.5 px-4 font-medium text-right">Débit (Entrée)</th>
                    <th className="py-2.5 px-4 font-medium text-right">Crédit (Sortie)</th>
                    <th className="py-2.5 px-4 font-medium text-right">Solde progressif</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerRows
                    .filter((row) => (viewFilter === 'tous' ? true : row.sens === viewFilter))
                    .map((row) => (
                      <tr key={row.id} className="border-b border-[#F2F2EE] dark:border-[#20252E] last:border-b-0">
                        <td className="py-2.5 px-4 font-mono text-xs">{formatDateFr(row.date)}</td>
                        <td className="py-2.5 px-4 font-mono text-xs font-semibold">{row.reference}</td>
                        <td className="py-2.5 px-4 font-medium">{row.libelle}</td>
                        <td className="py-2.5 px-4 text-xs text-zinc-500">
                          {row.origine === 'vente_comptant'
                            ? 'Vente comptant'
                            : row.origine === 'reglement_credit'
                              ? 'Règlement crédit'
                              : row.origine === 'bon_entree'
                                ? "Bon d'entrée"
                                : row.origine === 'bon_sortie'
                                  ? 'Bon de sortie'
                                  : 'Report initial'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {row.sens === 'entree' ? formatMoney(row.montant) : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700 dark:text-red-400">
                          {row.sens === 'sortie' ? formatMoney(row.montant) : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">
                          {formatMoney(row.soldeApres)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5 flex items-start gap-3">
          <Lock className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
          <div className="text-sm text-zinc-600 dark:text-zinc-400">
            <strong className="text-zinc-900 dark:text-zinc-100">Accès restreint au livre de caisse :</strong> conformément à la règle provisoire, seul le gestionnaire principal consulte le livre de caisse complet et le solde global. Vous pouvez uniquement saisir et consulter vos bons d’entrée et de sortie ci-dessous.
          </div>
        </div>
      )}

      {/* Magasinier manual voucher form */}
      {isMagasin && (
        <DisclosurePanel
          title="Saisir un bon d'entrée ou de sortie de caisse"
          subtitle="Le bon est immédiatement enregistré et alimente le livre de caisse du gestionnaire principal"
          open={bonOpen}
          onToggle={() => setBonOpen((o) => !o)}
        >
          <form onSubmit={handleCreateBon} className="space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Type de bon</label>
                <select
                  value={bonType}
                  onChange={(e) => {
                    const t = e.target.value as 'entree' | 'sortie';
                    setBonType(t);
                    setCategorie(t === 'entree' ? CATEGORIES_ENTREE[0] : CATEGORIES_SORTIE[0]);
                  }}
                  className={inputCls}
                >
                  <option value="entree">Bon d’entrée de caisse</option>
                  <option value="sortie">Bon de sortie de caisse</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Catégorie</label>
                <select value={categorie} onChange={(e) => setCategorie(e.target.value)} className={inputCls}>
                  {(bonType === 'entree' ? CATEGORIES_ENTREE : CATEGORIES_SORTIE).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Montant (FC)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={montant}
                  onChange={(e) => setMontant(Math.max(0, Number(e.target.value)))}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={labelCls}>Libellé / Motif</label>
                <input
                  type="text"
                  required
                  value={libelle}
                  onChange={(e) => setLibelle(e.target.value)}
                  placeholder="Décrivez l'objet de ce bon de caisse..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{bonType === 'entree' ? 'Source / Remettant' : 'Bénéficiaire'}</label>
                <input
                  type="text"
                  value={tiers}
                  onChange={(e) => setTiers(e.target.value)}
                  placeholder="Nom de la personne ou fournisseur"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Mode de paiement</label>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className={`${inputCls} sm:w-56`}>
                <option>Espèces</option>
                <option>Mobile Money</option>
                <option>Chèque</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBonOpen(false)} className={btnSecondary}>
                Annuler
              </button>
              <button type="submit" className={btnPrimary}>
                Enregistrer le bon
              </button>
            </div>
          </form>
        </DisclosurePanel>
      )}

      {/* Vouchers table */}
      <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-[#E4E4E0] dark:border-[#262B33]">
          <h2 className="text-sm font-bold">Bons d’entrée et de sortie saisis ({db.bonsCaisse.length})</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFEB] dark:border-[#232832]">
              <th className="py-2.5 px-4 font-medium">N° Bon</th>
              <th className="py-2.5 px-4 font-medium">Date</th>
              <th className="py-2.5 px-4 font-medium">Type</th>
              <th className="py-2.5 px-4 font-medium">Catégorie &amp; libellé</th>
              <th className="py-2.5 px-4 font-medium">Tiers</th>
              <th className="py-2.5 px-4 font-medium text-right">Montant</th>
            </tr>
          </thead>
          <tbody>
            {db.bonsCaisse.map((b) => (
              <tr key={b.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                <td className="py-2.5 px-4 font-mono text-xs font-semibold">{b.numero}</td>
                <td className="py-2.5 px-4 font-mono text-xs">{formatDateFr(b.date)}</td>
                <td className="py-2.5 px-4">
                  <StatusText
                    label={b.type === 'entree' ? 'Entrée' : 'Sortie'}
                    tone={b.type === 'entree' ? 'green' : 'red'}
                  />
                </td>
                <td className="py-2.5 px-4">
                  <div className="font-medium">{b.libelle}</div>
                  <div className="text-xs text-zinc-500">{b.categorie} · Saisi par {b.saisiPar}</div>
                </td>
                <td className="py-2.5 px-4 text-xs text-zinc-600 dark:text-zinc-400">{b.beneficiaireOuSource}</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                  {formatMoney(b.montant)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
