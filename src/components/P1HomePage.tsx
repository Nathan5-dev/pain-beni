import React from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Flame,
  History,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageId } from '../types/painbeni';
import { computeLivreCaisseSolde, formatMoney, formatNumber, ROLE_ALLOWED_PAGES } from '../utils/rules';
import { StatCard } from './ui/Primitives';

const CARD_DETAILS: Record<
  Exclude<PageId, 'P1'>,
  { title: string; description: string; icon: React.ComponentType<{ className?: string }> }
> = {
  P2: {
    title: 'Demandes de produits',
    description: 'Préparer, valider ou répartir les demandes matinales des guichets.',
    icon: ClipboardList,
  },
  P3: {
    title: 'Fournées et recettes',
    description: 'Suivre les fournées, consulter les recettes et gérer les mouvements MP.',
    icon: Flame,
  },
  P4: {
    title: 'Stocks, expéditions et réceptions',
    description: 'Consulter les stocks, expédier en transit, réceptionner et déclarer les pertes.',
    icon: Package,
  },
  P5: {
    title: 'Transferts entre guichets',
    description: 'Suivre ou enregistrer les dépannages exceptionnels entre guichets.',
    icon: ArrowLeftRight,
  },
  P6: {
    title: 'Ventes, crédits et factures',
    description: 'Saisir les ventes, encaisser les créances et émettre les factures clients.',
    icon: ShoppingBag,
  },
  P7: {
    title: 'Rapports journaliers',
    description: 'Établir, contrôler et signer les rapports quotidiens (rubriques A à F).',
    icon: FileText,
  },
  P8: {
    title: 'Bons de caisse et livre de caisse',
    description: 'Saisir les bons d’entrée/sortie et consulter le livre de caisse selon vos droits.',
    icon: Wallet,
  },
  P9: {
    title: 'Inventaires des stocks',
    description: 'Établir ou approuver l’inventaire global (matières, produits, emballages, équipements).',
    icon: ClipboardCheck,
  },
  P10: {
    title: 'Approbations',
    description: 'Valider les achats, dépenses importantes, prix, réparations et inventaires.',
    icon: ShieldCheck,
  },
  P11: {
    title: 'Gestion du personnel',
    description: 'Autoriser les inscriptions, attribuer les rôles et révoquer les accès.',
    icon: Users,
  },
  P13: {
    title: 'Gestion des espaces',
    description: 'Créer de nouveaux guichets (max 10) et magasins (max 2).',
    icon: Building2,
  },
  P14: {
    title: 'Historique',
    description: 'Consulter le journal des opérations séparé par espace.',
    icon: History,
  },
  P15: {
    title: 'États de besoin',
    description: 'Émettre ou signer les états de besoin chiffrés par espace d’origine.',
    icon: Receipt,
  },
};

export function P1HomePage() {
  const { db, currentUser, currentEspace, setActivePage } = useApp();

  if (!currentUser || !currentUser.role) return null;

  const role = currentUser.role;
  const espaceName =
    role === 'gestionnaire_principal' ? 'Gestionnaire principal' : currentEspace?.nom ?? 'Espace métier';

  const modulePages = ROLE_ALLOWED_PAGES[role].filter((p) => p !== 'P1') as Array<Exclude<PageId, 'P1'>>;

  // Compute role-specific KPI cards
  const renderSummaryCards = () => {
    if (role === 'guichetier' && currentUser.espaceId) {
      const stockMap = db.stocks.produitsFinis[currentUser.espaceId] ?? {};
      return (
        <div>
          <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
            Stock actuel du guichet par article
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {db.produits.map((p) => (
              <StatCard
                key={p.id}
                label={p.nom}
                value={stockMap[p.id] ?? 0}
                meta={`${p.unite} · ${formatMoney(p.prixVente)}`}
                tone={(stockMap[p.id] ?? 0) <= 15 ? 'amber' : 'neutral'}
              />
            ))}
          </div>
        </div>
      );
    }

    if (role === 'responsable_production') {
      const totalFournees = db.fournees.length;
      const enAttente = db.fournees.filter((f) => f.statut === 'en_attente_magasin').length;
      const demandesValidees = db.demandes.filter((d) => d.statut === 'validee' || d.statut === 'partiellement_livree').length;
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Fournées enregistrées" value={totalFournees} meta="Production du four" />
          <StatCard
            label="En attente saisie magasin"
            value={enAttente}
            meta="Quantités produites à confirmer"
            tone={enAttente > 0 ? 'amber' : 'green'}
          />
          <StatCard label="Demandes actives" value={demandesValidees} meta="À couvrir par le four" />
          <StatCard label="Recettes disponibles" value={db.recettes.length} meta="Référentiel actif" />
        </div>
      );
    }

    if (role === 'magasinier') {
      const magId = currentUser.espaceId ?? 'MAG-1';
      const pfTotal = Object.values(db.stocks.produitsFinis[magId] ?? {}).reduce((a, b) => a + b, 0);
      const transitCount = db.expeditions.filter((e) => e.statut === 'en_transit').length;
      const demandesToServe = db.demandes.filter((d) => d.statut === 'validee' || d.statut === 'partiellement_livree').length;
      const reportsToSign = db.rapportsJournaliers.filter((r) => !r.signatures.magasinier.signe).length;
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Produits finis au dépôt" value={formatNumber(pfTotal)} meta="Total unités disponibles" />
          <StatCard label="Expéditions en transit" value={formatNumber(transitCount)} meta="En attente de réception" tone="amber" />
          <StatCard label="Demandes à servir" value={formatNumber(demandesToServe)} meta="Guichets actifs" />
          <StatCard
            label="Rapports à contrôler"
            value={formatNumber(reportsToSign)}
            meta="Signature caissier provisoire"
            tone={reportsToSign > 0 ? 'amber' : 'green'}
          />
        </div>
      );
    }

    // Gestionnaire principal
    const totalGlobalPF = Object.values(db.stocks.produitsFinis).reduce(
      (sum, site) => sum + Object.values(site).reduce((a, b) => a + b, 0),
      0
    );
    const pendingApprovals = db.approbations.filter((a) => a.statut === 'en_attente').length;
    const transitCount = db.expeditions.filter((e) => e.statut === 'en_transit').length;
    const soldeCaisse = computeLivreCaisseSolde(db.livreCaisse);
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Solde de caisse" value={formatMoney(soldeCaisse)} meta="Livre de caisse complet" tone="green" />
        <StatCard label="Stock global produits finis" value={formatNumber(totalGlobalPF)} meta="Dépôts et tous les guichets" />
        <StatCard label="Livraisons en transit" value={formatNumber(transitCount)} meta="Expéditions vers guichets" />
        <StatCard
          label="Approbations en attente"
          value={formatNumber(pendingApprovals)}
          meta={`${db.utilisateurs.filter((u) => u.statut === 'en_attente').length} inscription(s) à valider`}
          tone={pendingApprovals > 0 ? 'amber' : 'green'}
        />
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-[#E4E4E0] dark:border-[#262B33]">
        <div className="text-sm font-medium text-amber-700 dark:text-amber-400">Pain Béni</div>
        <h1 className="mt-0.5 text-3xl font-bold tracking-[-0.015em] text-zinc-900 dark:text-zinc-100">
          {espaceName}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Connecté en tant que {currentUser.nom}. Sélectionnez un module ci-dessous pour commencer.
        </p>
      </div>

      {renderSummaryCards()}

      <div>
        <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
          Fonctionnalités autorisées
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {modulePages.map((pageId) => {
            const info = CARD_DETAILS[pageId];
            const Icon = info.icon;
            return (
              <button
                key={pageId}
                type="button"
                onClick={() => setActivePage(pageId)}
                className="group text-left bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] hover:border-amber-600/70 dark:hover:border-amber-500/70 rounded-lg p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <Icon className="w-5 h-5 text-amber-700 dark:text-amber-500" />
                    <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500">{pageId}</span>
                  </div>
                  <div className="mt-3 text-base font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-amber-800 dark:group-hover:text-amber-300 transition-colors">
                    {info.title}
                  </div>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {info.description}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <span>Ouvrir</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
