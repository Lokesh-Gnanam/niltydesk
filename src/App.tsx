import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { OrgProvider } from './contexts/OrgContext';
import { useSessionTracker } from './hooks/useSessionTracker';
import { ActiveTab } from './types';
import { DemoBanner } from './components/DemoBanner';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CreateTaskModal } from './components/CreateTaskModal';
import { NewTenantModal } from './components/NewTenantModal';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { TasksBoard } from './pages/TasksBoard';
import { AttendanceLogs } from './pages/AttendanceLogs';
import { InvoicesQuotations } from './pages/InvoicesQuotations';
import { Clients } from './pages/Clients';
import { TeamRoles } from './pages/TeamRoles';
import { SettingsPage } from './pages/SettingsPage';

const WorkspaceShell: React.FC = () => {
  const { user, loading } = useAuth();
  const session = useSessionTracker();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [newTenantOpen, setNewTenantOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#E3DFFF]/35 flex flex-col items-center justify-center gap-3">
        <img
          src="/favicon.png"
          alt="NiltyDesk"
          className="w-14 h-14 object-contain animate-pulse"
        />
        <div className="text-xs font-semibold text-[#1C3041]">
          Verifying NiltyDesk Access...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#E3DFFF]/30">
      <DemoBanner />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          onOpenNewOrgModal={() => setNewTenantOpen(true)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <TopBar
            activeTab={activeTab}
            session={session}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onQuickCreateTask={() => {
              setActiveTab('tasks');
              setCreateTaskOpen(true);
            }}
            onQuickCreateDoc={() => setActiveTab('documents')}
          />

          <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
            {activeTab === 'dashboard' && <Dashboard onNavigate={setActiveTab} />}
            {activeTab === 'tasks' && (
              <TasksBoard onOpenCreateTask={() => setCreateTaskOpen(true)} />
            )}
            {activeTab === 'attendance' && <AttendanceLogs />}
            {activeTab === 'documents' && <InvoicesQuotations />}
            {activeTab === 'clients' && <Clients />}
            {activeTab === 'team' && (
              <TeamRoles onOpenNewOrgModal={() => setNewTenantOpen(true)} />
            )}
            {activeTab === 'settings' && <SettingsPage />}
          </main>
        </div>
      </div>

      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
      />

      <NewTenantModal
        open={newTenantOpen}
        onClose={() => setNewTenantOpen(false)}
      />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <OrgProvider>
        <WorkspaceShell />
      </OrgProvider>
    </AuthProvider>
  );
}

export default App;
