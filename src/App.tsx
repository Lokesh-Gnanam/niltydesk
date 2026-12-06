import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { OrgProvider } from './contexts/OrgContext';
import { useSessionTracker } from './hooks/useSessionTracker';
import { ActiveTab } from './types';
import { DemoBanner } from './components/DemoBanner';
import { NiltyLoader } from './components/NiltyLoader';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CreateTaskModal } from './components/CreateTaskModal';
import { ManageTenantsModal } from './components/ManageTenantsModal';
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
  const [manageTenantsOpen, setManageTenantsOpen] = useState(false);

  if (loading) {
    return (
      <NiltyLoader
        label="NiltyDesk"
        sublabel="Verifying workspace access..."
      />
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#E3DFFF]/30 overflow-x-hidden">
      <DemoBanner />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          onOpenNewOrgModal={() => setNewTenantOpen(true)}
          onOpenManageOrgsModal={() => setManageTenantsOpen(true)}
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

          <main className="flex-1 p-3.5 sm:p-6 pb-24 lg:pb-6 max-w-[1600px] w-full mx-auto">
            {activeTab === 'dashboard' && <Dashboard onNavigate={setActiveTab} />}
            {activeTab === 'tasks' && (
              <TasksBoard onOpenCreateTask={() => setCreateTaskOpen(true)} />
            )}
            {activeTab === 'attendance' && <AttendanceLogs />}
            {activeTab === 'documents' && <InvoicesQuotations />}
            {activeTab === 'clients' && <Clients />}
            {activeTab === 'team' && (
              <TeamRoles
                onOpenNewOrgModal={() => setNewTenantOpen(true)}
                onOpenManageOrgsModal={() => setManageTenantsOpen(true)}
              />
            )}
            {activeTab === 'settings' && <SettingsPage />}
          </main>
        </div>
      </div>

      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
      />

      <NewTenantModal
        open={newTenantOpen}
        onClose={() => setNewTenantOpen(false)}
      />

      <ManageTenantsModal
        open={manageTenantsOpen}
        onClose={() => setManageTenantsOpen(false)}
        onOpenCreateOrg={() => setNewTenantOpen(true)}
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
