export type RoleType =
  | 'gestionnaire_principal'
  | 'magasinier'
  | 'responsable_production'
  | 'guichetier';

export type EspaceType = 'four' | 'magasin' | 'guichet';

export type PageId =
  | 'P1'
  | 'P2'
  | 'P3'
  | 'P4'
  | 'P5'
  | 'P6'
  | 'P7'
  | 'P8'
  | 'P9'
  | 'P10'
  | 'P11'
  | 'P13'
  | 'P14'
  | 'P15';

export interface Espace {
  id: string;
  code: string;
  nom: string;
  type: EspaceType;
  adresse: string;
  dateCreation: string;
  actif: boolean;
}

export interface Utilisateur {
  id: string;
  nom: string;
  email: string;
  motDePasse: string;
  telephone: string;
  role: RoleType | null;
  espaceId: string | null;
  statut: 'actif' | 'en_attente' | 'refuse' | 'revoque';
  dateInscription: string;
}

export interface Categorie {
  id: string;
  nom: string;
  description: string;
}

export interface Produit {
  id: string;
  code: string;
  nom: string;
  categorieId: string;
  unite: string;
  prixVente: number;
  coutProduction: number;
}

export interface MatierePremiere {
  id: string;
  code: string;
  nom: string;
  unite: string;
  coutUnitaire: number;
  seuilAlerte: number;
}

export interface RecetteIngredient {
  matiereId: string;
  quantite: number;
}

export interface Recette {
  id: string;
  produitId: string;
  nom: string;
  rendement: number;
  tempsCuissonMin: number;
  temperatureC: number;
  ingredients: RecetteIngredient[];
}

export interface MouvementMP {
  id: string;
  date: string;
  espaceId: string;
  matiereId: string;
  type: 'entree' | 'sortie';
  quantite: number;
  motif: string;
  auteur: string;
}

export interface CorrectionStock {
  id: string;
  date: string;
  espaceId: string;
  typeStock: 'produit_fini' | 'matiere_premiere';
  articleId: string;
  quantiteDelta: number;
  motif: string;
  statut: 'en_attente' | 'validee';
  validePar: string | null;
}

export interface StocksData {
  produitsFinis: Record<string, Record<string, number>>;
  matieresPremieres: Record<string, Record<string, number>>;
  mouvementsMP: MouvementMP[];
  corrections: CorrectionStock[];
}

export interface EmballageItem {
  id: string;
  designation: string;
  unite: string;
  stockDepart: number;
  recues: number;
  utiliseesOuPerdues: number;
  stockRestant: number;
  quantiteACommander: number;
}

export interface EquipementItem {
  id: string;
  designation: string;
  emplacement: string;
  quantite: number;
  etat: 'en_service' | 'a_reparer' | 'hors_service';
  intervention: string;
}

export interface EmballagesEquipementsData {
  emballages: EmballageItem[];
  equipements: EquipementItem[];
}

export interface DemandeLigne {
  produitId: string;
  quantiteDemandee: number;
  quantiteAllouee: number;
  quantiteExpediee: number;
  quantiteRecue: number;
}

export interface Demande {
  id: string;
  date: string;
  guichetId: string;
  creePar: string;
  statut: 'brouillon' | 'validee' | 'partiellement_livree' | 'livree' | 'annulee';
  observations: string;
  lignes: DemandeLigne[];
  dateValidation: string | null;
}

export interface Fournee {
  id: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  produitId: string;
  recetteId: string;
  demandeRefs: string[];
  nombreLots: number;
  matieresConsommees: Array<{ matiereId: string; quantiteReelle: number }>;
  quantiteProduiteMagasin: number | null;
  statut: 'en_attente_magasin' | 'enregistree_magasin';
  responsableFour: string;
  saisiParMagasin: string | null;
  notes: string;
}

export interface ExpeditionLigne {
  produitId: string;
  quantiteExpediee: number;
  quantiteRecue: number | null;
  ecart: number;
}

export interface Expedition {
  id: string;
  date: string;
  demandeId: string;
  magasinId: string;
  guichetId: string;
  statut: 'en_transit' | 'recue_partielle' | 'recue';
  expediePar: string;
  recuPar: string | null;
  lignes: ExpeditionLigne[];
  commentaireEcart: string;
}

export interface Transfert {
  id: string;
  date: string;
  sourceGuichetId: string;
  destinationGuichetId: string;
  produitId: string;
  quantiteEnvoyee: number;
  quantiteRecue: number | null;
  statut: 'en_transit' | 'recu';
  motif: string;
  envoyePar: string;
  recuPar: string | null;
}

export interface Perte {
  id: string;
  date: string;
  espaceId: string;
  produitId: string;
  quantite: number;
  motif: string;
  declarePar: string;
}

export interface VenteLigne {
  produitId: string;
  quantite: number;
  prixUnitaire: number;
}

export interface PaiementVente {
  date: string;
  montant: number;
  mode: string;
}

export interface Vente {
  id: string;
  date: string;
  guichetId: string;
  typePaiement: 'comptant' | 'credit';
  clientNom: string;
  lignes: VenteLigne[];
  montantTotal: number;
  montantPaye: number;
  statut: 'payee' | 'partielle' | 'impayee';
  paiements: PaiementVente[];
  saisiPar: string;
}

export interface Facture {
  id: string;
  numero: string;
  date: string;
  venteId: string;
  guichetId: string;
  clientNom: string;
  clientContact: string;
  montantTotal: number;
  emisePar: string;
}

export interface BonCaisse {
  id: string;
  numero: string;
  date: string;
  type: 'entree' | 'sortie';
  categorie: string;
  libelle: string;
  beneficiaireOuSource: string;
  montant: number;
  mode: string;
  saisiPar: string;
}

export interface EcritureLivreCaisse {
  id: string;
  date: string;
  reference: string;
  libelle: string;
  origine: 'manuel' | 'bon_entree' | 'bon_sortie' | 'vente_comptant' | 'reglement_credit';
  sens: 'entree' | 'sortie';
  montant: number;
}

export interface SignatureBloc {
  signe: boolean;
  nom: string | null;
  date: string | null;
}

export interface RapportJournalier {
  id: string;
  date: string;
  guichetId: string;
  guichetierNom: string;
  controleurNom: string;
  stocks: Array<{
    produitId: string;
    stockInitial: number;
    recues: number;
    transfertsRecus: number;
    transfertsEffectues: number;
    vendues: number;
    abimes: number;
    stockFinal: number;
  }>;
  ventes: Array<{
    produitId: string;
    quantiteVendue: number;
    prixUnitaire: number;
    montant: number;
  }>;
  finance: {
    fondsCaisseInitial: number;
    ventesComptant: number;
    encaissementsComplementaires: number;
    depensesAutorisees: number;
    remboursements: number;
    montantReelDisponible: number;
    montantRemisCaisseCentrale: number;
    soldeRestant: number;
  };
  ecarts: {
    produitsManquants: string;
    excedents: string;
    pertes: string;
    ecartTheoriqueEncaisse: number;
    observations: string;
  };
  signatures: {
    guichetier: SignatureBloc;
    magasinier: SignatureBloc;
    gestionnaire: SignatureBloc;
  };
  statut: 'brouillon' | 'soumis' | 'controle_magasinier' | 'valide';
}

export interface Inventaire {
  id: string;
  date: string;
  etabliPar: string;
  magasinId: string;
  statut: 'en_attente' | 'approuve' | 'refuse';
  rubriquesSelectionnees: Array<'A' | 'B' | 'C' | 'D'>;
  lignesA: Array<{
    designation: string;
    unite: string;
    stockDepart: number;
    entrees: number;
    consommeesOuPerdues: number;
    stockRestant: number;
    quantiteACommander: number;
  }>;
  observationA: string;
  lignesB: Array<{
    designation: string;
    stockMagasin: number;
    produites: number;
    expediees: number;
    enTransit: number;
    recues: number;
    venduesOuPerdues: number;
    stockRestantTotal: number;
    quantiteAProduire: number;
  }>;
  observationB: string;
  lignesC: Array<{
    designation: string;
    unite: string;
    stockDepart: number;
    recues: number;
    utiliseesOuPerdues: number;
    stockRestant: number;
    quantiteACommander: number;
  }>;
  observationC: string;
  lignesD: Array<{
    designation: string;
    emplacement: string;
    quantite: number;
    etat: 'en_service' | 'a_reparer' | 'hors_service';
    intervention: string;
  }>;
  observationD: string;
}

export interface EtatBesoinElement {
  designation: string;
  quantite: number;
  prixUnitaire: number;
}

export interface EtatBesoin {
  id: string;
  date: string;
  espaceId: string;
  emetteur: string;
  titre: string;
  statut: 'en_attente' | 'signe' | 'refuse';
  elements: EtatBesoinElement[];
  prixTotal: number;
  signePar: string | null;
  dateSignature: string | null;
  commentaire: string;
}

export interface ApprobationItem {
  id: string;
  date: string;
  type:
    | 'etat_besoin'
    | 'achat_mp'
    | 'sortie_exceptionnelle'
    | 'depense_importante'
    | 'changement_prix'
    | 'investissement_reparation'
    | 'inventaire'
    | 'rapport_financier';
  referenceId: string;
  espaceId: string;
  titre: string;
  description: string;
  demandeur: string;
  montant: number | null;
  statut: 'en_attente' | 'approuve' | 'refuse';
  decidePar: string | null;
  dateDecision: string | null;
  commentaireDecision: string;
}

export interface HistoriqueEntry {
  id: string;
  date: string;
  espaceId: string;
  module: string;
  action: string;
  details: string;
  auteur: string;
}

export interface FeedbackEntry {
  id: string;
  date: string;
  auteur: string;
  message: string;
}

export interface PainBeniDB {
  espaces: Espace[];
  utilisateurs: Utilisateur[];
  categories: Categorie[];
  produits: Produit[];
  matieresPremieres: MatierePremiere[];
  recettes: Recette[];
  stocks: StocksData;
  emballagesEquipements: EmballagesEquipementsData;
  demandes: Demande[];
  fournees: Fournee[];
  expeditions: Expedition[];
  transferts: Transfert[];
  pertes: Perte[];
  ventes: Vente[];
  factures: Facture[];
  bonsCaisse: BonCaisse[];
  livreCaisse: EcritureLivreCaisse[];
  rapportsJournaliers: RapportJournalier[];
  inventaires: Inventaire[];
  etatsBesoin: EtatBesoin[];
  approbations: ApprobationItem[];
  historique: HistoriqueEntry[];
  feedbacks: FeedbackEntry[];
}
