import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessPage,
  canCreateEspace,
  computeDemandeFulfillmentStatus,
  computeEtatBesoinTotal,
  computeLivreCaisseSolde,
  computeLivreCaisseWithBalances,
  computeReportFinalStock,
  computeVenteStatus,
  formatDateFr,
  formatMoney,
  formatNumber,
} from './rules';
import type { Espace } from '../types/painbeni';

test('role permissions enforce strict separation across E1-E4', () => {
  assert.equal(canAccessPage('guichetier', 'P2'), true);
  assert.equal(canAccessPage('guichetier', 'P8'), false);
  assert.equal(canAccessPage('guichetier', 'P11'), false);
  assert.equal(canAccessPage('responsable_production', 'P3'), true);
  assert.equal(canAccessPage('responsable_production', 'P4'), false);
  assert.equal(canAccessPage('magasinier', 'P8'), true);
  assert.equal(canAccessPage('magasinier', 'P10'), false);
  assert.equal(canAccessPage('gestionnaire_principal', 'P10'), true);
  assert.equal(canAccessPage('gestionnaire_principal', 'P11'), true);
  assert.equal(canAccessPage('gestionnaire_principal', 'P13'), true);
  assert.equal(canAccessPage(null, 'P1'), false);
});

test('space creation enforces quotas (1 Four, 2 Magasins, 10 Guichets)', () => {
  const espaces: Espace[] = [
    { id: 'FOUR-1', code: 'FR-01', nom: 'Four', type: 'four', adresse: '', dateCreation: '2026-01-01', actif: true },
    { id: 'MAG-1', code: 'MG-01', nom: 'Magasin 1', type: 'magasin', adresse: '', dateCreation: '2026-01-01', actif: true },
  ];
  assert.equal(canCreateEspace(espaces, 'four').allowed, false);
  assert.equal(canCreateEspace(espaces, 'magasin').allowed, true);

  espaces.push({ id: 'MAG-2', code: 'MG-02', nom: 'Magasin 2', type: 'magasin', adresse: '', dateCreation: '2026-01-02', actif: true });
  assert.equal(canCreateEspace(espaces, 'magasin').allowed, false);

  for (let i = 1; i <= 10; i++) {
    espaces.push({ id: `GUI-${i}`, code: `GC-${i}`, nom: `G${i}`, type: 'guichet', adresse: '', dateCreation: '2026-01-01', actif: true });
  }
  assert.equal(canCreateEspace(espaces, 'guichet').allowed, false);
});

test('etat de besoin and vente payment calculations are accurate', () => {
  assert.equal(
    computeEtatBesoinTotal([
      { designation: 'A', quantite: 2, prixUnitaire: 15000 },
      { designation: 'B', quantite: 5, prixUnitaire: 2000 },
    ]),
    40000
  );
  assert.equal(computeVenteStatus(10000, 10000), 'payee');
  assert.equal(computeVenteStatus(10000, 4000), 'partielle');
  assert.equal(computeVenteStatus(10000, 0), 'impayee');
});

test('livre de caisse computes chronological running balances accurately', () => {
  const entries = [
    { id: 'LC-2', date: '2026-12-22', reference: 'BS-1', libelle: 'Sortie', origine: 'bon_sortie' as const, sens: 'sortie' as const, montant: 20000 },
    { id: 'LC-1', date: '2026-12-21', reference: 'BE-1', libelle: 'Entrée', origine: 'bon_entree' as const, sens: 'entree' as const, montant: 100000 },
  ];
  const withBalances = computeLivreCaisseWithBalances(entries);
  assert.equal(withBalances[0].soldeApres, 100000);
  assert.equal(withBalances[1].soldeApres, 80000);
  assert.equal(computeLivreCaisseSolde(entries), 80000);
});

test('stock report final stock and demand fulfillment work correctly', () => {
  assert.equal(
    computeReportFinalStock({
      stockInitial: 50,
      recues: 100,
      transfertsRecus: 10,
      transfertsEffectues: 5,
      vendues: 120,
      abimes: 3,
    }),
    32
  );
  assert.equal(computeDemandeFulfillmentStatus([{ quantiteAllouee: 100, quantiteDemandee: 100, quantiteRecue: 0 }]), 'validee');
  assert.equal(computeDemandeFulfillmentStatus([{ quantiteAllouee: 100, quantiteDemandee: 100, quantiteRecue: 60 }]), 'partiellement_livree');
  assert.equal(computeDemandeFulfillmentStatus([{ quantiteAllouee: 100, quantiteDemandee: 100, quantiteRecue: 100 }]), 'livree');
});

test('French money and date formatters output clean strings', () => {
  assert.equal(formatMoney(125000), '125 000 FC');
  assert.equal(formatNumber(2916), '2 916');
  assert.equal(formatDateFr('2026-12-22'), '22/12/2026');
});
