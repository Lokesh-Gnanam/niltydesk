import React from 'react';
import { LayoutDashboard, Kanban, Clock, FileText, Users } from 'lucide-react';
import { ActiveTab } from '../types';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

const MOBILE_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks', icon: Kanban },
  { id: 'attendance', label: 'Hours', icon: Clock },
  { id: 'documents', label: 'Invoices', icon: FileText },
  { id: 'clients', label: 'Clients', icon: Users },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
}) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#3D3A4B]/15 px-2 py-1.5 shadow-[0_-8px_24px_rgba(28,48,65,0.08)]"
    >
      <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-semibold transition-colors ${
                isActive
                  ? 'bg-[#E3DFFF] text-[#1C3041]'
                  : 'text-[#3D3A4B]/70 hover:text-[#1C3041]'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  isActive ? 'text-[#89043D]' : 'text-[#3D3A4B]/65'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
