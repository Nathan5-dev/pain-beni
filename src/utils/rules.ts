import type { EcritureLivreCaisse, Espace, EtatBesoinElement, PageId, RoleType, Vente } from '../types/painbeni';

export const MAX_GUICHETS = 10;
export const MAX_MAGASINS = 2;
export const MAX_FOURS = 1;

export const ROLE_LABELS: Record<RoleType, string> = {
  gestionnaire_principal: 'Gestionnaire principal',
  magasinier: 'Magasinier & Resp. ventes',
  responsable_production: 'Responsable de production',
  guichetier: 'Guichetier',
};

export const PAGE_METADATA: Record<PageId, { title: string; shortTitle: string; code: string }> = {
  P1: { title: 'Accueil', shortTitle: 'Accueil', code: 'P1' },
  P2: { title: 'Demandes de produits', shortTitle: 'Demandes', code: 'P2' },
  P3: { title: 'Fournées et recettes', shortTitle: 'Fournées & recettes', code: 'P3' },
  P4: { title: 'Stocks, expéditions et réceptions', shortTitle: 'Stocks & expéditions', code: 'P4' },
  P5: { title: 'Transferts entre guichets', shortTitle: 'Transferts', code: 'P5' },
  P6: { title: 'Ventes, crédits et factures', shortTitle: 'Ventes & crédits', code: 'P6' },
  P7: { title: 'Rapports journaliers', shortTitle: 'Rapports journaliers', code: 'P7' },
  P8: { title: 'Bons de caisse et livre de caisse', shortTitle: 'Caisse & livre', code: 'P8' },
  P9: { title: 'Inventaires des stocks', shortTitle: 'Inventaires', code: 'P9' },
  P10: { title: 'Approbations', shortTitle: 'Approbations', code: 'P10' },
  P11: { title: 'Gestion du personnel', shortTitle: 'Personnel', code: 'P11' },
  P13: { title: 'Gestion des espaces', shortTitle: 'Espaces', code: 'P13' },
  P14: { title: 'Historique', shortTitle: 'Historique', code: 'P14' },
  P15: { title: 'États de besoin', shortTitle: 'États de besoin', code: 'P15' },
};

export const ROLE_ALLOWED_PAGES: Record<RoleType, PageId[]> = {
  guichetier: ['P1', 'P2', 'P4', 'P5', 'P6', 'P7', 'P14', 'P15'],
  responsable_production: ['P1', 'P3', 'P14', 'P15'],
  magasinier: ['P1', 'P2', 'P3', 'P4', 'P5', 'P7', 'P8', 'P9', 'P14', 'P15'],
  gestionnaire_principal: ['P1', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11', 'P13', 'P14', 'P15'],
};

export function canAccessPage(role: RoleType | null, page: PageId): boolean {
  if (!role) return false;
  return ROLE_ALLOWED_PAGES[role].includes(page);
}

export function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} FC`;
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatDateFr(dateStr: string): string {
  if (!dateStr) return '—';
  const dateOnly = dateStr.split('T')[0];
  const parts = dateOnly.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeFr(dateStr: string): string {
  if (!dateStr) return '—';
  if (!dateStr.includes('T')) return formatDateFr(dateStr);
  const [datePart, timePart] = dateStr.split('T');
  return `${formatDateFr(datePart)} à ${timePart.slice(0, 5)}`;
}

export function computeEtatBesoinTotal(elements: EtatBesoinElement[]): number {
  return elements.reduce((sum, el) => sum + Math.max(0, el.quantite) * Math.max(0, el.prixUnitaire), 0);
}

export function computeVenteStatus(montantTotal: number, montantPaye: number): Vente['statut'] {
  if (montantPaye >= montantTotal && montantTotal > 0) return 'payee';
  if (montantPaye > 0) return 'partielle';
  return 'impayee';
}

export function computeLivreCaisseWithBalances(
  entries: EcritureLivreCaisse[]
): Array<EcritureLivreCaisse & { soldeApres: number }> {
  const sorted = [...entries].sort((a, b) => {
    const cmp = a.date.localeCompare(b.date);
    if (cmp !== 0) return cmp;
    return a.id.localeCompare(b.id);
  });

  let running = 0;
  return sorted.map((entry) => {
    running = entry.sens === 'entree' ? running + entry.montant : running - entry.montant;
    return { ...entry, soldeApres: running };
  });
}

export function computeLivreCaisseSolde(entries: EcritureLivreCaisse[]): number {
  return entries.reduce(
    (sum, entry) => (entry.sens === 'entree' ? sum + entry.montant : sum - entry.montant),
    0
  );
}

export function canCreateEspace(espaces: Espace[], type: Espace['type']): { allowed: boolean; reason?: string } {
  const count = espaces.filter((e) => e.type === type).length;
  if (type === 'four') {
    return { allowed: false, reason: "L'espace Four est unique et ne peut pas être dupliqué." };
  }
  if (type === 'guichet' && count >= MAX_GUICHETS) {
    return { allowed: false, reason: `Limite atteinte : ${MAX_GUICHETS} guichets maximum.` };
  }
  if (type === 'magasin' && count >= MAX_MAGASINS) {
    return { allowed: false, reason: `Limite atteinte : ${MAX_MAGASINS} espaces Magasin maximum.` };
  }
  return { allowed: true };
}

export function computeReportFinalStock(params: {
  stockInitial: number;
  recues: number;
  transfertsRecus: number;
  transfertsEffectues: number;
  vendues: number;
  abimes: number;
}): number {
  return (
    params.stockInitial +
    params.recues +
    params.transfertsRecus -
    params.transfertsEffectues -
    params.vendues -
    params.abimes
  );
}

export function computeDemandeFulfillmentStatus(
  lignes: Array<{ quantiteAllouee: number; quantiteDemandee: number; quantiteRecue: number }>
): 'validee' | 'partiellement_livree' | 'livree' {
  const totalReceived = lignes.reduce((s, l) => s + l.quantiteRecue, 0);
  if (totalReceived === 0) return 'validee';
  const allComplete = lignes.every((l) => {
    const target = l.quantiteAllouee > 0 ? l.quantiteAllouee : l.quantiteDemandee;
    return l.quantiteRecue >= target;
  });
  return allComplete ? 'livree' : 'partiellement_livree';
}
