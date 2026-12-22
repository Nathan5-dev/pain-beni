import React, { useState } from 'react';
import { Plus, Check, X, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Inventaire } from '../../types/painbeni';
import { formatDateFr } from '../../utils/rules';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  DisclosurePanel,
  inputCls,
  labelCls,
  PageHeader,
  StatusText,
} from '../ui/Primitives';

type Rubrique = 'A' | 'B' | 'C' | 'D';

const RUBRIQUE_LABELS: Record<Rubrique, string> = {
  A: 'A. Inventaire des matières premières',
  B: 'B. Inventaire des produits finis',
  C: 'C. Inventaire des emballages et consommables',
  D: 'D. Inventaire des équipements et matériels',
};

export function P9InventairesPage() {
  const { db, currentUser, createInventaire, decideInventaire } = useApp();
  const isMagasin = currentUser?.role === 'magasinier';
  const isManager = currentUser?.role === 'gestionnaire_principal';
  const magId = currentUser?.espaceId ?? 'MAG-1';

  const buildInitialA = () =>
    db.matieresPremieres.map((m) => {
      const rest = db.stocks.matieresPremieres[magId]?.[m.id] ?? 0;
      return {
        designation: m.nom,
        unite: m.unite,
        stockDepart: rest,
        entrees: 0,
        consommeesOuPerdues: 0,
        stockRestant: rest,
        quantiteACommander: rest <= m.seuilAlerte ? m.seuilAlerte * 2 : 0,
      };
    });

  const buildInitialB = () =>
    db.produits.map((p) => {
      const stockMag = db.stocks.produitsFinis[magId]?.[p.id] ?? 0;
      const enTransit = db.expeditions
        .filter((e) => e.statut === 'en_transit')
        .flatMap((e) => e.lignes)
        .filter((l) => l.produitId === p.id)
        .reduce((s, l) => s + l.quantiteExpediee, 0);
      const totalSites = Object.values(db.stocks.produitsFinis).reduce((s, site) => s + (site[p.id] ?? 0), 0);
      return {
        designation: p.nom,
        stockMagasin: stockMag,
        produites: 0,
        expediees: 0,
        enTransit,
        recues: 0,
        venduesOuPerdues: 0,
        stockRestantTotal: totalSites,
        quantiteAProduire: stockMag < 100 ? 150 : 0,
      };
    });

  const buildInitialC = () =>
    db.emballagesEquipements.emballages.map((e) => ({
      designation: e.designation,
      unite: e.unite,
      stockDepart: e.stockDepart,
      recues: e.recues,
      utiliseesOuPerdues: e.utiliseesOuPerdues,
      stockRestant: e.stockRestant,
      quantiteACommander: e.quantiteACommander,
    }));

  const buildInitialD = () =>
    db.emballagesEquipements.equipements.map((eq) => ({
      designation: eq.designation,
      emplacement: eq.emplacement,
      quantite: eq.quantite,
      etat: eq.etat,
      intervention: eq.intervention,
    }));

  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<Rubrique[]>(['A', 'B', 'C', 'D']);
  const [draftA, setDraftA] = useState<Inventaire['lignesA']>(buildInitialA);
  const [draftB, setDraftB] = useState<Inventaire['lignesB']>(buildInitialB);
  const [draftC, setDraftC] = useState<Inventaire['lignesC']>(buildInitialC);
  const [draftD, setDraftD] = useState<Inventaire['lignesD']>(buildInitialD);

  const [obsA, setObsA] = useState('');
  const [obsB, setObsB] = useState('');
  const [obsC, setObsC] = useState('');
  const [obsD, setObsD] = useState('');

  const openNewForm = () => {
    setDraftA(buildInitialA());
    setDraftB(buildInitialB());
    setDraftC(buildInitialC());
    setDraftD(buildInitialD());
    setFormOpen(true);
  };

  const toggleRubrique = (r: Rubrique) => {
    setSelected((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) return;

    createInventaire({
      date: '2026-12-22',
      magasinId: magId,
      rubriquesSelectionnees: selected,
      lignesA: selected.includes('A') ? draftA.filter((l) => l.designation.trim()) : [],
      observationA: obsA,
      lignesB: selected.includes('B') ? draftB.filter((l) => l.designation.trim()) : [],
      observationB: obsB,
      lignesC: selected.includes('C') ? draftC.filter((l) => l.designation.trim()) : [],
      observationC: obsC,
      lignesD: selected.includes('D') ? draftD.filter((l) => l.designation.trim()) : [],
      observationD: obsD,
    });

    setFormOpen(false);
    setObsA('');
    setObsB('');
    setObsC('');
    setObsD('');
  };

  const compactInput =
    'w-full px-2 py-1 text-xs rounded border border-[#D8D8D2] dark:border-[#2E3440] bg-white dark:bg-[#12151A] text-zinc-900 dark:text-zinc-100';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventaires des stocks"
        description={
          isMagasin
            ? 'Sélectionnez les rubriques concernées (A à D), complétez ou ajoutez des éléments dans chaque rubrique selon le contexte de la boulangerie à Bukavu, puis ajoutez vos observations.'
            : 'Consultez et approuvez les inventaires globaux établis par le magasinier. Seuls le magasinier et le gestionnaire principal y ont accès.'
        }
        actions={
          isMagasin && (
            <button type="button" onClick={openNewForm} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>Nouvel inventaire</span>
            </button>
          )
        }
      />

      {isMagasin && (
        <DisclosurePanel
          title="Établir un nouvel inventaire global (rubriques A à D)"
          subtitle="Tous les éléments actuels sont pré-remplis — vous pouvez modifier chaque ligne ou en ajouter de nouvelles"
          open={formOpen}
          onToggle={() => setFormOpen((o) => !o)}
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-2.5">
              {(['A', 'B', 'C', 'D'] as Rubrique[]).map((r) => (
                <label
                  key={r}
                  className={`flex items-center gap-2.5 p-3 rounded-md border cursor-pointer text-sm ${
                    selected.includes(r)
                      ? 'border-amber-600/70 bg-amber-50/60 dark:bg-amber-950/20'
                      : 'border-[#E4E4E0] dark:border-[#262B33] bg-white dark:bg-[#171A1F]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(r)}
                    onChange={() => toggleRubrique(r)}
                    className="accent-amber-700"
                  />
                  <span className="font-medium">{RUBRIQUE_LABELS[r]}</span>
                </label>
              ))}
            </div>

            {/* Rubrique A */}
            {selected.includes('A') && (
              <div className="space-y-2.5 pt-4 border-t border-[#E4E4E0] dark:border-[#262B33]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{RUBRIQUE_LABELS.A} ({draftA.length})</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftA((prev) => [
                        ...prev,
                        {
                          designation: '',
                          unite: 'kg',
                          stockDepart: 0,
                          entrees: 0,
                          consommeesOuPerdues: 0,
                          stockRestant: 0,
                          quantiteACommander: 0,
                        },
                      ])
                    }
                    className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    + Ajouter une matière première
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500">
                        <th className="py-1 pr-1.5 font-medium min-w-[160px]">Désignation</th>
                        <th className="py-1 px-1 font-medium w-20">Unité</th>
                        <th className="py-1 px-1 font-medium w-20">Départ</th>
                        <th className="py-1 px-1 font-medium w-20">Entrées</th>
                        <th className="py-1 px-1 font-medium w-24">Consomm./Perd.</th>
                        <th className="py-1 px-1 font-medium w-20">Restant</th>
                        <th className="py-1 px-1 font-medium w-24">À commander</th>
                        <th className="py-1 pl-1 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {draftA.map((row, idx) => (
                        <tr key={idx} className="border-t border-[#EFEFEB] dark:border-[#232832]">
                          <td className="py-1.5 pr-1.5">
                            <input
                              type="text"
                              value={row.designation}
                              onChange={(e) => setDraftA((p) => p.map((r, i) => (i === idx ? { ...r, designation: e.target.value } : r)))}
                              placeholder="Ex. Vanille liquide"
                              className={compactInput}
                            />
                          </td>
                          <td className="py-1.5 px-1">
                            <input
                              type="text"
                              value={row.unite}
                              onChange={(e) => setDraftA((p) => p.map((r, i) => (i === idx ? { ...r, unite: e.target.value } : r)))}
                              className={compactInput}
                            />
                          </td>
                          <td className="py-1.5 px-1">
                            <input
                              type="number"
                              value={row.stockDepart}
                              onChange={(e) => setDraftA((p) => p.map((r, i) => (i === idx ? { ...r, stockDepart: Number(e.target.value) } : r)))}
                              className={`${compactInput} tabular-nums text-right`}
                            />
                          </td>
                          <td className="py-1.5 px-1">
                            <input
                              type="number"
                              value={row.entrees}
                              onChange={(e) => setDraftA((p) => p.map((r, i) => (i === idx ? { ...r, entrees: Number(e.target.value) } : r)))}
                              className={`${compactInput} tabular-nums text-right`}
                            />
                          </td>
                          <td className="py-1.5 px-1">
                            <input
                              type="number"
                              value={row.consommeesOuPerdues}
                              onChange={(e) => setDraftA((p) => p.map((r, i) => (i === idx ? { ...r, consommeesOuPerdues: Number(e.target.value) } : r)))}
                              className={`${compactInput} tabular-nums text-right`}
                            />
                          </td>
                          <td className="py-1.5 px-1">
                            <input
                              type="number"
                              value={row.stockRestant}
                              onChange={(e) => setDraftA((p) => p.map((r, i) => (i === idx ? { ...r, stockRestant: Number(e.target.value) } : r)))}
                              className={`${compactInput} tabular-nums text-right font-semibold`}
                            />
                          </td>
                          <td className="py-1.5 px-1">
                            <input
                              type="number"
                              value={row.quantiteACommander}
                              onChange={(e) => setDraftA((p) => p.map((r, i) => (i === idx ? { ...r, quantiteACommander: Number(e.target.value) } : r)))}
                              className={`${compactInput} tabular-nums text-right`}
                            />
                          </td>
                          <td className="py-1.5 pl-1 text-right">
                            <button
                              type="button"
                              aria-label="Retirer la ligne matière première"
                              onClick={() => setDraftA((p) => p.filter((_, i) => i !== idx))}
                              className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <label className={labelCls}>Observation — Rubrique A (Matières premières)</label>
                  <textarea rows={2} value={obsA} onChange={(e) => setObsA(e.target.value)} placeholder="Observation facultative..." className={inputCls} />
                </div>
              </div>
            )}

            {/* Rubrique B */}
            {selected.includes('B') && (
              <div className="space-y-2.5 pt-4 border-t border-[#E4E4E0] dark:border-[#262B33]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{RUBRIQUE_LABELS.B} ({draftB.length})</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftB((prev) => [
                        ...prev,
                        {
                          designation: '',
                          stockMagasin: 0,
                          produites: 0,
                          expediees: 0,
                          enTransit: 0,
                          recues: 0,
                          venduesOuPerdues: 0,
                          stockRestantTotal: 0,
                          quantiteAProduire: 0,
                        },
                      ])
                    }
                    className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    + Ajouter un produit fini
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500">
                        <th className="py-1 pr-1.5 font-medium min-w-[160px]">Désignation</th>
                        <th className="py-1 px-1 font-medium w-20">Magasin</th>
                        <th className="py-1 px-1 font-medium w-20">Produites</th>
                        <th className="py-1 px-1 font-medium w-20">Expédiées</th>
                        <th className="py-1 px-1 font-medium w-20">En transit</th>
                        <th className="py-1 px-1 font-medium w-20">Reçues</th>
                        <th className="py-1 px-1 font-medium w-20">Rest. total</th>
                        <th className="py-1 px-1 font-medium w-20">À produire</th>
                        <th className="py-1 pl-1 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {draftB.map((row, idx) => (
                        <tr key={idx} className="border-t border-[#EFEFEB] dark:border-[#232832]">
                          <td className="py-1.5 pr-1.5">
                            <input
                              type="text"
                              value={row.designation}
                              onChange={(e) => setDraftB((p) => p.map((r, i) => (i === idx ? { ...r, designation: e.target.value } : r)))}
                              placeholder="Ex. Pain au sésame"
                              className={compactInput}
                            />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.stockMagasin} onChange={(e) => setDraftB((p) => p.map((r, i) => (i === idx ? { ...r, stockMagasin: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.produites} onChange={(e) => setDraftB((p) => p.map((r, i) => (i === idx ? { ...r, produites: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.expediees} onChange={(e) => setDraftB((p) => p.map((r, i) => (i === idx ? { ...r, expediees: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.enTransit} onChange={(e) => setDraftB((p) => p.map((r, i) => (i === idx ? { ...r, enTransit: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.recues} onChange={(e) => setDraftB((p) => p.map((r, i) => (i === idx ? { ...r, recues: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.stockRestantTotal} onChange={(e) => setDraftB((p) => p.map((r, i) => (i === idx ? { ...r, stockRestantTotal: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right font-semibold`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.quantiteAProduire} onChange={(e) => setDraftB((p) => p.map((r, i) => (i === idx ? { ...r, quantiteAProduire: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 pl-1 text-right">
                            <button type="button" aria-label="Retirer la ligne produit fini" onClick={() => setDraftB((p) => p.filter((_, i) => i !== idx))} className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <label className={labelCls}>Observation — Rubrique B (Produits finis)</label>
                  <textarea rows={2} value={obsB} onChange={(e) => setObsB(e.target.value)} placeholder="Observation facultative..." className={inputCls} />
                </div>
              </div>
            )}

            {/* Rubrique C */}
            {selected.includes('C') && (
              <div className="space-y-2.5 pt-4 border-t border-[#E4E4E0] dark:border-[#262B33]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{RUBRIQUE_LABELS.C} ({draftC.length})</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftC((prev) => [
                        ...prev,
                        {
                          designation: '',
                          unite: 'pièce',
                          stockDepart: 0,
                          recues: 0,
                          utiliseesOuPerdues: 0,
                          stockRestant: 0,
                          quantiteACommander: 0,
                        },
                      ])
                    }
                    className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    + Ajouter un emballage / consommable
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500">
                        <th className="py-1 pr-1.5 font-medium min-w-[180px]">Désignation</th>
                        <th className="py-1 px-1 font-medium w-28">Unité</th>
                        <th className="py-1 px-1 font-medium w-20">Départ</th>
                        <th className="py-1 px-1 font-medium w-20">Reçues</th>
                        <th className="py-1 px-1 font-medium w-24">Utilisées/Perd.</th>
                        <th className="py-1 px-1 font-medium w-20">Restant</th>
                        <th className="py-1 px-1 font-medium w-24">À commander</th>
                        <th className="py-1 pl-1 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {draftC.map((row, idx) => (
                        <tr key={idx} className="border-t border-[#EFEFEB] dark:border-[#232832]">
                          <td className="py-1.5 pr-1.5">
                            <input type="text" value={row.designation} onChange={(e) => setDraftC((p) => p.map((r, i) => (i === idx ? { ...r, designation: e.target.value } : r)))} placeholder="Ex. Film alimentaire" className={compactInput} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="text" value={row.unite} onChange={(e) => setDraftC((p) => p.map((r, i) => (i === idx ? { ...r, unite: e.target.value } : r)))} className={compactInput} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.stockDepart} onChange={(e) => setDraftC((p) => p.map((r, i) => (i === idx ? { ...r, stockDepart: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.recues} onChange={(e) => setDraftC((p) => p.map((r, i) => (i === idx ? { ...r, recues: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.utiliseesOuPerdues} onChange={(e) => setDraftC((p) => p.map((r, i) => (i === idx ? { ...r, utiliseesOuPerdues: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.stockRestant} onChange={(e) => setDraftC((p) => p.map((r, i) => (i === idx ? { ...r, stockRestant: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right font-semibold`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" value={row.quantiteACommander} onChange={(e) => setDraftC((p) => p.map((r, i) => (i === idx ? { ...r, quantiteACommander: Number(e.target.value) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 pl-1 text-right">
                            <button type="button" aria-label="Retirer la ligne emballage" onClick={() => setDraftC((p) => p.filter((_, i) => i !== idx))} className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <label className={labelCls}>Observation — Rubrique C (Emballages et consommables)</label>
                  <textarea rows={2} value={obsC} onChange={(e) => setObsC(e.target.value)} placeholder="Observation facultative..." className={inputCls} />
                </div>
              </div>
            )}

            {/* Rubrique D */}
            {selected.includes('D') && (
              <div className="space-y-2.5 pt-4 border-t border-[#E4E4E0] dark:border-[#262B33]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{RUBRIQUE_LABELS.D} ({draftD.length})</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftD((prev) => [
                        ...prev,
                        {
                          designation: '',
                          emplacement: 'Four Principal (Ibanda)',
                          quantite: 1,
                          etat: 'en_service',
                          intervention: '',
                        },
                      ])
                    }
                    className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    + Ajouter un équipement / matériel
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500">
                        <th className="py-1 pr-1.5 font-medium min-w-[180px]">Désignation</th>
                        <th className="py-1 px-1 font-medium min-w-[160px]">Emplacement</th>
                        <th className="py-1 px-1 font-medium w-16">Qté</th>
                        <th className="py-1 px-1 font-medium w-32">État</th>
                        <th className="py-1 px-1 font-medium min-w-[170px]">Intervention à prévoir</th>
                        <th className="py-1 pl-1 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {draftD.map((row, idx) => (
                        <tr key={idx} className="border-t border-[#EFEFEB] dark:border-[#232832]">
                          <td className="py-1.5 pr-1.5">
                            <input type="text" value={row.designation} onChange={(e) => setDraftD((p) => p.map((r, i) => (i === idx ? { ...r, designation: e.target.value } : r)))} placeholder="Ex. Chariot à plaques" className={compactInput} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="text" value={row.emplacement} onChange={(e) => setDraftD((p) => p.map((r, i) => (i === idx ? { ...r, emplacement: e.target.value } : r)))} className={compactInput} />
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="number" min={1} value={row.quantite} onChange={(e) => setDraftD((p) => p.map((r, i) => (i === idx ? { ...r, quantite: Math.max(0, Number(e.target.value)) } : r)))} className={`${compactInput} tabular-nums text-right`} />
                          </td>
                          <td className="py-1.5 px-1">
                            <select value={row.etat} onChange={(e) => setDraftD((p) => p.map((r, i) => (i === idx ? { ...r, etat: e.target.value as 'en_service' | 'a_reparer' | 'hors_service' } : r)))} className={compactInput}>
                              <option value="en_service">En service</option>
                              <option value="a_reparer">À réparer</option>
                              <option value="hors_service">Hors service</option>
                            </select>
                          </td>
                          <td className="py-1.5 px-1">
                            <input type="text" value={row.intervention} onChange={(e) => setDraftD((p) => p.map((r, i) => (i === idx ? { ...r, intervention: e.target.value } : r)))} placeholder="Ras / Entretien..." className={compactInput} />
                          </td>
                          <td className="py-1.5 pl-1 text-right">
                            <button type="button" aria-label="Retirer la ligne équipement" onClick={() => setDraftD((p) => p.filter((_, i) => i !== idx))} className="p-1 text-zinc-400 hover:text-red-600 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <label className={labelCls}>Observation — Rubrique D (Équipements et matériels)</label>
                  <textarea rows={2} value={obsD} onChange={(e) => setObsD(e.target.value)} placeholder="Observation facultative..." className={inputCls} />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E4E4E0] dark:border-[#262B33]">
              <button type="button" onClick={() => setFormOpen(false)} className={btnSecondary}>
                Annuler
              </button>
              <button type="submit" disabled={selected.length === 0} className={btnPrimary}>
                Soumettre l’inventaire
              </button>
            </div>
          </form>
        </DisclosurePanel>
      )}

      <div className="space-y-4">
        {db.inventaires.map((inv) => (
          <div key={inv.id} className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#EFEFEB] dark:border-[#232832]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold">{inv.id}</span>
                  <span className="text-zinc-400">·</span>
                  <span className="text-sm font-semibold">Inventaire du {formatDateFr(inv.date)}</span>
                  <span className="text-zinc-400">·</span>
                  <StatusText
                    label={inv.statut === 'approuve' ? 'Approuvé' : inv.statut === 'refuse' ? 'Refusé' : 'En attente d’approbation'}
                    tone={inv.statut === 'approuve' ? 'green' : inv.statut === 'refuse' ? 'red' : 'amber'}
                  />
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  Établi par {inv.etabliPar} · Rubriques : {inv.rubriquesSelectionnees.join(', ')}
                </div>
              </div>
              {isManager && inv.statut === 'en_attente' && (
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => decideInventaire(inv.id, 'refuse')} className={btnDanger}>
                    <X className="w-3.5 h-3.5" />
                    <span>Refuser</span>
                  </button>
                  <button type="button" onClick={() => decideInventaire(inv.id, 'approuve')} className={btnPrimary}>
                    <Check className="w-4 h-4" />
                    <span>Approuver</span>
                  </button>
                </div>
              )}
            </div>

            {inv.rubriquesSelectionnees.includes('A') && inv.lignesA.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">{RUBRIQUE_LABELS.A}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500 border-b border-[#EFEFEB] dark:border-[#232832]">
                        <th className="py-1.5 pr-2 font-medium">Matière</th>
                        <th className="py-1.5 px-2 font-medium text-right">Départ</th>
                        <th className="py-1.5 px-2 font-medium text-right">Entrées</th>
                        <th className="py-1.5 px-2 font-medium text-right">Consommées/Perdues</th>
                        <th className="py-1.5 px-2 font-medium text-right">Restant</th>
                        <th className="py-1.5 pl-2 font-medium text-right">À commander</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inv.lignesA.map((l, i) => (
                        <tr key={i} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                          <td className="py-1.5 pr-2 font-medium">{l.designation} ({l.unite})</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.stockDepart}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.entrees}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.consommeesOuPerdues}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums font-bold">{l.stockRestant}</td>
                          <td className="py-1.5 pl-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">{l.quantiteACommander}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {inv.observationA && <p className="mt-2 text-xs italic text-zinc-500">Observation : {inv.observationA}</p>}
              </div>
            )}

            {inv.rubriquesSelectionnees.includes('B') && inv.lignesB.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">{RUBRIQUE_LABELS.B}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500 border-b border-[#EFEFEB] dark:border-[#232832]">
                        <th className="py-1.5 pr-2 font-medium">Produit</th>
                        <th className="py-1.5 px-2 font-medium text-right">Stock magasin</th>
                        <th className="py-1.5 px-2 font-medium text-right">Produites</th>
                        <th className="py-1.5 px-2 font-medium text-right">Expédiées</th>
                        <th className="py-1.5 px-2 font-medium text-right">En transit</th>
                        <th className="py-1.5 px-2 font-medium text-right">Restant total</th>
                        <th className="py-1.5 pl-2 font-medium text-right">À produire</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inv.lignesB.map((l, i) => (
                        <tr key={i} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                          <td className="py-1.5 pr-2 font-medium">{l.designation}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.stockMagasin}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.produites}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.expediees}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.enTransit}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums font-bold">{l.stockRestantTotal}</td>
                          <td className="py-1.5 pl-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">{l.quantiteAProduire}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {inv.observationB && <p className="mt-2 text-xs italic text-zinc-500">Observation : {inv.observationB}</p>}
              </div>
            )}

            {inv.rubriquesSelectionnees.includes('C') && inv.lignesC.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">{RUBRIQUE_LABELS.C}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500 border-b border-[#EFEFEB] dark:border-[#232832]">
                        <th className="py-1.5 pr-2 font-medium">Article</th>
                        <th className="py-1.5 px-2 font-medium text-right">Départ</th>
                        <th className="py-1.5 px-2 font-medium text-right">Reçues</th>
                        <th className="py-1.5 px-2 font-medium text-right">Utilisées/Perdues</th>
                        <th className="py-1.5 px-2 font-medium text-right">Restant</th>
                        <th className="py-1.5 pl-2 font-medium text-right">À commander</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inv.lignesC.map((l, i) => (
                        <tr key={i} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                          <td className="py-1.5 pr-2 font-medium">{l.designation} ({l.unite})</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.stockDepart}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.recues}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.utiliseesOuPerdues}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums font-bold">{l.stockRestant}</td>
                          <td className="py-1.5 pl-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">{l.quantiteACommander}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {inv.observationC && <p className="mt-2 text-xs italic text-zinc-500">Observation : {inv.observationC}</p>}
              </div>
            )}

            {inv.rubriquesSelectionnees.includes('D') && inv.lignesD.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">{RUBRIQUE_LABELS.D}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500 border-b border-[#EFEFEB] dark:border-[#232832]">
                        <th className="py-1.5 pr-2 font-medium">Équipement</th>
                        <th className="py-1.5 px-2 font-medium">Emplacement</th>
                        <th className="py-1.5 px-2 font-medium text-right">Qté</th>
                        <th className="py-1.5 px-2 font-medium">État</th>
                        <th className="py-1.5 pl-2 font-medium">Intervention à prévoir</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inv.lignesD.map((l, i) => (
                        <tr key={i} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                          <td className="py-1.5 pr-2 font-medium">{l.designation}</td>
                          <td className="py-1.5 px-2 text-zinc-500">{l.emplacement}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums">{l.quantite}</td>
                          <td className="py-1.5 px-2">
                            <StatusText
                              label={l.etat === 'en_service' ? 'En service' : l.etat === 'a_reparer' ? 'À réparer' : 'Hors service'}
                              tone={l.etat === 'en_service' ? 'green' : l.etat === 'a_reparer' ? 'amber' : 'red'}
                            />
                          </td>
                          <td className="py-1.5 pl-2 text-zinc-600 dark:text-zinc-400">{l.intervention}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {inv.observationD && <p className="mt-2 text-xs italic text-zinc-500">Observation : {inv.observationD}</p>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
