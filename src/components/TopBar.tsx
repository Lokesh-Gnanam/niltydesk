import React from 'react';
import { Menu, Plus, FilePlus2 } from 'lucide-react';
import { ActiveTab } from '../types';
import { SessionTrackerState } from '../hooks/useSessionTracker';
import { useOrg } from '../contexts/OrgContext';
import { canRoleCreateTasks } from '../lib/roles';

interface TopBarProps {
  activeTab: ActiveTab;
  session: SessionTrackerState;
  onOpenMobileNav: () => void;
  onQuickCreateTask: () => void;
  onQuickCreateDoc: () => void;
}

const TAB_META: Record<ActiveTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Operations Overview',
    subtitle: 'Executive metrics, attendance pulse & financial receivables',
  },
  tasks: {
    title: 'Role-Locked Kanban Board',
    subtitle: 'Strict assignee drag-and-drop governance across delivery stages',
  },
  attendance: {
    title: 'Attendance & Login Hours',
    subtitle: 'Automatic login tracking & 5-minute Spark heartbeat ledger',
  },
  documents: {
    title: 'Quotations & Invoices',
    subtitle: 'Live A4 PDF builder with 1-click quotation-to-invoice conversion',
  },
  clients: {
    title: 'Clients & Payment Ledger',
    subtitle: 'Track quoted totals, invoiced balances, and settled accounts',
  },
  team: {
    title: 'Team & Role Provisioning',
    subtitle: 'CEO/Head access directory, role assignment & multi-tenant onboarding',
  },
  settings: {
    title: 'Organization Settings',
    subtitle: 'Company branding, GSTIN, bank & UPI details for A4 documents',
  },
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  session,
  onOpenMobileNav,
  onQuickCreateTask,
  onQuickCreateDoc,
}) => {
  const { currentMember } = useOrg();
  const meta = TAB_META[activeTab];
  const canCreateTask =
    canRoleCreateTasks(currentMember?.role) || Boolean(currentMember?.isSuperAdmin);

  return (
    <header className="no-print sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-[#3D3A4B]/15 px-4 sm:px-6 py-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden p-2 rounded-lg border border-[#3D3A4B]/15 text-[#1C3041] hover:bg-[#E3DFFF]/50"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <img
            src="/niltydesk-logo.png"
            alt="NiltyDesk"
            className="lg:hidden h-8 w-auto object-contain"
          />
          <div>
            <h1 className="font-display font-bold text-lg sm:text-xl text-[#1C3041] leading-tight">
              {meta.title}
            </h1>
            <p className="text-xs text-[#3D3A4B]/75 hidden sm:block">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Live Header Timer Pill: #89043D pulsing dot + Logged in at HH:MM AM • XXh XXm today */}
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E3DFFF]/75 border border-[#3D3A4B]/15 text-xs font-semibold text-[#1C3041]"
            title="Auto-synced every 5 minutes while active (Firebase Spark optimized)"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#89043D] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#89043D]" />
            </span>
            <span>
              Logged in at {session.firstLoginFormatted} • {session.formattedToday} today
            </span>
            <span className="text-[10px] font-mono text-[#3D3A4B]/60 hidden md:inline">
              :{String(session.liveSeconds).padStart(2, '0')}s
            </span>
          </div>

          <button
            type="button"
            onClick={onQuickCreateDoc}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#3D3A4B]/20 bg-white hover:bg-[#E3DFFF]/40 text-xs font-semibold text-[#1C3041] transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-[#89043D]" />
            <span>New Quote / Invoice</span>
          </button>

          {canCreateTask && (
            <button
              type="button"
              onClick={onQuickCreateTask}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#89043D] hover:bg-[#6f0331] text-xs font-semibold text-white shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Assign Task</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
