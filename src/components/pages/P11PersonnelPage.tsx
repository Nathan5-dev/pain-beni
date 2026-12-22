import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { RoleType, Utilisateur } from '../../types/painbeni';
import { formatDateFr, ROLE_LABELS } from '../../utils/rules';
import { btnDanger, btnPrimary, btnSecondary, inputCls, labelCls, Modal, PageHeader, StatusText } from '../ui/Primitives';

export function P11PersonnelPage() {
  const { db, currentUser, getEspaceName, updateUtilisateurAccess } = useApp();
  const [editUser, setEditUser] = useState<Utilisateur | null>(null);
  const [roleVal, setRoleVal] = useState<RoleType>('guichetier');
  const [espaceVal, setEspaceVal] = useState<string>('');

  const pending = db.utilisateurs.filter((u) => u.statut === 'en_attente');
  const others = db.utilisateurs.filter((u) => u.statut !== 'en_attente');

  const openAssign = (u: Utilisateur) => {
    const defaultRole: RoleType = u.role ?? 'guichetier';
    setRoleVal(defaultRole);
    if (defaultRole === 'guichetier') {
      setEspaceVal(u.espaceId ?? db.espaces.find((e) => e.type === 'guichet')?.id ?? '');
    } else if (defaultRole === 'magasinier') {
      setEspaceVal(u.espaceId ?? db.espaces.find((e) => e.type === 'magasin')?.id ?? '');
    } else if (defaultRole === 'responsable_production') {
      setEspaceVal('FOUR-1');
    } else {
      setEspaceVal('');
    }
    setEditUser(u);
  };

  const handleSaveAccess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    const assignedEspace =
      roleVal === 'gestionnaire_principal'
        ? null
        : roleVal === 'responsable_production'
          ? 'FOUR-1'
          : espaceVal;
    updateUtilisateurAccess(editUser.id, {
      statut: 'actif',
      role: roleVal,
      espaceId: assignedEspace,
    });
    setEditUser(null);
  };

  const availableSpacesForRole = (r: RoleType) => {
    if (r === 'guichetier') return db.espaces.filter((e) => e.type === 'guichet');
    if (r === 'magasinier') return db.espaces.filter((e) => e.type === 'magasin');
    if (r === 'responsable_production') return db.espaces.filter((e) => e.type === 'four');
    return [];
  };

  const statutMeta = (s: Utilisateur['statut']) =>
    s === 'actif'
      ? { label: 'Actif', tone: 'green' as const }
      : s === 'en_attente'
        ? { label: 'En attente', tone: 'amber' as const }
        : s === 'revoque'
          ? { label: 'Révoqué', tone: 'red' as const }
          : { label: 'Refusé', tone: 'red' as const };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestion du personnel et des accès"
        description="Page réservée au gestionnaire principal. Autorisez ou refusez les nouvelles inscriptions, attribuez les rôles et espaces d’affectation, ou révoquez un compte sortant."
      />

      {/* Pending registrations */}
      {pending.length > 0 && (
        <div className="bg-white dark:bg-[#171A1F] border border-amber-300/70 dark:border-amber-700/60 rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Nouvelles inscriptions en attente ({pending.length})
          </h2>
          <div className="divide-y divide-[#EFEFEB] dark:divide-[#232832]">
            {pending.map((u) => (
              <div key={u.id} className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm">{u.nom}</div>
                  <div className="text-xs text-zinc-500">
                    {u.email} · {u.telephone || '—'} · Inscrit le {formatDateFr(u.dateInscription)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateUtilisateurAccess(u.id, { statut: 'refuse', role: null, espaceId: null })}
                    className={btnDanger}
                  >
                    Refuser
                  </button>
                  <button type="button" onClick={() => openAssign(u)} className={btnPrimary}>
                    Autoriser et affecter
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Existing staff */}
      <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-[#E4E4E0] dark:border-[#262B33]">
          <h2 className="text-sm font-bold">Liste du personnel ({others.length})</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-zinc-500 dark:text-zinc-400 border-b border-[#EFEFEB] dark:border-[#232832]">
              <th className="py-2.5 px-4 font-medium">Employé</th>
              <th className="py-2.5 px-4 font-medium">Rôle</th>
              <th className="py-2.5 px-4 font-medium">Espace d’affectation</th>
              <th className="py-2.5 px-4 font-medium">Statut</th>
              <th className="py-2.5 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {others.map((u) => {
              const st = statutMeta(u.statut);
              const isSelf = u.id === currentUser?.id;
              return (
                <tr key={u.id} className="border-b border-[#F4F4F0] dark:border-[#1E222A] last:border-b-0">
                  <td className="py-2.5 px-4">
                    <div className="font-medium">{u.nom}</div>
                    <div className="text-xs text-zinc-500">{u.email}</div>
                  </td>
                  <td className="py-2.5 px-4 text-xs font-medium">{u.role ? ROLE_LABELS[u.role] : '—'}</td>
                  <td className="py-2.5 px-4 text-xs text-zinc-600 dark:text-zinc-400">
                    {u.role === 'gestionnaire_principal' ? 'Supervision globale' : getEspaceName(u.espaceId)}
                  </td>
                  <td className="py-2.5 px-4">
                    <StatusText label={st.label} tone={st.tone} />
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    {isSelf ? (
                      <span className="text-xs text-zinc-400">Admin principal</span>
                    ) : (
                      <div className="inline-flex items-center gap-2">
                        <button type="button" onClick={() => openAssign(u)} className={btnSecondary}>
                          Modifier
                        </button>
                        {u.statut === 'actif' && (
                          <button
                            type="button"
                            onClick={() => updateUtilisateurAccess(u.id, { statut: 'revoque', role: u.role, espaceId: u.espaceId })}
                            className={btnDanger}
                          >
                            Révoquer
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Assign role & site modal */}
      <Modal open={Boolean(editUser)} onClose={() => setEditUser(null)} title={`Affectation — ${editUser?.nom ?? ''}`} maxWidth="max-w-md">
        <form onSubmit={handleSaveAccess} className="space-y-4">
          <div>
            <label className={labelCls}>Rôle métier</label>
            <select
              value={roleVal}
              onChange={(e) => {
                const r = e.target.value as RoleType;
                setRoleVal(r);
                const opts = availableSpacesForRole(r);
                setEspaceVal(opts[0]?.id ?? '');
              }}
              className={inputCls}
            >
              <option value="guichetier">Guichetier (E1)</option>
              <option value="responsable_production">Responsable de production (E2)</option>
              <option value="magasinier">Magasinier &amp; Resp. ventes (E3)</option>
              <option value="gestionnaire_principal">Gestionnaire principal (E4)</option>
            </select>
          </div>

          {roleVal !== 'gestionnaire_principal' && (
            <div>
              <label className={labelCls}>Espace d’affectation</label>
              <select value={espaceVal} onChange={(e) => setEspaceVal(e.target.value)} className={inputCls}>
                {availableSpacesForRole(roleVal).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nom} ({s.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditUser(null)} className={btnSecondary}>
              Annuler
            </button>
            <button type="submit" className={btnPrimary}>
              Autoriser et enregistrer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
