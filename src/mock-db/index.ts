import espaces from './espaces.json';
import utilisateurs from './utilisateurs.json';
import categories from './categories.json';
import produits from './produits.json';
import matieresPremieres from './matieres_premieres.json';
import recettes from './recettes.json';
import stocks from './stocks.json';
import emballagesEquipements from './emballages_equipements.json';
import demandes from './demandes.json';
import fournees from './fournees.json';
import expeditions from './expeditions.json';
import transferts from './transferts.json';
import pertes from './pertes.json';
import ventes from './ventes.json';
import factures from './factures.json';
import bonsCaisse from './bons_caisse.json';
import livreCaisse from './livre_caisse.json';
import rapportsJournaliers from './rapports_journaliers.json';
import inventaires from './inventaires.json';
import etatsBesoin from './etats_besoin.json';
import approbations from './approbations.json';
import historique from './historique.json';
import type { PainBeniDB } from '../types/painbeni';

export function createSeedDatabase(): PainBeniDB {
  const raw: PainBeniDB = {
    espaces: espaces as PainBeniDB['espaces'],
    utilisateurs: utilisateurs as PainBeniDB['utilisateurs'],
    categories: categories as PainBeniDB['categories'],
    produits: produits as PainBeniDB['produits'],
    matieresPremieres: matieresPremieres as PainBeniDB['matieresPremieres'],
    recettes: recettes as PainBeniDB['recettes'],
    stocks: stocks as PainBeniDB['stocks'],
    emballagesEquipements: emballagesEquipements as PainBeniDB['emballagesEquipements'],
    demandes: demandes as PainBeniDB['demandes'],
    fournees: fournees as PainBeniDB['fournees'],
    expeditions: expeditions as PainBeniDB['expeditions'],
    transferts: transferts as PainBeniDB['transferts'],
    pertes: pertes as PainBeniDB['pertes'],
    ventes: ventes as PainBeniDB['ventes'],
    factures: factures as PainBeniDB['factures'],
    bonsCaisse: bonsCaisse as PainBeniDB['bonsCaisse'],
    livreCaisse: livreCaisse as PainBeniDB['livreCaisse'],
    rapportsJournaliers: rapportsJournaliers as PainBeniDB['rapportsJournaliers'],
    inventaires: inventaires as PainBeniDB['inventaires'],
    etatsBesoin: etatsBesoin as PainBeniDB['etatsBesoin'],
    approbations: approbations as PainBeniDB['approbations'],
    historique: historique as PainBeniDB['historique'],
    feedbacks: [],
  };
  return JSON.parse(JSON.stringify(raw)) as PainBeniDB;
}
