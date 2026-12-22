import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { P12AuthPage } from './components/P12AuthPage';
import { P1HomePage } from './components/P1HomePage';
import { P2DemandesPage } from './components/pages/P2DemandesPage';
import { P3FourneesPage } from './components/pages/P3FourneesPage';
import { P4StocksPage } from './components/pages/P4StocksPage';
import { P5TransfertsPage } from './components/pages/P5TransfertsPage';
import { P6VentesPage } from './components/pages/P6VentesPage';
import { P7RapportsPage } from './components/pages/P7RapportsPage';
import { P8CaissePage } from './components/pages/P8CaissePage';
import { P9InventairesPage } from './components/pages/P9InventairesPage';
import { P10ApprobationsPage } from './components/pages/P10ApprobationsPage';
import { P11PersonnelPage } from './components/pages/P11PersonnelPage';
import { P13EspacesPage } from './components/pages/P13EspacesPage';
import { P14HistoriquePage } from './components/pages/P14HistoriquePage';
import { P15EtatsBesoinPage } from './components/pages/P15EtatsBesoinPage';
import { canAccessPage } from './utils/rules';

function PainBeniRouter() {
  const { currentUser, activePage } = useApp();

  if (!currentUser || !currentUser.role) {
    return <P12AuthPage />;
  }

  const renderPage = () => {
    const safePage = canAccessPage(currentUser.role, activePage) ? activePage : 'P1';
    switch (safePage) {
      case 'P1':
        return <P1HomePage />;
      case 'P2':
        return <P2DemandesPage />;
      case 'P3':
        return <P3FourneesPage />;
      case 'P4':
        return <P4StocksPage />;
      case 'P5':
        return <P5TransfertsPage />;
      case 'P6':
        return <P6VentesPage />;
      case 'P7':
        return <P7RapportsPage />;
      case 'P8':
        return <P8CaissePage />;
      case 'P9':
        return <P9InventairesPage />;
      case 'P10':
        return <P10ApprobationsPage />;
      case 'P11':
        return <P11PersonnelPage />;
      case 'P13':
        return <P13EspacesPage />;
      case 'P14':
        return <P14HistoriquePage />;
      case 'P15':
        return <P15EtatsBesoinPage />;
      default:
        return <P1HomePage />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
}

export default function App() {
  return (
    <AppProvider>
      <PainBeniRouter />
    </AppProvider>
  );
}
