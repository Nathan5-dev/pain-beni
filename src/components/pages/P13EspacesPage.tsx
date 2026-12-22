import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Espace } from '../../types/painbeni';
import { canCreateEspace, formatDateFr, MAX_FOURS, MAX_GUICHETS, MAX_MAGASINS } from '../../utils/rules';
import { btnPrimary, btnSecondary, DisclosurePanel, inputCls, labelCls, PageHeader, StatCard, StatusText } from '../ui/Primitives';

export function P13EspacesPage() {
  const { db, createEspace } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [type, setType] = useState<Espace['type']>('guichet');
  const [nom, setNom] = useState('');
  const [adresse, setAdresse] = useState('');
  const [error, setError] = useState<string | null>(null);

  const countGuichets = db.espaces.filter((e) => e.type === 'guichet').length;
  const countMagasins = db.espaces.filter((e) => e.type === 'magasin').length;
  const countFours = db.espaces.filter((e) => e.type === 'four').length;

  const canAddGuichet = canCreateEspace(db.espaces, 'guichet').allowed;
  const canAddMagasin = canCreateEspace(db.espaces, 'magasin').allowed;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = createEspace({ type, nom, adresse });
    if (!res.ok) {
      setError(res.error ?? 'Impossible de créer cet espace.');
    } else {
      setNom('');
      setAdresse('');
      setFormOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestion des espaces"
        description="Créez de nouveaux guichets (maximum 10) et espaces Magasin (maximum 2). L’espace Four est unique et disponible dès la mise en service."
        actions={
          <button
            type="button"
            disabled={!canAddGuichet && !canAddMagasin}
            onClick={() => setFormOpen(true)}
            className={btnPrimary}
          >
            <Plus className="w-4 h-4" />
            <span>Créer un espace</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="Guichets configurés" value={`${countGuichets} / ${MAX_GUICHETS}`} meta="4 préconfigurés au démarrage" tone={countGuichets >= MAX_GUICHETS ? 'amber' : 'neutral'} />
        <StatCard label="Espaces Magasin" value={`${countMagasins} / ${MAX_MAGASINS}`} meta="1 préconfiguré au démarrage" tone={countMagasins >= MAX_MAGASINS ? 'amber' : 'neutral'} />
        <StatCard label="Espace Four (unique)" value={`${countFours} / ${MAX_FOURS}`} meta="Création d'un second Four interdite" tone="green" />
      </div>

      <DisclosurePanel
        title="Ajouter un guichet ou un espace Magasin"
        subtitle="Le stock de ce nouvel espace sera automatiquement initialisé à 0"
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
              <label className={labelCls}>Type d’espace</label>
              <select value={type} onChange={(e) => setType(e.target.value as Espace['type'])} className={inputCls}>
                <option value="guichet" disabled={!canAddGuichet}>
                  Guichet ({countGuichets}/{MAX_GUICHETS})
                </option>
                <option value="magasin" disabled={!canAddMagasin}>
                  Magasin ({countMagasins}/{MAX_MAGASINS})
                </option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Nom de l’espace</label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder={type === 'guichet' ? 'Ex. Guichet Aéroport' : 'Ex. Magasin Annexe Nord'}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Adresse / Localisation</label>
              <input
                type="text"
                value={adresse}
                onChange={(e) => setAdresse(e.target.value)}
                placeholder="Quartier, avenue..."
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className={btnSecondary}>
              Annuler
            </button>
            <button type="submit" className={btnPrimary}>
              Créer l’espace
            </button>
          </div>
        </form>
      </DisclosurePanel>

      <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFEB] dark:border-[#232832]">
              <th className="py-2.5 px-4 font-medium">Code</th>
              <th className="py-2.5 px-4 font-medium">Nom</th>
              <th className="py-2.5 px-4 font-medium">Type</th>
              <th className="py-2.5 px-4 font-medium">Adresse</th>
              <th className="py-2.5 px-4 font-medium">Création</th>
              <th className="py-2.5 px-4 font-medium">Statut</th>
            </tr>
          </thead>
          <tbody>
            {db.espaces.map((e) => (
              <tr key={e.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                <td className="py-2.5 px-4 font-mono text-xs font-semibold">{e.code}</td>
                <td className="py-2.5 px-4 font-semibold">{e.nom}</td>
                <td className="py-2.5 px-4 capitalize text-xs">{e.type}</td>
                <td className="py-2.5 px-4 text-xs text-zinc-600 dark:text-zinc-400">{e.adresse}</td>
                <td className="py-2.5 px-4 font-mono text-xs">{formatDateFr(e.dateCreation)}</td>
                <td className="py-2.5 px-4">
                  <StatusText label={e.actif ? 'Actif' : 'Inactif'} tone={e.actif ? 'green' : 'neutral'} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
