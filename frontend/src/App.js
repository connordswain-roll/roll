import { BrowserRouter, Routes, Route, useLocation, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import AppShell from '@/components/layout/AppShell';
import AuthCallback from '@/pages/AuthCallback';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import CampaignDetailPage from '@/pages/CampaignDetailPage';
import SessionWorkspacePage from '@/pages/SessionWorkspacePage';
import EncounterPage from '@/pages/EncounterPage';
import CharacterSheetPage from '@/pages/CharacterSheetPage';
import NewCharacterPage from '@/pages/NewCharacterPage';
import SpellLibraryPage from '@/pages/SpellLibraryPage';
import MonsterBrowserPage from '@/pages/MonsterBrowserPage';
import NPCGeneratorPage from '@/pages/NPCGeneratorPage';
import JoinPage from '@/pages/JoinPage';
import NewCampaignPage from '@/pages/NewCampaignPage';
import '@/App.css';

const ProtectedRoute = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <Outlet />;
};

const AppRouter = () => {
  const location = useLocation();
  // Detect OAuth callback via URL hash (synchronous, before route matching)
  if (location.hash?.includes('session_id=')) {
    return <AuthCallback />;
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/campaigns/new" element={<NewCampaignPage />} />
          <Route path="/join" element={<JoinPage />} />
          <Route path="/campaigns/:campaignId" element={<CampaignDetailPage />} />
          <Route
            path="/campaigns/:campaignId/sessions/:sessionId"
            element={<SessionWorkspacePage />}
          />
          <Route
            path="/campaigns/:campaignId/sessions/:sessionId/encounters/:encounterId"
            element={<EncounterPage />}
          />
          <Route
            path="/campaigns/:campaignId/characters/new"
            element={<NewCharacterPage />}
          />
          <Route path="/characters/:characterId" element={<CharacterSheetPage />} />
          <Route path="/campaigns/:campaignId/monsters" element={<MonsterBrowserPage />} />
          <Route path="/campaigns/:campaignId/npcs/new" element={<NPCGeneratorPage />} />
          <Route path="/spells" element={<SpellLibraryPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <div className="App relative">
            <AppRouter />
            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                classNames: {
                  toast: 'border bg-card text-card-foreground',
                },
              }}
            />
          </div>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
