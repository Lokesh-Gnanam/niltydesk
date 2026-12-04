import React from 'react';
import {
  LayoutDashboard,
  Kanban,
  Clock,
  FileText,
  Users,
  Settings,
  LogOut,
  Building2,
  ChevronDown,
  X,
} from 'lucide-react';
import { ActiveTab } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import { getInitials } from '../lib/formatters';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenNewOrgModal: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'tasks', label: 'Kanban Tasks', icon: Kanban },
  { id: 'attendance', label: 'Team & Hours', icon: Clock },
  { id: 'documents', label: 'Quotes & Invoices', icon: FileText },
  { id: 'clients', label: 'Clients & Ledger', icon: Users },
  { id: 'settings', label: 'Org Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  onOpenNewOrgModal,
}) => {
  const { user, signOut } = useAuth();
  const { activeOrg, organizations, switchOrg, currentMember } = useOrg();

  const handleNav = (id: ActiveTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1C3041]/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#1C3041] text-white flex flex-col justify-between transition-transform duration-200 ease-out border-r border-white/10 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Brand Header */}
          <div className="px-5 py-5 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#89043D] flex items-center justify-center shadow-md font-display font-extrabold text-white tracking-tight">
                N
              </div>
              <div>
                <div className="font-display font-bold text-base tracking-tight leading-none text-white">
                  NiltyDesk
                </div>
                <div className="text-[11px] text-[#E3DFFF]/75 mt-1">
                  Agency Operations OS
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1 rounded-md text-white/70 hover:text-white hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Multi-Tenant Org Switcher */}
          <div className="px-4 py-3 border-b border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-white/50 font-semibold mb-1.5 px-1">
              Active Workspace
            </div>
            <div className="relative">
              <Building2 className="w-4 h-4 text-[#E3DFFF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={activeOrg?.id || ''}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    onOpenNewOrgModal();
                  } else {
                    switchOrg(e.target.value);
                  }
                }}
                aria-label="Switch organization workspace"
                className="w-full appearance-none bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg pl-8 pr-8 py-2 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-[#E3DFFF]/40 cursor-pointer"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id} className="text-[#1C3041]">
                    {org.name} ({org.plan.toUpperCase()})
                  </option>
                ))}
                <option value="__new__" className="text-[#89043D] font-semibold">
                  + Spin Up New Tenant Org...
                </option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-white/60 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="px-3 py-4 space-y-1 flex-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#E3DFFF] text-[#1C3041] font-semibold shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-[#89043D]' : 'text-[#E3DFFF]/80'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile & Sign Out */}
        <div className="p-3.5 border-t border-white/10 bg-[#152432]">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-full bg-[#E3DFFF] text-[#1C3041] font-display font-bold text-xs flex items-center justify-center shrink-0">
              {getInitials(user?.displayName || 'User')}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-white truncate">
                {user?.displayName || 'Team Member'}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-block px-1.5 py-0.2 rounded bg-[#89043D] text-[10px] font-bold uppercase tracking-wide text-white">
                  {currentMember?.role || 'MEMBER'}
                </span>
                <span className="text-[11px] text-white/60 truncate">
                  {activeOrg?.subdomain}.nilty.vercel.app
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-[#89043D] text-xs font-medium text-white/90 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
