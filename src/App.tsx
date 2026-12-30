/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SalemProvider, useSalem } from './context/SalemContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { StudentsPage } from './pages/StudentsPage';
import { EnvironmentPage } from './pages/EnvironmentPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { LearningPage } from './pages/LearningPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const ActivePageView: React.FC = () => {
  const { activePage } = useSalem();

  switch (activePage) {
    case 'dashboard':
      return <DashboardPage />;
    case 'students':
      return <StudentsPage />;
    case 'environment':
      return <EnvironmentPage />;
    case 'analysis':
      return <AnalysisPage />;
    case 'learning':
      return <LearningPage />;
    case 'reports':
      return <ReportsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
};

export default function App() {
  return (
    <SalemProvider>
      <AppShell>
        <ActivePageView />
      </AppShell>
    </SalemProvider>
  );
}
