import React from 'react';
import { Sparkles, RotateCcw, Users, ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import { formatRoleLabel } from '../lib/roles';

export const DemoBanner: React.FC = () => {
  const { isDemoMode, user, switchDemoUser, testUnauthorizedDemoVisitor } = useAuth();
  const { members, resetDemoData } = useOrg();

  if (!isDemoMode) return null;

  return (
    <div className="no-print bg-[#1C3041] text-white border-b border-white/10 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#E5E8B6] text-[#1C3041] font-semibold">
          <Sparkles className="w-3 h-3" />
          Interactive Demo Mode
        </span>
        <span className="text-white/80">
          Firebase <code className="px-1 py-0.5 rounded bg-white/10 text-[#E3DFFF]">.env</code> keys not configured — running locally with invite-only seed roster.
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <label className="flex items-center gap-1.5 text-white/80">
          <Users className="w-3.5 h-3.5 text-[#E3DFFF]" />
          <span className="hidden sm:inline">Switch Role:</span>
          <select
            value={user?.uid || ''}
            onChange={(e) => switchDemoUser(e.target.value)}
            aria-label="Switch demo user role"
            className="bg-white/10 border border-white/20 text-white rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#E3DFFF]"
          >
            {members.map((m) => (
              <option key={m.uid} value={m.uid} className="text-[#1C3041]">
                {m.name} ({formatRoleLabel(m.role)})
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={testUnauthorizedDemoVisitor}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#89043D] hover:bg-[#6f0331] text-white transition-colors"
          title="Test unauthorized visitor guard on Login page"
        >
          <ShieldAlert className="w-3 h-3" />
          <span>Test Lockout</span>
        </button>

        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white/90 transition-colors"
          title="Reset local demo data to defaults"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Demo</span>
        </button>
      </div>
    </div>
  );
};
