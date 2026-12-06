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
    <header className="no-print sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-[#3D3A4B]/15 px-3.5 sm:px-6 py-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        {/* Top Row: Menu + Logo + Title + Mobile Primary CTA */}
        <div className="flex items-center justify-between gap-2.5 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileNav}
              className="lg:hidden p-2 rounded-lg border border-[#3D3A4B]/15 text-[#1C3041] hover:bg-[#E3DFFF]/50 shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src="/niltydesk-logo.png"
              alt="NiltyDesk"
              className="lg:hidden h-7 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm sm:text-xl text-[#1C3041] leading-tight truncate">
                {meta.title}
              </h1>
              <p className="text-xs text-[#3D3A4B]/75 hidden md:block truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          {canCreateTask && (
            <button
              type="button"
              onClick={onQuickCreateTask}
              className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#89043D] text-[11px] font-semibold text-white shadow-sm shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Task</span>
            </button>
          )}
        </div>

        {/* Second / Right Row: Session Pill + Desktop Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
          <div
            className="w-full sm:w-auto inline-flex items-center justify-center sm:justify-start gap-2 px-3 py-1.5 rounded-full bg-[#E3DFFF]/75 border border-[#3D3A4B]/15 text-[11px] sm:text-xs font-semibold text-[#1C3041]"
            title="Auto-synced every 5 minutes while active (Firebase Spark optimized)"
          >
            <span className="relative flex h-2 w-2 sm:h-2.5 sm:w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#89043D] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 sm:h-2.5 sm:w-2.5 bg-[#89043D]" />
            </span>
            <span className="truncate">
              <span className="sm:hidden">
                In {session.firstLoginFormatted} • {session.formattedToday}
              </span>
              <span className="hidden sm:inline">
                Logged in at {session.firstLoginFormatted} • {session.formattedToday} today
              </span>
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
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#89043D] hover:bg-[#6f0331] text-xs font-semibold text-white shadow-sm transition-colors"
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
