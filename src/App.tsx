import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { OrgProvider, useOrg } from './contexts/OrgContext';
import { useHeartbeatTracker } from './hooks/useHeartbeatTracker';
import { ActiveTab } from './types';
import { DemoBanner } from './components/DemoBanner';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CreateTaskModal } from './components/CreateTaskModal';
import { NewTenantModal } from './components/NewTenantModal';
import { LoginPortal } from './pages/LoginPortal';
import { WorkspaceOnboarding } from './pages/WorkspaceOnboarding';
import { DashboardPage } from './pages/DashboardPage';
import { KanbanBoardPage } from './pages/KanbanBoardPage';
import { AttendancePage } from './pages/AttendancePage';
import { DocumentsPage } from './pages/DocumentsPage';
import { ClientsPage } from './pages/ClientsPage';
import { SettingsPage } from './pages/SettingsPage';

const WorkspaceShell: React.FC = () => {
  const { user, loading } = useAuth();
  const { orgLoading, needsOnboarding } = useOrg();
  const heartbeat = useHeartbeatTracker();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [newTenantOpen, setNewTenantOpen] = useState(false);

  if (loading || orgLoading) {
    return (
      <div className="min-h-screen bg-[#E3DFFF]/35 flex flex-col items-center justify-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-[#1C3041] flex items-center justify-center font-display font-extrabold text-white text-xl animate-pulse">
          N
        </div>
        <div className="text-xs font-semibold text-[#1C3041]">
          Loading NiltyDesk Workspace...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPortal />;
  }

  if (needsOnboarding) {
    return <WorkspaceOnboarding />;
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
            heartbeat={heartbeat}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onQuickCreateTask={() => {
              setActiveTab('tasks');
              setCreateTaskOpen(true);
            }}
            onQuickCreateDoc={() => setActiveTab('documents')}
          />

          <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
            {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
            {activeTab === 'tasks' && (
              <KanbanBoardPage onOpenCreateTask={() => setCreateTaskOpen(true)} />
            )}
            {activeTab === 'attendance' && <AttendancePage />}
            {activeTab === 'documents' && <DocumentsPage />}
            {activeTab === 'clients' && <ClientsPage />}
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
