import React from 'react';
import {
  LayoutDashboard,
  Kanban,
  Clock,
  FileText,
  Users,
  ShieldCheck,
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
import { formatRoleLabel } from '../lib/roles';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenNewOrgModal: () => void;
  onOpenManageOrgsModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  onOpenNewOrgModal,
  onOpenManageOrgsModal,
}) => {
  const { user, binding, signOut } = useAuth();
  const { activeOrg, organizations, switchOrg, currentMember } = useOrg();

  const isCEO =
    currentMember?.role === 'CEO' ||
    binding?.role === 'CEO' ||
    Boolean(currentMember?.isSuperAdmin) ||
    Boolean(binding?.isSuperAdmin);

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible?: boolean;
  }> = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, visible: true },
    { id: 'tasks', label: 'Kanban Tasks', icon: Kanban, visible: true },
    { id: 'attendance', label: 'Attendance & Hours', icon: Clock, visible: true },
    { id: 'documents', label: 'Quotes & Invoices', icon: FileText, visible: true },
    { id: 'clients', label: 'Clients & Ledger', icon: Users, visible: true },
    { id: 'team', label: 'Team & Roles', icon: ShieldCheck, visible: isCEO },
    { id: 'settings', label: 'Org Settings', icon: Settings, visible: true },
  ];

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
          <div className="px-4 py-4 flex items-center justify-between border-b border-white/10">
            <div className="bg-white rounded-xl px-3 py-2 shadow-sm flex items-center justify-center flex-1 mr-2">
              <img
                src="/niltydesk-logo.png"
                alt="NiltyDesk"
                className="h-9 w-auto max-w-[170px] object-contain"
              />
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

          {/* Organization Indicator / Switcher (Strictly CEO Only) */}
          <div className="px-4 py-3 border-b border-white/10">
            <div className="flex items-center justify-between mb-1.5 px-1">
              <span className="text-[10px] uppercase tracking-wider text-white/50 font-semibold">
                Workspace Tenant
              </span>
              {isCEO && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenManageOrgsModal();
                    onCloseMobile();
                  }}
                  className="text-[10px] font-semibold text-[#E5E8B6] hover:underline"
                >
                  Manage
                </button>
              )}
            </div>
            {isCEO ? (
              <div className="relative">
                <Building2 className="w-4 h-4 text-[#E3DFFF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={activeOrg?.id || ''}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      onOpenNewOrgModal();
                      onCloseMobile();
                    } else if (e.target.value === '__manage__') {
                      onOpenManageOrgsModal();
                      onCloseMobile();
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
                    + Create New Organization...
                  </option>
                  <option value="__manage__" className="text-[#1C3041] font-semibold">
                    ⚙ Manage / Delete Tenants...
                  </option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-white/60 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-lg px-3 py-2 text-xs font-semibold text-white">
                <Building2 className="w-4 h-4 text-[#E3DFFF] shrink-0" />
                <span className="truncate">{activeOrg?.name || 'Nilty Technologies'}</span>
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="px-3 py-4 space-y-1 flex-1">
            {navItems
              .filter((i) => i.visible)
              .map((item) => {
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
                  {currentMember?.role ? formatRoleLabel(currentMember.role) : 'Member'}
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
