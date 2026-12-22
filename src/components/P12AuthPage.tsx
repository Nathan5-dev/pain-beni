import React, { useState } from 'react';
import { Wheat, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ROLE_LABELS } from '../utils/rules';
import { btnPrimary, inputCls, labelCls } from './ui/Primitives';

export function P12AuthPage() {
  const { db, login, register, theme, toggleTheme, getEspaceName } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('admin@painbeni.cd');
  const [motDePasse, setMotDePasse] = useState('demo123');
  const [showPwd, setShowPwd] = useState(false);

  const [regNom, setRegNom] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regTel, setRegTel] = useState('');
  const [regPwd, setRegPwd] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const demoAccounts = db.utilisateurs.filter((u) => u.statut === 'actif');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const res = login(email, motDePasse);
    if (!res.ok) setError(res.error ?? 'Connexion impossible.');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const res = register({
      nom: regNom,
      email: regEmail,
      telephone: regTel,
      motDePasse: regPwd,
    });
    if (!res.ok) {
      setError(res.error ?? 'Inscription impossible.');
    } else {
      setSuccessMsg(
        "Votre compte a été créé avec le statut « En attente ». Le gestionnaire principal doit autoriser votre accès et vous attribuer un rôle avant votre première connexion."
      );
      setRegNom('');
      setRegEmail('');
      setRegTel('');
      setRegPwd('');
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPwd: string) => {
    setEmail(demoEmail);
    setMotDePasse(demoPwd);
    setError(null);
    setSuccessMsg(null);
    const res = login(demoEmail, demoPwd);
    if (!res.ok) setError(res.error ?? 'Connexion impossible.');
  };

  return (
    <div className="min-h-screen bg-[#F6F6F3] dark:bg-[#0E1014] flex flex-col lg:flex-row">
      {/* Left branding panel */}
      <div className="lg:w-[46%] bg-[#181715] text-zinc-100 p-8 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-zinc-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Wheat className="w-6 h-6 text-amber-500" />
            <span className="font-display text-xl font-bold tracking-tight text-white">PainBeni</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            {theme === 'light' ? 'Mode sombre' : 'Mode clair'}
          </button>
        </div>

        <div className="my-12 lg:my-0 max-w-md">
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
            Gestion intégrée de boulangerie multi-guichets.
          </h1>
          <p className="mt-4 text-sm text-zinc-400 leading-relaxed">
            Pilotez les demandes des guichets, la production au four, les stocks et expéditions du magasin,
            les ventes au comptant et à crédit, le livre de caisse ainsi que les rapports journaliers depuis
            un espace adapté à chaque rôle.
          </p>

          <div className="mt-10 pt-8 border-t border-zinc-800 grid grid-cols-2 gap-6">
            <div>
              <div className="text-2xl font-bold tabular-nums text-white font-display">
                {db.espaces.filter((e) => e.type === 'guichet').length} / 10
              </div>
              <div className="text-xs text-zinc-400 mt-1">Guichets configurés</div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums text-white font-display">
                {db.espaces.filter((e) => e.type === 'magasin').length} / 2
              </div>
              <div className="text-xs text-zinc-400 mt-1">Espaces Magasin</div>
            </div>
          </div>
        </div>

        <div className="text-xs text-zinc-500">
          PainBeni · Bukavu, Sud-Kivu (RDC) · Prototype avec base de données JSON locale
        </div>
      </div>

      {/* Right auth + quick demo switcher */}
      <div className="flex-1 p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
        <div className="w-full max-w-lg mx-auto">
          <div className="flex items-center gap-1 p-1 bg-zinc-200/70 dark:bg-[#1B1F26] rounded-lg w-fit mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#2A303C] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Inscription
            </button>
          </div>

          <div className="bg-white dark:bg-[#171A1F] border border-[#E4E4E0] dark:border-[#262B33] rounded-lg p-6 sm:p-7">
            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Se connecter à votre espace</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    Entrez vos identifiants ou sélectionnez un compte de test ci-dessous.
                  </p>
                </div>

                {error && (
                  <div className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-md px-3 py-2.5">
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className={labelCls}>
                    Adresse email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom@painbeni.cd"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className={labelCls}>
                    Mot de passe
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPwd ? 'text' : 'password'}
                      required
                      value={motDePasse}
                      onChange={(e) => setMotDePasse(e.target.value)}
                      className={`${inputCls} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button type="submit" className={`${btnPrimary} w-full py-2.5`}>
                  <span>Accéder à mon espace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Créer un compte personnel</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                    Toute nouvelle inscription reste en attente de validation par le gestionnaire principal.
                  </p>
                </div>

                {error && (
                  <div className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-md px-3 py-2.5">
                    {error}
                  </div>
                )}

                {successMsg && (
                  <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-md px-3 py-2.5">
                    {successMsg}
                  </div>
                )}

                <div>
                  <label htmlFor="reg-nom" className={labelCls}>
                    Nom complet
                  </label>
                  <input
                    id="reg-nom"
                    type="text"
                    required
                    value={regNom}
                    onChange={(e) => setRegNom(e.target.value)}
                    placeholder="Ex. Marie Kabedi"
                    className={inputCls}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-email" className={labelCls}>
                      Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="marie@painbeni.cd"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-tel" className={labelCls}>
                      Téléphone
                    </label>
                    <input
                      id="reg-tel"
                      type="tel"
                      value={regTel}
                      onChange={(e) => setRegTel(e.target.value)}
                      placeholder="+243 ..."
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-pwd" className={labelCls}>
                    Mot de passe
                  </label>
                  <input
                    id="reg-pwd"
                    type="password"
                    required
                    value={regPwd}
                    onChange={(e) => setRegPwd(e.target.value)}
                    placeholder="Choisissez un mot de passe"
                    className={inputCls}
                  />
                </div>

                <button type="submit" className={`${btnPrimary} w-full py-2.5`}>
                  Soumettre la demande d’inscription
                </button>
              </form>
            )}
          </div>

          {/* Quick role switcher for prototype testing */}
          {mode === 'login' && (
            <div className="mt-6">
              <div className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-2.5">
                Comptes de test rapides (mot de passe : <span className="font-mono">demo123</span>)
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {demoAccounts.slice(0, 4).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleQuickLogin(acc.email, acc.motDePasse)}
                    className="text-left p-3 rounded-lg border border-[#E4E4E0] dark:border-[#262B33] bg-white dark:bg-[#171A1F] hover:border-amber-600/60 dark:hover:border-amber-500/60 transition-colors cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {acc.role ? ROLE_LABELS[acc.role] : acc.nom}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {acc.nom} · {acc.espaceId ? getEspaceName(acc.espaceId) : 'Tous les sites'}
                    </div>
                  </button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                {demoAccounts.slice(4).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleQuickLogin(acc.email, acc.motDePasse)}
                    className="hover:text-amber-700 dark:hover:text-amber-400 underline underline-offset-2 cursor-pointer"
                  >
                    {getEspaceName(acc.espaceId)} ({acc.nom})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
