import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Header from './components/common/Header';
import Sidebar from './components/common/Sidebar';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import VesselsPage from './pages/VesselsPage';
import VoyagesPage from './pages/VoyagesPage';
import VoyageDetailPage from './pages/VoyageDetailPage';
import { LocationsPage } from './pages/LocationsPage';
import SpeciesPage from './pages/SpeciesPage';
import ReportsPage from './pages/ReportsPage';
import { CaptainsPage } from './pages/CaptainsPage';
import { AuditPage } from './pages/CaptainsPage';
import UserSettingsPage from './pages/UserSettingsPage';

function App() {
  const { user, loading, login, logout } = useAuth();

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (!user) {
    return <LoginPage onLogin={login} />;
  }

  return (
    <BrowserRouter>
      <div className="app">
        <Header user={user} onLogout={logout} />
        <div className="app-body">
          <Sidebar user={user} />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/vessels" element={<VesselsPage user={user} />} />
              <Route path="/voyages" element={<VoyagesPage user={user} />} />
              <Route path="/voyages/:id" element={<VoyageDetailPage user={user} />} />
              <Route path="/locations" element={<LocationsPage user={user} />} />
              <Route path="/species" element={<SpeciesPage user={user} />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/captains" element={<CaptainsPage user={user} />} />
              <Route path="/audit" element={<AuditPage user={user} />} />
              <Route path="/settings" element={<UserSettingsPage user={user} />} />
              <Route path="*" element={<Navigate to="/dashboard" />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
