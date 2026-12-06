import React, { useState } from 'react';
import {
  UserPlus,
  ShieldCheck,
  Building2,
  Trash2,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import { MemberRole } from '../types';

interface TeamRolesProps {
  onOpenNewOrgModal: () => void;
}

export const TeamRoles: React.FC<TeamRolesProps> = ({ onOpenNewOrgModal }) => {
  const { user, binding } = useAuth();
  const {
    activeOrg,
    organizations,
    directoryEntries,
    currentMember,
    provisionTeamMember,
    updateMemberRole,
    revokeMemberAccess,
  } = useOrg();

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [orgId, setOrgId] = useState(activeOrg?.id || 'nilty_hq');
  const [role, setRole] = useState<MemberRole>('MEMBER');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const isCEOOrHead =
    currentMember?.role === 'CEO' ||
    Boolean(currentMember?.isSuperAdmin) ||
    Boolean(binding?.isSuperAdmin);

  if (!isCEOOrHead) {
    return (
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-10 text-center">
        <ShieldCheck className="w-8 h-8 text-[#89043D] mx-auto mb-2" />
        <h2 className="font-display font-bold text-base text-[#1C3041]">
          CEO / Head Access Required
        </h2>
        <p className="text-xs text-[#3D3A4B]/75 mt-1">
          Only the CEO or Super-Admin can provision accounts and assign roles.
        </p>
      </div>
    );
  }

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !name.trim()) return;
    setSaving(true);
    try {
      await provisionTeamMember({
        email,
        name,
        designation,
        orgId: orgId || activeOrg?.id || 'nilty_hq',
        role,
      });
      setNotice(
        `Provisioned ${email.trim().toLowerCase()} as ${role}. They can now sign in with credentials created in Firebase Console.`
      );
      setEmail('');
      setName('');
      setDesignation('');
      setRole('MEMBER');
      window.setTimeout(() => setNotice(null), 5000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Info Banner */}
      <div className="bg-[#1C3041] text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#89043D] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base">
              Closed Access Directory &amp; Role Assignment
            </h2>
            <p className="text-xs text-[#E3DFFF]/80 mt-0.5 max-w-2xl">
              Step 1: Create the user&apos;s Email &amp; Password in{' '}
              <strong>Firebase Console → Authentication → Users</strong>. Step 2: Assign
              their role &amp; organization below so their UID binds automatically on first
              login.
            </p>
          </div>
        </div>

        {binding?.isSuperAdmin && (
          <button
            type="button"
            onClick={onOpenNewOrgModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
          >
            <Building2 className="w-4 h-4 text-[#E5E8B6]" />
            <span>Onboard Client Organization</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#E5E8B6] text-[#1C3041] text-xs font-bold shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Provision User Form */}
      <form
        onSubmit={handleProvision}
        className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#89043D]" />
          <h3 className="font-display font-bold text-sm text-[#1C3041]">
            Assign Role to Pre-Created Firebase User
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Firebase Auth Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dev@nilty.tech"
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kabir Sharma"
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Designation
            </label>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="Backend Engineer"
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Organization (orgId)
            </label>
            <select
              value={orgId}
              onChange={(e) => setOrgId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs bg-white"
            >
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Assigned Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as MemberRole)}
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs bg-white font-semibold"
            >
              <option value="MEMBER">MEMBER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="CEO">CEO</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] disabled:opacity-50 text-white text-xs font-semibold shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{saving ? 'Provisioning...' : 'Save to Authorized Directory'}</span>
          </button>
        </div>
      </form>

      {/* Provisioned Directory Table */}
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#3D3A4B]/10 flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-[#1C3041]">
            Authorized Personnel Roster (/user_directory)
          </h3>
          <span className="text-xs text-[#3D3A4B]/70">
            {directoryEntries.length} authorized accounts
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#E3DFFF]/40 border-b border-[#3D3A4B]/15 text-[11px] uppercase tracking-wider text-[#3D3A4B] font-bold">
                <th className="px-5 py-3">User &amp; Email</th>
                <th className="px-5 py-3">Organization</th>
                <th className="px-5 py-3">Binding Status</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3A4B]/10">
              {directoryEntries.map((entry) => {
                const isSelf = entry.email.toLowerCase() === user?.email.toLowerCase();
                return (
                  <tr key={entry.email} className="hover:bg-[#E3DFFF]/15">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#1C3041]">
                        {entry.name}{' '}
                        {entry.isSuperAdmin && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-[#89043D] text-white text-[9px] font-bold uppercase">
                            SUPER ADMIN
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#3D3A4B]/75">
                        {entry.email} · {entry.designation}
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <code className="px-2 py-0.5 rounded bg-[#E3DFFF]/60 text-[#1C3041] font-semibold">
                        {entry.orgId}
                      </code>
                    </td>

                    <td className="px-5 py-3.5">
                      {entry.status === 'ACTIVE' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5E8B6] text-[#1C3041] text-[10px] font-bold">
                          ACTIVE · UID Bound
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E3DFFF] text-[#89043D] text-[10px] font-bold">
                          INVITED · Awaiting 1st Login
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      <select
                        value={entry.role}
                        disabled={isSelf}
                        onChange={(e) =>
                          updateMemberRole(entry.email, e.target.value as MemberRole)
                        }
                        aria-label={`Role for ${entry.email}`}
                        className="px-2.5 py-1 rounded-lg border border-[#3D3A4B]/20 bg-white font-bold text-[#1C3041] disabled:opacity-60"
                      >
                        <option value="CEO">CEO</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="MEMBER">MEMBER</option>
                      </select>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      {!isSelf && !entry.isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => revokeMemberAccess(entry.email)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[#89043D] hover:bg-[#89043D]/10 font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Revoke</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
