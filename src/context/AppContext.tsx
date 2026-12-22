import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { createSeedDatabase } from '../mock-db';
import type {
  ApprobationItem,
  BonCaisse,
  Demande,
  DemandeLigne,
  Espace,
  EtatBesoin,
  EtatBesoinElement,
  Expedition,
  Facture,
  Fournee,
  Inventaire,
  PageId,
  PainBeniDB,
  RapportJournalier,
  RoleType,
  Transfert,
  Utilisateur,
  Vente,
  VenteLigne,
} from '../types/painbeni';
import {
  canCreateEspace,
  computeDemandeFulfillmentStatus,
  computeEtatBesoinTotal,
  computeVenteStatus,
} from '../utils/rules';

const DB_STORAGE_KEY = 'painbeni_mock_db_v2';
const SESSION_KEY = 'painbeni_session_user_id';
const THEME_KEY = 'painbeni_theme';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  db: PainBeniDB;
  currentUser: Utilisateur | null;
  currentEspace: Espace | null;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;

  // Auth
  login: (email: string, motDePasse: string) => { ok: boolean; error?: string };
  register: (payload: { nom: string; email: string; telephone: string; motDePasse: string }) => { ok: boolean; error?: string };
  logout: () => void;
  resetDatabase: () => void;

  // Helpers
  getEspaceName: (espaceId: string | null) => string;
  getProduitName: (produitId: string) => string;
  getMatiereName: (matiereId: string) => string;
  getMatiereUnite: (matiereId: string) => string;
  currentEspaceHistoryKey: () => string;

  // P2 Demandes
  saveDemande: (payload: { id?: string; lignes: DemandeLigne[]; observations: string; valider: boolean }) => void;
  cancelDemande: (demandeId: string, raison?: string) => void;
  deleteDemandeBrouillon: (demandeId: string) => void;
  allocateDemande: (demandeId: string, allocations: Record<string, number>) => void;

  // P3 Fournées
  createFournee: (payload: Omit<Fournee, 'id' | 'quantiteProduiteMagasin' | 'statut' | 'responsableFour' | 'saisiParMagasin'>) => void;
  deleteFournee: (fourneeId: string) => void;
  recordFourneeProduction: (fourneeId: string, quantiteProduite: number, magasinId: string) => void;
  recordMouvementMP: (payload: { matiereId: string; type: 'entree' | 'sortie'; quantite: number; motif: string; espaceId: string }) => { ok: boolean; error?: string };

  // P4 Stocks, expéditions, pertes, corrections
  createExpedition: (payload: { demandeId: string; magasinId: string; guichetId: string; lignes: Array<{ produitId: string; quantiteExpediee: number }> }) => { ok: boolean; error?: string };
  confirmReception: (expeditionId: string, recues: Record<string, number>, commentaireEcart: string) => void;
  confirmReceptionFromDemande: (
    demandeId: string,
    recues: Record<string, number>,
    commentaireEcart: string,
    expeditionId?: string
  ) => void;
  declarePerte: (payload: { espaceId: string; produitId: string; quantite: number; motif: string }) => { ok: boolean; error?: string };
  recordStockCorrection: (payload: { espaceId: string; typeStock: 'produit_fini' | 'matiere_premiere'; articleId: string; quantiteDelta: number; motif: string }) => void;

  // P5 Transferts
  createTransfert: (payload: { sourceGuichetId: string; destinationGuichetId: string; produitId: string; quantiteEnvoyee: number; motif: string }) => { ok: boolean; error?: string };
  confirmTransfertReception: (transfertId: string, quantiteRecue: number) => void;

  // P6 Ventes, crédits, factures
  createVente: (payload: { guichetId: string; typePaiement: 'comptant' | 'credit'; clientNom: string; lignes: VenteLigne[]; montantPayeInitial: number }) => { ok: boolean; error?: string; vente?: Vente };
  recordVentePaiement: (venteId: string, montant: number, mode: string) => { ok: boolean; error?: string };
  createFacture: (venteId: string, clientContact: string) => Facture | null;

  // P7 Rapports journaliers
  createRapportJournalier: (rapport: Omit<RapportJournalier, 'id' | 'signatures' | 'statut'>) => void;
  signRapport: (rapportId: string, roleSigner: 'magasinier' | 'gestionnaire') => void;

  // P8 Caisse
  createBonCaisse: (payload: Omit<BonCaisse, 'id' | 'numero' | 'saisiPar'>) => void;

  // P9 Inventaires
  createInventaire: (inv: Omit<Inventaire, 'id' | 'etabliPar' | 'statut'>) => void;
  decideInventaire: (invId: string, statut: 'approuve' | 'refuse', commentaire?: string) => void;

  // P10 Approbations
  decideApprobation: (appId: string, decision: 'approuve' | 'refuse', commentaire: string) => void;

  // P11 Personnel
  updateUtilisateurAccess: (
    userId: string,
    payload: { statut: Utilisateur['statut']; role: RoleType | null; espaceId: string | null }
  ) => void;

  // P13 Espaces
  createEspace: (payload: { type: Espace['type']; nom: string; adresse: string }) => { ok: boolean; error?: string };

  // P15 États de besoin
  createEtatBesoin: (payload: { titre: string; elements: EtatBesoinElement[]; commentaire?: string }) => void;
  deleteEtatBesoin: (id: string) => void;
  decideEtatBesoin: (id: string, statut: 'signe' | 'refuse', commentaire: string) => void;

  // Feedback
  submitFeedback: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialDB(): PainBeniDB {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PainBeniDB;
    }
  } catch {
    // Fallback to seed JSON database
  }
  return createSeedDatabase();
}

function todayIso(): string {
  return '2026-12-22';
}

function nowIso(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${todayIso()}T${hh}:${mm}:00`;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 90 + 10)}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<PainBeniDB>(loadInitialDB);
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [activePage, setActivePage] = useState<PageId>('P1');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // storage quota fallback
    }
  }, [db]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = makeId('TST');
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4000);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const currentUser = db.utilisateurs.find((u) => u.id === sessionUserId) ?? null;
  const currentEspace = currentUser?.espaceId
    ? db.espaces.find((e) => e.id === currentUser.espaceId) ?? null
    : null;

  const currentEspaceHistoryKey = useCallback((): string => {
    if (!currentUser) return 'DIRECTION';
    if (currentUser.role === 'gestionnaire_principal') return 'DIRECTION';
    return currentUser.espaceId ?? 'DIRECTION';
  }, [currentUser]);

  const appendHistory = (
    draft: PainBeniDB,
    espaceId: string,
    module: string,
    action: string,
    details: string,
    auteur: string
  ) => {
    draft.historique.unshift({
      id: makeId('HIS'),
      date: nowIso(),
      espaceId,
      module,
      action,
      details,
      auteur,
    });
  };

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  }, []);

  const login = useCallback(
    (email: string, motDePasse: string) => {
      const normalized = email.trim().toLowerCase();
      const user = db.utilisateurs.find((u) => u.email.toLowerCase() === normalized);
      if (!user) {
        return { ok: false, error: 'Aucun compte ne correspond à cet email.' };
      }
      if (user.motDePasse !== motDePasse) {
        return { ok: false, error: 'Mot de passe incorrect.' };
      }
      if (user.statut === 'en_attente') {
        return {
          ok: false,
          error: "Votre compte est en attente de validation et d'attribution de rôle par le gestionnaire principal.",
        };
      }
      if (user.statut === 'refuse') {
        return { ok: false, error: 'Votre demande d’accès a été refusée par le gestionnaire principal.' };
      }
      if (user.statut === 'revoque') {
        return { ok: false, error: 'Votre accès a été révoqué. Contactez le gestionnaire principal.' };
      }
      if (!user.role) {
        return { ok: false, error: 'Aucun rôle métier n’a encore été attribué à ce compte.' };
      }
      setSessionUserId(user.id);
      setActivePage('P1');
      try {
        localStorage.setItem(SESSION_KEY, user.id);
      } catch {
        // ignore
      }
      showToast(`Bienvenue, ${user.nom}`, 'info');
      return { ok: true };
    },
    [db.utilisateurs, showToast]
  );

  const register = useCallback(
    (payload: { nom: string; email: string; telephone: string; motDePasse: string }) => {
      const normalized = payload.email.trim().toLowerCase();
      if (!payload.nom.trim() || !normalized || !payload.motDePasse) {
        return { ok: false, error: 'Veuillez renseigner tous les champs obligatoires.' };
      }
      if (db.utilisateurs.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'Un compte existe déjà avec cette adresse email.' };
      }
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const newUser: Utilisateur = {
          id: makeId('USR'),
          nom: payload.nom.trim(),
          email: normalized,
          motDePasse: payload.motDePasse,
          telephone: payload.telephone.trim(),
          role: null,
          espaceId: null,
          statut: 'en_attente',
          dateInscription: todayIso(),
        };
        next.utilisateurs.unshift(newUser);
        appendHistory(
          next,
          'DIRECTION',
          'Personnel (P11)',
          'Nouvelle inscription',
          `${newUser.nom} (${newUser.email}) en attente de validation.`,
          newUser.nom
        );
        return next;
      });
      showToast('Inscription enregistrée. En attente d’approbation du gestionnaire principal.');
      return { ok: true };
    },
    [db.utilisateurs, showToast]
  );

  const logout = useCallback(() => {
    setSessionUserId(null);
    setActivePage('P1');
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }, []);

  const resetDatabase = useCallback(() => {
    const fresh = createSeedDatabase();
    setDb(fresh);
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    showToast('Base de données JSON réinitialisée aux données initiales.', 'info');
  }, [showToast]);

  const getEspaceName = useCallback(
    (espaceId: string | null) => {
      if (!espaceId || espaceId === 'DIRECTION') return 'Direction (Gestionnaire principal)';
      return db.espaces.find((e) => e.id === espaceId)?.nom ?? espaceId;
    },
    [db.espaces]
  );

  const getProduitName = useCallback(
    (produitId: string) => db.produits.find((p) => p.id === produitId)?.nom ?? produitId,
    [db.produits]
  );

  const getMatiereName = useCallback(
    (matiereId: string) => db.matieresPremieres.find((m) => m.id === matiereId)?.nom ?? matiereId,
    [db.matieresPremieres]
  );

  const getMatiereUnite = useCallback(
    (matiereId: string) => db.matieresPremieres.find((m) => m.id === matiereId)?.unite ?? 'u',
    [db.matieresPremieres]
  );

  // P2 Demandes
  const saveDemande = useCallback(
    (payload: { id?: string; lignes: DemandeLigne[]; observations: string; valider: boolean }) => {
      if (!currentUser || !currentUser.espaceId) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        if (payload.id) {
          const idx = next.demandes.findIndex((d) => d.id === payload.id);
          if (idx !== -1 && next.demandes[idx].statut === 'brouillon') {
            next.demandes[idx].lignes = payload.lignes;
            next.demandes[idx].observations = payload.observations;
            if (payload.valider) {
              next.demandes[idx].statut = 'validee';
              next.demandes[idx].dateValidation = nowIso();
              appendHistory(
                next,
                currentUser.espaceId!,
                'Demandes (P2)',
                `Validation demande ${payload.id}`,
                `${payload.lignes.length} produit(s) demandés.`,
                currentUser.nom
              );
            }
          }
        } else {
          const id = `DEM-2026-${String(next.demandes.length + 1).padStart(3, '0')}`;
          const newDem: Demande = {
            id,
            date: todayIso(),
            guichetId: currentUser.espaceId!,
            creePar: currentUser.nom,
            statut: payload.valider ? 'validee' : 'brouillon',
            observations: payload.observations,
            lignes: payload.lignes,
            dateValidation: payload.valider ? nowIso() : null,
          };
          next.demandes.unshift(newDem);
          appendHistory(
            next,
            currentUser.espaceId!,
            'Demandes (P2)',
            payload.valider ? `Création & validation ${id}` : `Brouillon ${id}`,
            `${payload.lignes.length} article(s) : ${payload.observations || 'Demande matinale'}`,
            currentUser.nom
          );
        }
        return next;
      });
      showToast(payload.valider ? 'Demande validée et transmise au magasin et au four.' : 'Brouillon de demande enregistré.');
    },
    [currentUser, showToast]
  );

  const cancelDemande = useCallback(
    (demandeId: string, raison = '') => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const dem = next.demandes.find((d) => d.id === demandeId);
        if (!dem || dem.statut === 'annulee') return prev;
        dem.statut = 'annulee';
        if (raison) dem.observations = `${dem.observations ? dem.observations + ' | ' : ''}Annulée : ${raison}`;
        appendHistory(
          next,
          dem.guichetId,
          'Demandes (P2)',
          `Annulation demande ${dem.id}`,
          raison || 'Demande annulée et conservée dans l’historique.',
          currentUser.nom
        );
        return next;
      });
      showToast('Demande annulée. Elle reste visible dans l’historique.', 'info');
    },
    [currentUser, showToast]
  );

  const deleteDemandeBrouillon = useCallback(
    (demandeId: string) => {
      setDb((prev) => ({
        ...prev,
        demandes: prev.demandes.filter((d) => !(d.id === demandeId && d.statut === 'brouillon')),
      }));
      showToast('Brouillon supprimé.', 'info');
    },
    [showToast]
  );

  const allocateDemande = useCallback(
    (demandeId: string, allocations: Record<string, number>) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const dem = next.demandes.find((d) => d.id === demandeId);
        if (!dem) return prev;
        dem.lignes = dem.lignes.map((l) => ({
          ...l,
          quantiteAllouee: allocations[l.produitId] ?? l.quantiteAllouee,
        }));
        appendHistory(
          next,
          currentUser.espaceId ?? 'MAG-1',
          'Demandes (P2)',
          `Répartition quantités — ${dem.id}`,
          `Allocation mise à jour pour ${next.espaces.find((e) => e.id === dem.guichetId)?.nom ?? dem.guichetId}.`,
          currentUser.nom
        );
        return next;
      });
      showToast('Quantités à livrer enregistrées.');
    },
    [currentUser, showToast]
  );

  // P3 Fournées
  const createFournee = useCallback(
    (payload: Omit<Fournee, 'id' | 'quantiteProduiteMagasin' | 'statut' | 'responsableFour' | 'saisiParMagasin'>) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const id = `FRN-2026-${String(next.fournees.length + 11).padStart(3, '0')}`;
        next.fournees.unshift({
          ...payload,
          id,
          quantiteProduiteMagasin: null,
          statut: 'en_attente_magasin',
          responsableFour: currentUser.nom,
          saisiParMagasin: null,
        });
        appendHistory(
          next,
          'FOUR-1',
          'Fournées (P3)',
          `Saisie fournée ${id}`,
          `${payload.nombreLots} lot(s) — matières consommées déclarées au four.`,
          currentUser.nom
        );
        return next;
      });
      showToast('Fournée enregistrée. En attente de saisie de production au magasin.');
    },
    [currentUser, showToast]
  );

  const deleteFournee = useCallback(
    (fourneeId: string) => {
      setDb((prev) => ({
        ...prev,
        fournees: prev.fournees.filter((f) => !(f.id === fourneeId && f.statut === 'en_attente_magasin')),
      }));
      showToast('Fournée supprimée.', 'info');
    },
    [showToast]
  );

  const recordFourneeProduction = useCallback(
    (fourneeId: string, quantiteProduite: number, magasinId: string) => {
      if (!currentUser || quantiteProduite <= 0) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const frn = next.fournees.find((f) => f.id === fourneeId);
        if (!frn) return prev;
        frn.quantiteProduiteMagasin = quantiteProduite;
        frn.statut = 'enregistree_magasin';
        frn.saisiParMagasin = currentUser.nom;
        if (!next.stocks.produitsFinis[magasinId]) next.stocks.produitsFinis[magasinId] = {};
        next.stocks.produitsFinis[magasinId][frn.produitId] =
          (next.stocks.produitsFinis[magasinId][frn.produitId] ?? 0) + quantiteProduite;
        appendHistory(
          next,
          magasinId,
          'Fournées (P3)',
          `Production enregistrée — ${frn.id}`,
          `+${quantiteProduite} unités entrées au stock produits finis.`,
          currentUser.nom
        );
        return next;
      });
      showToast(`Production de ${quantiteProduite} unités ajoutée au stock du magasin.`);
    },
    [currentUser, showToast]
  );

  const recordMouvementMP = useCallback(
    (payload: { matiereId: string; type: 'entree' | 'sortie'; quantite: number; motif: string; espaceId: string }) => {
      if (!currentUser) return { ok: false, error: 'Utilisateur non connecté.' };
      if (payload.quantite <= 0) return { ok: false, error: 'La quantité doit être supérieure à 0.' };
      const currentStock = db.stocks.matieresPremieres[payload.espaceId]?.[payload.matiereId] ?? 0;
      if (payload.type === 'sortie' && payload.quantite > currentStock) {
        return { ok: false, error: `Stock insuffisant (${currentStock} disponible).` };
      }
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        if (!next.stocks.matieresPremieres[payload.espaceId]) {
          next.stocks.matieresPremieres[payload.espaceId] = {};
        }
        const curr = next.stocks.matieresPremieres[payload.espaceId][payload.matiereId] ?? 0;
        next.stocks.matieresPremieres[payload.espaceId][payload.matiereId] =
          payload.type === 'entree' ? curr + payload.quantite : curr - payload.quantite;
        next.stocks.mouvementsMP.unshift({
          id: makeId('MVT'),
          date: todayIso(),
          espaceId: payload.espaceId,
          matiereId: payload.matiereId,
          type: payload.type,
          quantite: payload.quantite,
          motif: payload.motif,
          auteur: currentUser.nom,
        });
        appendHistory(
          next,
          payload.espaceId,
          'Stocks MP (P3)',
          `${payload.type === 'entree' ? 'Entrée' : 'Sortie'} matière première`,
          `${payload.quantite} — ${payload.motif}`,
          currentUser.nom
        );
        return next;
      });
      showToast('Mouvement de matière première enregistré.');
      return { ok: true };
    },
    [currentUser, db.stocks.matieresPremieres, showToast]
  );

  // P4 Expéditions, Réceptions, Pertes, Corrections
  const createExpedition = useCallback(
    (payload: { demandeId: string; magasinId: string; guichetId: string; lignes: Array<{ produitId: string; quantiteExpediee: number }> }) => {
      if (!currentUser) return { ok: false, error: 'Non connecté.' };
      const validLines = payload.lignes.filter((l) => l.quantiteExpediee > 0);
      if (validLines.length === 0) return { ok: false, error: 'Saisissez au moins une quantité à expédier.' };

      const depotStock = db.stocks.produitsFinis[payload.magasinId] ?? {};
      for (const line of validLines) {
        if (line.quantiteExpediee > (depotStock[line.produitId] ?? 0)) {
          return {
            ok: false,
            error: `Stock insuffisant au dépôt pour ${getProduitName(line.produitId)} (${depotStock[line.produitId] ?? 0} disponible).`,
          };
        }
      }

      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const id = `EXP-2026-${String(next.expeditions.length + 1).padStart(3, '0')}`;
        const newExp: Expedition = {
          id,
          date: todayIso(),
          demandeId: payload.demandeId,
          magasinId: payload.magasinId,
          guichetId: payload.guichetId,
          statut: 'en_transit',
          expediePar: currentUser.nom,
          recuPar: null,
          lignes: validLines.map((l) => ({
            produitId: l.produitId,
            quantiteExpediee: l.quantiteExpediee,
            quantiteRecue: null,
            ecart: 0,
          })),
          commentaireEcart: '',
        };
        next.expeditions.unshift(newExp);
        if (!next.stocks.produitsFinis[payload.magasinId]) next.stocks.produitsFinis[payload.magasinId] = {};
        for (const line of validLines) {
          next.stocks.produitsFinis[payload.magasinId][line.produitId] =
            (next.stocks.produitsFinis[payload.magasinId][line.produitId] ?? 0) - line.quantiteExpediee;
        }
        const dem = next.demandes.find((d) => d.id === payload.demandeId);
        if (dem) {
          for (const line of validLines) {
            const dl = dem.lignes.find((x) => x.produitId === line.produitId);
            if (dl) dl.quantiteExpediee += line.quantiteExpediee;
          }
        }
        appendHistory(
          next,
          payload.magasinId,
          'Expéditions (P4)',
          `Expédition ${id} en transit`,
          `Vers ${next.espaces.find((e) => e.id === payload.guichetId)?.nom ?? payload.guichetId} (${validLines.map((l) => `${l.quantiteExpediee} ${getProduitName(l.produitId)}`).join(', ')}).`,
          currentUser.nom
        );
        return next;
      });
      showToast('Expédition créée. Stock déduit du dépôt et placé en transit.');
      return { ok: true };
    },
    [currentUser, db.stocks.produitsFinis, getProduitName, showToast]
  );

  const confirmReception = useCallback(
    (expeditionId: string, recues: Record<string, number>, commentaireEcart: string) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const exp = next.expeditions.find((e) => e.id === expeditionId);
        if (!exp || exp.statut !== 'en_transit') return prev;
        let hasGap = false;
        exp.lignes = exp.lignes.map((l) => {
          const r = Math.max(0, recues[l.produitId] ?? l.quantiteExpediee);
          const ecart = r - l.quantiteExpediee;
          if (ecart !== 0) hasGap = true;
          return { ...l, quantiteRecue: r, ecart };
        });
        exp.statut = hasGap ? 'recue_partielle' : 'recue';
        exp.recuPar = currentUser.nom;
        exp.commentaireEcart = commentaireEcart;

        // Only actually received quantities enter guichet stock; NO second deduction from depot!
        if (!next.stocks.produitsFinis[exp.guichetId]) next.stocks.produitsFinis[exp.guichetId] = {};
        for (const l of exp.lignes) {
          const qty = l.quantiteRecue ?? 0;
          next.stocks.produitsFinis[exp.guichetId][l.produitId] =
            (next.stocks.produitsFinis[exp.guichetId][l.produitId] ?? 0) + qty;
        }

        const dem = next.demandes.find((d) => d.id === exp.demandeId);
        if (dem && dem.statut !== 'annulee') {
          for (const l of exp.lignes) {
            const dl = dem.lignes.find((x) => x.produitId === l.produitId);
            if (dl) dl.quantiteRecue += l.quantiteRecue ?? 0;
          }
          dem.statut = computeDemandeFulfillmentStatus(dem.lignes);
        }

        appendHistory(
          next,
          exp.guichetId,
          'Réceptions (P4)',
          `Réception ${exp.id} (${hasGap ? 'avec écart' : 'conforme'})`,
          commentaireEcart || 'Quantités effectivement reçues ajoutées au stock guichet.',
          currentUser.nom
        );
        return next;
      });
      showToast('Réception confirmée. Seules les quantités réellement reçues ont été ajoutées au stock.');
    },
    [currentUser, showToast]
  );

  const confirmReceptionFromDemande = useCallback(
    (
      demandeId: string,
      recues: Record<string, number>,
      commentaireEcart: string,
      expeditionId?: string
    ) => {
      if (!currentUser) return;
      if (expeditionId) {
        confirmReception(expeditionId, recues, commentaireEcart);
        return;
      }
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const dem = next.demandes.find((d) => d.id === demandeId);
        if (!dem || dem.statut === 'annulee') return prev;
        if (!next.stocks.produitsFinis[dem.guichetId]) {
          next.stocks.produitsFinis[dem.guichetId] = {};
        }
        let totalAdded = 0;
        const summaryParts: string[] = [];
        for (const l of dem.lignes) {
          const added = Math.max(0, recues[l.produitId] ?? 0);
          if (added > 0) {
            l.quantiteRecue += added;
            if (l.quantiteExpediee < l.quantiteRecue) {
              l.quantiteExpediee = l.quantiteRecue;
            }
            next.stocks.produitsFinis[dem.guichetId][l.produitId] =
              (next.stocks.produitsFinis[dem.guichetId][l.produitId] ?? 0) + added;
            totalAdded += added;
            summaryParts.push(`${added} ${getProduitName(l.produitId)}`);
          }
        }
        if (totalAdded === 0) return prev;
        dem.statut = computeDemandeFulfillmentStatus(dem.lignes);

        next.expeditions.unshift({
          id: `EXP-2026-${String(next.expeditions.length + 1).padStart(3, '0')}`,
          date: todayIso(),
          demandeId: dem.id,
          magasinId: 'MAG-1',
          guichetId: dem.guichetId,
          statut: dem.statut === 'livree' ? 'recue' : 'recue_partielle',
          expediePar: 'Dépôt Magasin Central',
          recuPar: currentUser.nom,
          lignes: dem.lignes
            .filter((l) => (recues[l.produitId] ?? 0) > 0)
            .map((l) => ({
              produitId: l.produitId,
              quantiteExpediee: recues[l.produitId] ?? 0,
              quantiteRecue: recues[l.produitId] ?? 0,
              ecart: 0,
            })),
          commentaireEcart: commentaireEcart || 'Réception accusée depuis Demandes de produits (P2).',
        });

        appendHistory(
          next,
          dem.guichetId,
          'Réceptions (P2)',
          `Accusé de réception — ${dem.id}`,
          `${summaryParts.join(', ')}${commentaireEcart ? ` · ${commentaireEcart}` : ''}`,
          currentUser.nom
        );
        return next;
      });
      showToast('Réception accusée. Les produits reçus ont été ajoutés au stock de votre guichet.');
    },
    [confirmReception, currentUser, getProduitName, showToast]
  );

  const declarePerte = useCallback(
    (payload: { espaceId: string; produitId: string; quantite: number; motif: string }) => {
      if (!currentUser) return { ok: false, error: 'Non connecté.' };
      if (payload.quantite <= 0) return { ok: false, error: 'Quantité invalide.' };
      const available = db.stocks.produitsFinis[payload.espaceId]?.[payload.produitId] ?? 0;
      if (payload.quantite > available) {
        return { ok: false, error: `Stock insuffisant (${available} disponible).` };
      }
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        next.stocks.produitsFinis[payload.espaceId][payload.produitId] =
          (next.stocks.produitsFinis[payload.espaceId][payload.produitId] ?? 0) - payload.quantite;
        next.pertes.unshift({
          id: makeId('PRT'),
          date: todayIso(),
          espaceId: payload.espaceId,
          produitId: payload.produitId,
          quantite: payload.quantite,
          motif: payload.motif,
          declarePar: currentUser.nom,
        });
        appendHistory(
          next,
          payload.espaceId,
          'Stocks & Pertes (P4)',
          `Déclaration perte (${payload.quantite} ${getProduitName(payload.produitId)})`,
          payload.motif,
          currentUser.nom
        );
        return next;
      });
      showToast('Perte enregistrée et déduite immédiatement du stock.');
      return { ok: true };
    },
    [currentUser, db.stocks.produitsFinis, getProduitName, showToast]
  );

  const recordStockCorrection = useCallback(
    (payload: { espaceId: string; typeStock: 'produit_fini' | 'matiere_premiere'; articleId: string; quantiteDelta: number; motif: string }) => {
      if (!currentUser || payload.quantiteDelta === 0) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        if (payload.typeStock === 'produit_fini') {
          if (!next.stocks.produitsFinis[payload.espaceId]) next.stocks.produitsFinis[payload.espaceId] = {};
          next.stocks.produitsFinis[payload.espaceId][payload.articleId] = Math.max(
            0,
            (next.stocks.produitsFinis[payload.espaceId][payload.articleId] ?? 0) + payload.quantiteDelta
          );
        } else {
          if (!next.stocks.matieresPremieres[payload.espaceId]) next.stocks.matieresPremieres[payload.espaceId] = {};
          next.stocks.matieresPremieres[payload.espaceId][payload.articleId] = Math.max(
            0,
            (next.stocks.matieresPremieres[payload.espaceId][payload.articleId] ?? 0) + payload.quantiteDelta
          );
        }
        next.stocks.corrections.unshift({
          id: makeId('COR'),
          date: todayIso(),
          espaceId: payload.espaceId,
          typeStock: payload.typeStock,
          articleId: payload.articleId,
          quantiteDelta: payload.quantiteDelta,
          motif: payload.motif,
          statut: 'validee',
          validePar: currentUser.nom,
        });
        appendHistory(
          next,
          payload.espaceId,
          'Stocks (P4)',
          `Correction stock (${payload.quantiteDelta > 0 ? '+' : ''}${payload.quantiteDelta})`,
          payload.motif,
          currentUser.nom
        );
        return next;
      });
      showToast('Correction de stock validée et appliquée.');
    },
    [currentUser, showToast]
  );

  // P5 Transferts
  const createTransfert = useCallback(
    (payload: { sourceGuichetId: string; destinationGuichetId: string; produitId: string; quantiteEnvoyee: number; motif: string }) => {
      if (!currentUser) return { ok: false, error: 'Non connecté.' };
      if (payload.sourceGuichetId === payload.destinationGuichetId) {
        return { ok: false, error: 'Choisissez un guichet destinataire différent.' };
      }
      const available = db.stocks.produitsFinis[payload.sourceGuichetId]?.[payload.produitId] ?? 0;
      if (payload.quantiteEnvoyee <= 0 || payload.quantiteEnvoyee > available) {
        return { ok: false, error: `Stock insuffisant (${available} disponible).` };
      }
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const id = `TRF-2026-${String(next.transferts.length + 1).padStart(3, '0')}`;
        next.stocks.produitsFinis[payload.sourceGuichetId][payload.produitId] -= payload.quantiteEnvoyee;
        const newTrf: Transfert = {
          id,
          date: todayIso(),
          sourceGuichetId: payload.sourceGuichetId,
          destinationGuichetId: payload.destinationGuichetId,
          produitId: payload.produitId,
          quantiteEnvoyee: payload.quantiteEnvoyee,
          quantiteRecue: null,
          statut: 'en_transit',
          motif: payload.motif,
          envoyePar: currentUser.nom,
          recuPar: null,
        };
        next.transferts.unshift(newTrf);
        appendHistory(
          next,
          payload.sourceGuichetId,
          'Transferts (P5)',
          `Envoi transfert ${id}`,
          `${payload.quantiteEnvoyee} ${getProduitName(payload.produitId)} vers ${next.espaces.find((e) => e.id === payload.destinationGuichetId)?.nom ?? payload.destinationGuichetId}.`,
          currentUser.nom
        );
        return next;
      });
      showToast('Transfert enregistré. Quantité déduite et placée en transit.');
      return { ok: true };
    },
    [currentUser, db.stocks.produitsFinis, getProduitName, showToast]
  );

  const confirmTransfertReception = useCallback(
    (transfertId: string, quantiteRecue: number) => {
      if (!currentUser || quantiteRecue < 0) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const trf = next.transferts.find((t) => t.id === transfertId);
        if (!trf || trf.statut === 'recu') return prev;
        trf.quantiteRecue = quantiteRecue;
        trf.statut = 'recu';
        trf.recuPar = currentUser.nom;
        if (!next.stocks.produitsFinis[trf.destinationGuichetId]) {
          next.stocks.produitsFinis[trf.destinationGuichetId] = {};
        }
        next.stocks.produitsFinis[trf.destinationGuichetId][trf.produitId] =
          (next.stocks.produitsFinis[trf.destinationGuichetId][trf.produitId] ?? 0) + quantiteRecue;
        appendHistory(
          next,
          trf.destinationGuichetId,
          'Transferts (P5)',
          `Réception transfert ${trf.id}`,
          `${quantiteRecue} ${getProduitName(trf.produitId)} reçues (sur ${trf.quantiteEnvoyee} envoyées).`,
          currentUser.nom
        );
        return next;
      });
      showToast('Réception du transfert confirmée et ajoutée au stock.');
    },
    [currentUser, getProduitName, showToast]
  );

  // P6 Ventes, crédits, factures
  const createVente = useCallback(
    (payload: { guichetId: string; typePaiement: 'comptant' | 'credit'; clientNom: string; lignes: VenteLigne[]; montantPayeInitial: number }) => {
      if (!currentUser) return { ok: false, error: 'Non connecté.' };
      const validLines = payload.lignes.filter((l) => l.quantite > 0);
      if (validLines.length === 0) return { ok: false, error: 'Ajoutez au moins un produit vendu.' };
      const total = validLines.reduce((s, l) => s + l.quantite * l.prixUnitaire, 0);
      const paid = payload.typePaiement === 'comptant' ? total : Math.min(total, Math.max(0, payload.montantPayeInitial));

      let created: Vente | undefined;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const id = `VNT-2026-${String(next.ventes.length + 1).padStart(3, '0')}`;
        created = {
          id,
          date: todayIso(),
          guichetId: payload.guichetId,
          typePaiement: payload.typePaiement,
          clientNom: payload.clientNom.trim() || (payload.typePaiement === 'comptant' ? 'Ventes comptoir' : 'Client crédit'),
          lignes: validLines,
          montantTotal: total,
          montantPaye: paid,
          statut: computeVenteStatus(total, paid),
          paiements: paid > 0 ? [{ date: todayIso(), montant: paid, mode: 'Espèces' }] : [],
          saisiPar: currentUser.nom,
        };
        next.ventes.unshift(created);

        // Deduct from guichet stock
        if (!next.stocks.produitsFinis[payload.guichetId]) next.stocks.produitsFinis[payload.guichetId] = {};
        for (const l of validLines) {
          next.stocks.produitsFinis[payload.guichetId][l.produitId] = Math.max(
            0,
            (next.stocks.produitsFinis[payload.guichetId][l.produitId] ?? 0) - l.quantite
          );
        }

        // Provisional rule: only effectively encaissé amounts enter livre de caisse!
        if (paid > 0) {
          next.livreCaisse.push({
            id: makeId('LC'),
            date: todayIso(),
            reference: id,
            libelle:
              payload.typePaiement === 'comptant'
                ? `Ventes comptant — ${next.espaces.find((e) => e.id === payload.guichetId)?.nom ?? payload.guichetId}`
                : `Acompte client ${created.clientNom} (vente à crédit)`,
            origine: payload.typePaiement === 'comptant' ? 'vente_comptant' : 'reglement_credit',
            sens: 'entree',
            montant: paid,
          });
        }

        appendHistory(
          next,
          payload.guichetId,
          'Ventes (P6)',
          `Vente ${payload.typePaiement} ${id}`,
          `Total ${total} FC — Encaissé ${paid} FC (${created.clientNom}).`,
          currentUser.nom
        );
        return next;
      });
      showToast(
        paid > 0
          ? 'Vente enregistrée. Le montant encaissé alimente automatiquement le livre de caisse.'
          : 'Vente à crédit enregistrée. Elle entrera en caisse au moment du règlement.'
      );
      return { ok: true, vente: created };
    },
    [currentUser, showToast]
  );

  const recordVentePaiement = useCallback(
    (venteId: string, montant: number, mode: string) => {
      if (!currentUser) return { ok: false, error: 'Non connecté.' };
      const vente = db.ventes.find((v) => v.id === venteId);
      if (!vente) return { ok: false, error: 'Vente introuvable.' };
      const reste = vente.montantTotal - vente.montantPaye;
      if (montant <= 0 || montant > reste) {
        return { ok: false, error: `Montant invalide. Reste à payer : ${reste} FC.` };
      }
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const v = next.ventes.find((x) => x.id === venteId);
        if (!v) return prev;
        v.montantPaye += montant;
        v.paiements.push({ date: todayIso(), montant, mode });
        v.statut = computeVenteStatus(v.montantTotal, v.montantPaye);

        next.livreCaisse.push({
          id: makeId('LC'),
          date: todayIso(),
          reference: v.id,
          libelle: `Règlement créance ${v.clientNom} (${mode})`,
          origine: 'reglement_credit',
          sens: 'entree',
          montant,
        });

        appendHistory(
          next,
          v.guichetId,
          'Ventes & Crédits (P6)',
          `Règlement sur ${v.id}`,
          `${montant} FC réglés (${mode}). Statut : ${v.statut}.`,
          currentUser.nom
        );
        return next;
      });
      showToast('Règlement enregistré et inscrit automatiquement au livre de caisse.');
      return { ok: true };
    },
    [currentUser, db.ventes, showToast]
  );

  const createFacture = useCallback(
    (venteId: string, clientContact: string): Facture | null => {
      if (!currentUser) return null;
      const vente = db.ventes.find((v) => v.id === venteId);
      if (!vente) return null;
      const existing = db.factures.find((f) => f.venteId === venteId);
      if (existing) return existing;
      const newFacture: Facture = {
        id: makeId('FAC'),
        numero: `PB-FAC-2026-${String(db.factures.length + 15).padStart(3, '0')}`,
        date: todayIso(),
        venteId: vente.id,
        guichetId: vente.guichetId,
        clientNom: vente.clientNom,
        clientContact: clientContact.trim() || '—',
        montantTotal: vente.montantTotal,
        emisePar: currentUser.nom,
      };
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        next.factures.unshift(newFacture);
        appendHistory(
          next,
          vente.guichetId,
          'Facturation (P6)',
          `Émission facture ${newFacture.numero}`,
          `Client : ${newFacture.clientNom} — ${newFacture.montantTotal} FC.`,
          currentUser.nom
        );
        return next;
      });
      showToast(`Facture ${newFacture.numero} émise avec succès.`);
      return newFacture;
    },
    [currentUser, db.factures, db.ventes, showToast]
  );

  // P7 Rapports journaliers
  const createRapportJournalier = useCallback(
    (rapport: Omit<RapportJournalier, 'id' | 'signatures' | 'statut'>) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const id = `RAP-2026-${String(next.rapportsJournaliers.length + 1).padStart(3, '0')}`;
        next.rapportsJournaliers.unshift({
          ...rapport,
          id,
          statut: 'soumis',
          signatures: {
            guichetier: { signe: true, nom: currentUser.nom, date: nowIso() },
            magasinier: { signe: false, nom: null, date: null },
            gestionnaire: { signe: false, nom: null, date: null },
          },
        });
        appendHistory(
          next,
          rapport.guichetId,
          'Rapports journaliers (P7)',
          `Soumission rapport ${id}`,
          `Rapport journalier du ${rapport.date} signé par le guichetier.`,
          currentUser.nom
        );
        return next;
      });
      showToast('Rapport journalier établi, signé et transmis pour contrôle.');
    },
    [currentUser, showToast]
  );

  const signRapport = useCallback(
    (rapportId: string, roleSigner: 'magasinier' | 'gestionnaire') => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const r = next.rapportsJournaliers.find((x) => x.id === rapportId);
        if (!r) return prev;
        if (roleSigner === 'magasinier') {
          r.signatures.magasinier = { signe: true, nom: currentUser.nom, date: nowIso() };
          r.controleurNom = currentUser.nom;
          r.statut = r.signatures.gestionnaire.signe ? 'valide' : 'controle_magasinier';
        } else {
          r.signatures.gestionnaire = { signe: true, nom: currentUser.nom, date: nowIso() };
          r.statut = 'valide';
        }
        appendHistory(
          next,
          roleSigner === 'magasinier' ? currentUser.espaceId ?? 'MAG-1' : 'DIRECTION',
          'Rapports journaliers (P7)',
          `Signature rapport ${r.id}`,
          `Signé en qualité de ${roleSigner === 'magasinier' ? 'caissier/contrôleur' : 'gestionnaire principal'}.`,
          currentUser.nom
        );
        return next;
      });
      showToast('Rapport journalier signé.');
    },
    [currentUser, showToast]
  );

  // P8 Caisse
  const createBonCaisse = useCallback(
    (payload: Omit<BonCaisse, 'id' | 'numero' | 'saisiPar'>) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const prefix = payload.type === 'entree' ? 'BE' : 'BS';
        const numero = `${prefix}-${String(next.bonsCaisse.length + 145).padStart(4, '0')}`;
        next.bonsCaisse.unshift({
          ...payload,
          id: makeId(prefix),
          numero,
          saisiPar: currentUser.nom,
        });
        next.livreCaisse.push({
          id: makeId('LC'),
          date: payload.date,
          reference: numero,
          libelle: payload.libelle,
          origine: payload.type === 'entree' ? 'bon_entree' : 'bon_sortie',
          sens: payload.type,
          montant: payload.montant,
        });
        appendHistory(
          next,
          currentUser.espaceId ?? 'MAG-1',
          'Caisse (P8)',
          `${payload.type === 'entree' ? "Bon d'entrée" : 'Bon de sortie'} ${numero}`,
          `${payload.libelle} — ${payload.montant} FC.`,
          currentUser.nom
        );
        return next;
      });
      showToast(`${payload.type === 'entree' ? "Bon d'entrée" : 'Bon de sortie'} enregistré.`);
    },
    [currentUser, showToast]
  );

  // P9 Inventaires
  const createInventaire = useCallback(
    (inv: Omit<Inventaire, 'id' | 'etabliPar' | 'statut'>) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const id = `INV-2026-${String(next.inventaires.length + 1).padStart(3, '0')}`;
        next.inventaires.unshift({
          ...inv,
          id,
          etabliPar: currentUser.nom,
          statut: 'en_attente',
        });
        next.approbations.unshift({
          id: makeId('APP'),
          date: inv.date,
          type: 'inventaire',
          referenceId: id,
          espaceId: inv.magasinId,
          titre: `Approbation inventaire global ${id}`,
          description: `Rubriques incluses : ${inv.rubriquesSelectionnees.join(', ')}.`,
          demandeur: currentUser.nom,
          montant: null,
          statut: 'en_attente',
          decidePar: null,
          dateDecision: null,
          commentaireDecision: '',
        });
        appendHistory(
          next,
          inv.magasinId,
          'Inventaires (P9)',
          `Établissement inventaire ${id}`,
          `Rubriques : ${inv.rubriquesSelectionnees.join(', ')}. Transmis au gestionnaire principal.`,
          currentUser.nom
        );
        return next;
      });
      showToast('Inventaire enregistré et soumis à l’approbation du gestionnaire principal.');
    },
    [currentUser, showToast]
  );

  const decideInventaire = useCallback(
    (invId: string, statut: 'approuve' | 'refuse', commentaire = '') => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const inv = next.inventaires.find((i) => i.id === invId);
        if (inv) inv.statut = statut;
        const app = next.approbations.find((a) => a.referenceId === invId && a.type === 'inventaire');
        if (app) {
          app.statut = statut;
          app.decidePar = currentUser.nom;
          app.dateDecision = nowIso();
          app.commentaireDecision = commentaire;
        }
        appendHistory(
          next,
          'DIRECTION',
          'Inventaires (P9)',
          `Inventaire ${invId} ${statut === 'approuve' ? 'approuvé' : 'refusé'}`,
          commentaire || 'Décision enregistrée.',
          currentUser.nom
        );
        return next;
      });
      showToast(`Inventaire ${statut === 'approuve' ? 'approuvé' : 'refusé'}.`);
    },
    [currentUser, showToast]
  );

  // P10 Approbations
  const decideApprobation = useCallback(
    (appId: string, decision: 'approuve' | 'refuse', commentaire: string) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const item: ApprobationItem | undefined = next.approbations.find((a) => a.id === appId);
        if (!item) return prev;
        item.statut = decision;
        item.decidePar = currentUser.nom;
        item.dateDecision = nowIso();
        item.commentaireDecision = commentaire;

        // Sync linked records if applicable
        if (item.type === 'inventaire') {
          const inv = next.inventaires.find((i) => i.id === item.referenceId);
          if (inv) inv.statut = decision;
        }
        if (item.type === 'etat_besoin') {
          const eb = next.etatsBesoin.find((e) => e.id === item.referenceId);
          if (eb) {
            eb.statut = decision === 'approuve' ? 'signe' : 'refuse';
            eb.signePar = currentUser.nom;
            eb.dateSignature = nowIso();
            eb.commentaire = commentaire;
          }
        }
        appendHistory(
          next,
          'DIRECTION',
          'Approbations (P10)',
          `${decision === 'approuve' ? 'Approbation' : 'Refus'} — ${item.titre}`,
          commentaire || 'Décision prise par le gestionnaire principal.',
          currentUser.nom
        );
        return next;
      });
      showToast(`Opération ${decision === 'approuve' ? 'approuvée' : 'refusée'}.`);
    },
    [currentUser, showToast]
  );

  // P11 Personnel
  const updateUtilisateurAccess = useCallback(
    (userId: string, payload: { statut: Utilisateur['statut']; role: RoleType | null; espaceId: string | null }) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const u = next.utilisateurs.find((x) => x.id === userId);
        if (!u) return prev;
        u.statut = payload.statut;
        u.role = payload.role;
        u.espaceId = payload.espaceId;
        appendHistory(
          next,
          'DIRECTION',
          'Personnel (P11)',
          `Mise à jour accès — ${u.nom}`,
          `Statut : ${payload.statut} · Rôle : ${payload.role ?? 'aucun'}.`,
          currentUser.nom
        );
        return next;
      });
      showToast('Accès et affectation du personnel mis à jour.');
    },
    [currentUser, showToast]
  );

  // P13 Espaces
  const createEspace = useCallback(
    (payload: { type: Espace['type']; nom: string; adresse: string }) => {
      if (!currentUser) return { ok: false, error: 'Non connecté.' };
      const check = canCreateEspace(db.espaces, payload.type);
      if (!check.allowed) return { ok: false, error: check.reason };
      if (!payload.nom.trim()) return { ok: false, error: 'Veuillez saisir un nom d’espace.' };

      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const count = next.espaces.filter((e) => e.type === payload.type).length + 1;
        const id = `${payload.type === 'guichet' ? 'GUI' : 'MAG'}-${count}`;
        const code = `${payload.type === 'guichet' ? 'GC' : 'MG'}-${String(count).padStart(2, '0')}`;
        next.espaces.push({
          id,
          code,
          nom: payload.nom.trim(),
          type: payload.type,
          adresse: payload.adresse.trim() || 'À compléter',
          dateCreation: todayIso(),
          actif: true,
        });
        // Initialize stock entries at 0
        next.stocks.produitsFinis[id] = {};
        for (const p of next.produits) {
          next.stocks.produitsFinis[id][p.id] = 0;
        }
        if (payload.type === 'magasin') {
          next.stocks.matieresPremieres[id] = {};
          for (const m of next.matieresPremieres) {
            next.stocks.matieresPremieres[id][m.id] = 0;
          }
        }
        appendHistory(
          next,
          'DIRECTION',
          'Espaces (P13)',
          `Création espace ${payload.nom.trim()}`,
          `Type : ${payload.type} · Code : ${code}.`,
          currentUser.nom
        );
        return next;
      });
      showToast(`Espace « ${payload.nom.trim()} » créé avec succès.`);
      return { ok: true };
    },
    [currentUser, db.espaces, showToast]
  );

  // P15 États de besoin
  const createEtatBesoin = useCallback(
    (payload: { titre: string; elements: EtatBesoinElement[]; commentaire?: string }) => {
      if (!currentUser) return;
      const espaceId = currentUser.espaceId ?? 'DIRECTION';
      const total = computeEtatBesoinTotal(payload.elements);
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const id = `EB-2026-${String(next.etatsBesoin.length + 1).padStart(3, '0')}`;
        const newEB: EtatBesoin = {
          id,
          date: todayIso(),
          espaceId,
          emetteur: currentUser.nom,
          titre: payload.titre.trim(),
          statut: 'en_attente',
          elements: payload.elements,
          prixTotal: total,
          signePar: null,
          dateSignature: null,
          commentaire: payload.commentaire ?? '',
        };
        next.etatsBesoin.unshift(newEB);
        next.approbations.unshift({
          id: makeId('APP'),
          date: todayIso(),
          type: 'etat_besoin',
          referenceId: id,
          espaceId,
          titre: `État de besoin : ${newEB.titre}`,
          description: `${payload.elements.length} élément(s) demandé(s) depuis ${next.espaces.find((e) => e.id === espaceId)?.nom ?? espaceId}.`,
          demandeur: currentUser.nom,
          montant: total,
          statut: 'en_attente',
          decidePar: null,
          dateDecision: null,
          commentaireDecision: '',
        });
        appendHistory(
          next,
          espaceId,
          'États de besoin (P15)',
          `Émission ${id}`,
          `${newEB.titre} — Total ${total} FC.`,
          currentUser.nom
        );
        return next;
      });
      showToast('État de besoin transmis au gestionnaire principal pour signature.');
    },
    [currentUser, showToast]
  );

  const deleteEtatBesoin = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        etatsBesoin: prev.etatsBesoin.filter((e) => !(e.id === id && e.statut === 'en_attente')),
        approbations: prev.approbations.filter((a) => !(a.type === 'etat_besoin' && a.referenceId === id && a.statut === 'en_attente')),
      }));
      showToast('État de besoin supprimé.', 'info');
    },
    [showToast]
  );

  const decideEtatBesoin = useCallback(
    (id: string, statut: 'signe' | 'refuse', commentaire: string) => {
      if (!currentUser) return;
      setDb((prev) => {
        const next: PainBeniDB = JSON.parse(JSON.stringify(prev));
        const eb = next.etatsBesoin.find((e) => e.id === id);
        if (!eb) return prev;
        eb.statut = statut;
        eb.signePar = currentUser.nom;
        eb.dateSignature = nowIso();
        eb.commentaire = commentaire;
        const app = next.approbations.find((a) => a.type === 'etat_besoin' && a.referenceId === id);
        if (app) {
          app.statut = statut === 'signe' ? 'approuve' : 'refuse';
          app.decidePar = currentUser.nom;
          app.dateDecision = nowIso();
          app.commentaireDecision = commentaire;
        }
        appendHistory(
          next,
          'DIRECTION',
          'États de besoin (P15)',
          `${statut === 'signe' ? 'Signature' : 'Refus'} ${eb.id}`,
          commentaire || eb.titre,
          currentUser.nom
        );
        return next;
      });
      showToast(statut === 'signe' ? 'État de besoin signé.' : 'État de besoin refusé.');
    },
    [currentUser, showToast]
  );

  const submitFeedback = useCallback(
    (message: string) => {
      if (!message.trim()) return;
      setDb((prev) => ({
        ...prev,
        feedbacks: [
          {
            id: makeId('FBK'),
            date: nowIso(),
            auteur: currentUser?.nom ?? 'Visiteur',
            message: message.trim(),
          },
          ...prev.feedbacks,
        ],
      }));
      showToast('Merci ! Votre retour a bien été envoyé au développeur.');
    },
    [currentUser, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        db,
        currentUser,
        currentEspace,
        activePage,
        setActivePage,
        theme,
        toggleTheme,
        toast,
        showToast,
        dismissToast,
        login,
        register,
        logout,
        resetDatabase,
        getEspaceName,
        getProduitName,
        getMatiereName,
        getMatiereUnite,
        currentEspaceHistoryKey,
        saveDemande,
        cancelDemande,
        deleteDemandeBrouillon,
        allocateDemande,
        createFournee,
        deleteFournee,
        recordFourneeProduction,
        recordMouvementMP,
        createExpedition,
        confirmReception,
        confirmReceptionFromDemande,
        declarePerte,
        recordStockCorrection,
        createTransfert,
        confirmTransfertReception,
        createVente,
        recordVentePaiement,
        createFacture,
        createRapportJournalier,
        signRapport,
        createBonCaisse,
        createInventaire,
        decideInventaire,
        decideApprobation,
        updateUtilisateurAccess,
        createEspace,
        createEtatBesoin,
        deleteEtatBesoin,
        decideEtatBesoin,
        submitFeedback,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
