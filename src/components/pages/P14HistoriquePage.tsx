import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { formatDateTimeFr } from '../../utils/rules';
import { EmptyState, PageHeader } from '../ui/Primitives';

export function P14HistoriquePage() {
  const { db, currentUser, getEspaceName, currentEspaceHistoryKey } = useApp();
  const isManager = currentUser?.role === 'gestionnaire_principal';
  const [selectedSpace, setSelectedSpace] = useState<string>(isManager ? 'DIRECTION' : currentEspaceHistoryKey());

  const spaceKey = isManager ? selectedSpace : currentEspaceHistoryKey();
  const entries = db.historique.filter((h) => h.espaceId === spaceKey);

  const spaceOptions = [
    { id: 'DIRECTION', label: 'Mon espace (Direction)' },
    ...db.espaces.map((e) => ({ id: e.id, label: e.nom })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Historique"
        description={
          isManager
            ? 'Consultez votre propre historique ou ouvrez séparément l’historique de chaque guichet, du Four et de chaque Magasin, sans jamais les mélanger.'
            : `Journal complet des opérations de votre espace (${getEspaceName(spaceKey)}), y compris les demandes annulées.`
        }
      />

      {isManager && (
        <div className="flex flex-wrap gap-1.5 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg w-fit">
          {spaceOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedSpace(opt.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                selectedSpace === opt.id
                  ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {entries.length === 0 ? (
        <EmptyState
          title="Aucune opération enregistrée"
          description={`L'historique de ${getEspaceName(spaceKey)} ne contient encore aucune entrée.`}
        />
      ) : (
        <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
          <div className="px-5 py-3 border-b border-[#E4E4E0] dark:border-[#262B33] text-xs font-semibold text-zinc-500">
            Historique isolé : <strong className="text-zinc-900 dark:text-zinc-100">{getEspaceName(spaceKey)}</strong> · {entries.length} événement(s)
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFEB] dark:border-[#232832]">
                <th className="py-2.5 px-4 font-medium">Date &amp; heure</th>
                <th className="py-2.5 px-4 font-medium">Module</th>
                <th className="py-2.5 px-4 font-medium">Action</th>
                <th className="py-2.5 px-4 font-medium">Détails</th>
                <th className="py-2.5 px-4 font-medium">Auteur</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((h) => (
                <tr key={h.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                  <td className="py-2.5 px-4 font-mono text-xs whitespace-nowrap">{formatDateTimeFr(h.date)}</td>
                  <td className="py-2.5 px-4 text-xs font-medium text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{h.module}</td>
                  <td className="py-2.5 px-4 font-semibold">{h.action}</td>
                  <td className="py-2.5 px-4 text-xs text-zinc-600 dark:text-zinc-400">{h.details}</td>
                  <td className="py-2.5 px-4 text-xs whitespace-nowrap">{h.auteur}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
