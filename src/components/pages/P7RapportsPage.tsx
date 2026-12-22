import React, { useState } from 'react';
import { Plus, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { RapportJournalier } from '../../types/painbeni';
import { computeReportFinalStock, formatDateFr, formatDateTimeFr, formatMoney } from '../../utils/rules';
import {
  btnPrimary,
  btnSecondary,
  DisclosurePanel,
  inputCls,
  labelCls,
  PageHeader,
  StatusText,
} from '../ui/Primitives';

export function P7RapportsPage() {
  const { db, currentUser, getEspaceName, getProduitName, createRapportJournalier, signRapport } = useApp();
  const role = currentUser?.role;
  const isGuichet = role === 'guichetier';
  const isMagasin = role === 'magasinier';
  const isManager = role === 'gestionnaire_principal';
  const guichetId = currentUser?.espaceId ?? '';

  const [formOpen, setFormOpen] = useState(false);
  const [fondsInit, setFondsInit] = useState(20000);
  const [encComp, setEncComp] = useState(0);
  const [depenses, setDepenses] = useState(0);
  const [remboursements, setRemboursements] = useState(0);
  const [remisCaisse, setRemisCaisse] = useState(0);
  const [manquants, setManquants] = useState('Aucun');
  const [excedents, setExcedents] = useState('Aucun');
  const [pertesTxt, setPertesTxt] = useState('0 FC');
  const [ecartEnc, setEcartEnc] = useState(0);
  const [observations, setObservations] = useState('');

  const visibleReports = db.rapportsJournaliers.filter((r) =>
    isGuichet ? r.guichetId === guichetId : true
  );

  // Auto-calculate today's cash sales for the guichet
  const todayVentes = db.ventes.filter((v) => v.guichetId === guichetId && v.date === '2026-12-22');
  const autoVentesComptant = todayVentes
    .filter((v) => v.typePaiement === 'comptant')
    .reduce((s, v) => s + v.montantTotal, 0);

  const montantDispo = fondsInit + autoVentesComptant + encComp - depenses - remboursements;
  const soldeRestant = Math.max(0, montantDispo - remisCaisse);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const stockLines = db.produits.slice(0, 4).map((p) => {
      const current = db.stocks.produitsFinis[guichetId]?.[p.id] ?? 0;
      const vendues = todayVentes
        .flatMap((v) => v.lignes)
        .filter((l) => l.produitId === p.id)
        .reduce((s, l) => s + l.quantite, 0);
      const abimes = db.pertes
        .filter((pr) => pr.espaceId === guichetId && pr.produitId === p.id && pr.date === '2026-12-22')
        .reduce((s, pr) => s + pr.quantite, 0);
      const initial = current + vendues + abimes;
      return {
        produitId: p.id,
        stockInitial: initial,
        recues: 0,
        transfertsRecus: 0,
        transfertsEffectues: 0,
        vendues,
        abimes,
        stockFinal: computeReportFinalStock({
          stockInitial: initial,
          recues: 0,
          transfertsRecus: 0,
          transfertsEffectues: 0,
          vendues,
          abimes,
        }),
      };
    });

    const ventesLines = db.produits
      .map((p) => {
        const qty = todayVentes
          .flatMap((v) => v.lignes)
          .filter((l) => l.produitId === p.id)
          .reduce((s, l) => s + l.quantite, 0);
        return { produitId: p.id, quantiteVendue: qty, prixUnitaire: p.prixVente, montant: qty * p.prixVente };
      })
      .filter((x) => x.quantiteVendue > 0);

    createRapportJournalier({
      date: '2026-12-22',
      guichetId,
      guichetierNom: currentUser?.nom ?? '',
      controleurNom: 'En attente de contrôle',
      stocks: stockLines,
      ventes: ventesLines,
      finance: {
        fondsCaisseInitial: fondsInit,
        ventesComptant: autoVentesComptant,
        encaissementsComplementaires: encComp,
        depensesAutorisees: depenses,
        remboursements,
        montantReelDisponible: montantDispo,
        montantRemisCaisseCentrale: remisCaisse,
        soldeRestant,
      },
      ecarts: {
        produitsManquants: manquants,
        excedents,
        pertes: pertesTxt,
        ecartTheoriqueEncaisse: ecartEnc,
        observations,
      },
    });
    setFormOpen(false);
  };

  const statutMeta = (st: RapportJournalier['statut']) =>
    st === 'valide'
      ? { label: 'Validé (3 signatures)', tone: 'green' as const }
      : st === 'controle_magasinier'
        ? { label: 'Contrôlé par caissier', tone: 'blue' as const }
        : { label: 'Soumis — en attente contrôle', tone: 'amber' as const };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rapports journaliers"
        description={
          isGuichet
            ? 'Établissez et signez le rapport quotidien de votre guichet (rubriques A à F : identification, stocks, ventes, finances, écarts et validation).'
            : isMagasin
              ? 'Contrôlez et signez les rapports journaliers des guichets en qualité de caissier provisoire.'
              : 'Consultez et apposez la signature finale du gestionnaire principal sur chaque rapport journalier.'
        }
        actions={
          isGuichet && (
            <button type="button" onClick={() => setFormOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>Établir le rapport du jour</span>
            </button>
          )
        }
      />

      {isGuichet && (
        <DisclosurePanel
          title="Nouveau rapport journalier — Rubriques A à F"
          subtitle={`Ventes comptant du jour détectées automatiquement : ${formatMoney(autoVentesComptant)}`}
          open={formOpen}
          onToggle={() => setFormOpen((o) => !o)}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Fonds de caisse initial (FC)</label>
                <input type="number" min={0} value={fondsInit} onChange={(e) => setFondsInit(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <label className={labelCls}>Encaissements complémentaires (FC)</label>
                <input type="number" min={0} value={encComp} onChange={(e) => setEncComp(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <label className={labelCls}>Dépenses autorisées (FC)</label>
                <input type="number" min={0} value={depenses} onChange={(e) => setDepenses(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <label className={labelCls}>Remboursements éventuels (FC)</label>
                <input type="number" min={0} value={remboursements} onChange={(e) => setRemboursements(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <label className={labelCls}>Montant remis à la caisse centrale (FC)</label>
                <input type="number" min={0} value={remisCaisse} onChange={(e) => setRemisCaisse(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
              </div>
              <div>
                <label className={labelCls}>Disponible / Solde restant</label>
                <div className="px-3 py-2 text-sm font-mono tabular-nums bg-zinc-100 dark:bg-[#1C2028] rounded-md">
                  {formatMoney(montantDispo)} / {formatMoney(soldeRestant)}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className={labelCls}>Produits manquants</label>
                <input type="text" value={manquants} onChange={(e) => setManquants(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Excédents constatés</label>
                <input type="text" value={excedents} onChange={(e) => setExcedents(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Pertes enregistrées</label>
                <input type="text" value={pertesTxt} onChange={(e) => setPertesTxt(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Écart théorique / encaissé (FC)</label>
                <input type="number" value={ecartEnc} onChange={(e) => setEcartEnc(Number(e.target.value))} className={`${inputCls} tabular-nums`} />
              </div>
            </div>

            <div>
              <label className={labelCls}>E. Explications et observations</label>
              <textarea rows={2} value={observations} onChange={(e) => setObservations(e.target.value)} placeholder="Justifiez tout écart de stock ou de caisse..." className={inputCls} />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setFormOpen(false)} className={btnSecondary}>
                Annuler
              </button>
              <button type="submit" className={btnPrimary}>
                Signer et soumettre le rapport
              </button>
            </div>
          </form>
        </DisclosurePanel>
      )}

      <div className="space-y-4">
        {visibleReports.map((r) => {
          const st = statutMeta(r.statut);
          const totalVentes = r.ventes.reduce((s, v) => s + v.montant, 0);
          return (
            <div key={r.id} className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5 space-y-5">
              {/* A. Identification */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[#EFEFEB] dark:border-[#232832]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold">{r.id}</span>
                    <span className="text-zinc-400">·</span>
                    <span className="text-base font-bold">{getEspaceName(r.guichetId)}</span>
                    <span className="text-zinc-400">·</span>
                    <StatusText label={st.label} tone={st.tone} />
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    <strong>A. Identification :</strong> Date {formatDateFr(r.date)} · Guichetier : {r.guichetierNom} · Contrôleur : {r.controleurNom}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isMagasin && !r.signatures.magasinier.signe && (
                    <button type="button" onClick={() => signRapport(r.id, 'magasinier')} className={btnPrimary}>
                      <Check className="w-4 h-4" />
                      <span>Contrôler et signer</span>
                    </button>
                  )}
                  {isManager && !r.signatures.gestionnaire.signe && (
                    <button type="button" onClick={() => signRapport(r.id, 'gestionnaire')} className={btnPrimary}>
                      <Check className="w-4 h-4" />
                      <span>Signature finale</span>
                    </button>
                  )}
                </div>
              </div>

              {/* B. Stocks */}
              <div>
                <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">B. Situation des stocks</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500 border-b border-[#EFEFEB] dark:border-[#232832]">
                        <th className="py-1.5 pr-2 font-medium">Produit</th>
                        <th className="py-1.5 px-2 font-medium text-right">Initial</th>
                        <th className="py-1.5 px-2 font-medium text-right">Reçues</th>
                        <th className="py-1.5 px-2 font-medium text-right">Transf. +</th>
                        <th className="py-1.5 px-2 font-medium text-right">Transf. -</th>
                        <th className="py-1.5 px-2 font-medium text-right">Vendues</th>
                        <th className="py-1.5 px-2 font-medium text-right">Abîmés</th>
                        <th className="py-1.5 pl-2 font-medium text-right">Final</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.stocks.map((s) => (
                        <tr key={s.produitId} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                          <td className="py-1.5 pr-2 font-medium">{getProduitName(s.produitId)}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{s.stockInitial}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{s.recues}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{s.transfertsRecus}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{s.transfertsEffectues}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{s.vendues}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{s.abimes}</td>
                          <td className="py-1.5 pl-2 text-right font-mono tabular-nums font-bold">{s.stockFinal}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* C. Ventes & D. Finance side-by-side */}
              <div className="grid lg:grid-cols-2 gap-6 pt-3 border-t border-[#EFEFEB] dark:border-[#232832]">
                <div>
                  <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">C. Situation des ventes</h3>
                  <table className="w-full text-xs">
                    <tbody>
                      {r.ventes.map((v) => (
                        <tr key={v.produitId} className="border-b border-[#F4F4F0] dark:border-[#1E222A]">
                          <td className="py-1.5 font-medium">{getProduitName(v.produitId)}</td>
                          <td className="py-1.5 text-right font-mono tabular-nums">{v.quantiteVendue} × {formatMoney(v.prixUnitaire)}</td>
                          <td className="py-1.5 text-right font-mono tabular-nums font-semibold">{formatMoney(v.montant)}</td>
                        </tr>
                      ))}
                      <tr>
                        <td className="pt-2 font-bold" colSpan={2}>Total général des ventes</td>
                        <td className="pt-2 text-right font-mono tabular-nums font-bold">{formatMoney(totalVentes)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">D. Situation financière</h3>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-zinc-500">Fonds de caisse initial</span><span className="font-mono tabular-nums">{formatMoney(r.finance.fondsCaisseInitial)}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Ventes au comptant</span><span className="font-mono tabular-nums">{formatMoney(r.finance.ventesComptant)}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Encaissements complémentaires</span><span className="font-mono tabular-nums">{formatMoney(r.finance.encaissementsComplementaires)}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Dépenses autorisées</span><span className="font-mono tabular-nums">-{formatMoney(r.finance.depensesAutorisees)}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Remboursements</span><span className="font-mono tabular-nums">-{formatMoney(r.finance.remboursements)}</span></div>
                    <div className="flex justify-between pt-1.5 border-t border-[#EFEFEB] dark:border-[#232832] font-semibold"><span>Montant réellement disponible</span><span className="font-mono tabular-nums">{formatMoney(r.finance.montantReelDisponible)}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Remis à la caisse centrale</span><span className="font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">{formatMoney(r.finance.montantRemisCaisseCentrale)}</span></div>
                    <div className="flex justify-between"><span className="text-zinc-500">Solde restant en caisse</span><span className="font-mono tabular-nums">{formatMoney(r.finance.soldeRestant)}</span></div>
                  </div>
                </div>
              </div>

              {/* E. Ecarts & F. Validation */}
              <div className="pt-3 border-t border-[#EFEFEB] dark:border-[#232832] space-y-3">
                <div className="text-xs text-zinc-700 dark:text-zinc-300">
                  <strong>E. Justification des écarts :</strong> Manquants : {r.ecarts.produitsManquants} · Excédents : {r.ecarts.excedents} · Pertes : {r.ecarts.pertes} · Écart caisse : <span className="font-mono">{formatMoney(r.ecarts.ecartTheoriqueEncaisse)}</span>.{' '}
                  {r.ecarts.observations && <span className="italic text-zinc-500">« {r.ecarts.observations} »</span>}
                </div>

                <div>
                  <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">F. Validation (3 signatures)</div>
                  <div className="grid sm:grid-cols-3 gap-3 text-xs">
                    {(['guichetier', 'magasinier', 'gestionnaire'] as const).map((k) => {
                      const sig = r.signatures[k];
                      const lbl = k === 'guichetier' ? 'Guichetier' : k === 'magasinier' ? 'Magasinier / Caissier' : 'Gestionnaire principal';
                      return (
                        <div key={k} className="p-3 rounded-md border border-[#E4E4E0] dark:border-[#262B33] bg-[#FAFAF8] dark:bg-[#13161B]">
                          <div className="text-zinc-500">{lbl}</div>
                          {sig.signe ? (
                            <div className="mt-1">
                              <div className="font-semibold text-emerald-700 dark:text-emerald-400">Signé · {sig.nom}</div>
                              <div className="text-[11px] text-zinc-500">{sig.date ? formatDateTimeFr(sig.date) : ''}</div>
                            </div>
                          ) : (
                            <div className="mt-1 font-medium text-amber-700 dark:text-amber-400">En attente de signature</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
