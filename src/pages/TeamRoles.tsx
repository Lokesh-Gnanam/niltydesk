import React, { useEffect, useMemo, useState } from 'react';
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
import { ALL_ROLES, formatRoleLabel } from '../lib/roles';
import { MemberRole, UserDirectoryEntry } from '../types';

interface TeamRolesProps {
  onOpenNewOrgModal: () => void;
  onOpenManageOrgsModal: () => void;
}

export const TeamRoles: React.FC<TeamRolesProps> = ({
  onOpenNewOrgModal,
  onOpenManageOrgsModal,
}) => {
  const { user, binding } = useAuth();
  const {
    activeOrg,
    organizations,
    members,
    directoryEntries,
    currentMember,
    switchOrg,
    deleteTenantOrg,
    provisionTeamMember,
    updateMemberRole,
    revokeMemberAccess,
  } = useOrg();
  const [confirmDeleteOrgId, setConfirmDeleteOrgId] = useState<string | null>(null);
  const [deletingOrgId, setDeletingOrgId] = useState<string | null>(null);

  const orgOptions = useMemo(() => {
    if (organizations.length > 0) return organizations;
    if (activeOrg) return [activeOrg];
    return [
      {
        id: 'nilty_hq',
        name: 'Nilty Technologies',
        subdomain: 'nilty',
        plan: 'enterprise' as const,
        companyProfile: {
          tagline: '',
          email: '',
          phone: '',
          address: '',
          gstin: '',
          bankName: '',
          accountNumber: '',
          ifsc: '',
          upiId: '',
        },
      },
    ];
  }, [organizations, activeOrg]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [orgId, setOrgId] = useState(activeOrg?.id || orgOptions[0]?.id || 'nilty_hq');
  const [role, setRole] = useState<MemberRole>('MEMBER');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeOrg?.id && !orgOptions.some((o) => o.id === orgId)) {
      setOrgId(activeOrg.id);
    }
  }, [activeOrg?.id, orgOptions, orgId]);

  const isCEOOrHead =
    currentMember?.role === 'CEO' ||
    Boolean(currentMember?.isSuperAdmin) ||
    Boolean(binding?.isSuperAdmin);

  // Merge /user_directory entries with active org /members so current users always display
  const mergedUsers = useMemo(() => {
    const map = new Map<string, UserDirectoryEntry>();
    for (const d of directoryEntries) {
      map.set(d.email.toLowerCase(), d);
    }
    for (const m of members) {
      const key = m.email.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          email: m.email,
          uid: m.uid,
          orgId: activeOrg?.id || 'nilty_hq',
          name: m.name,
          designation: m.designation,
          role: m.role,
          isSuperAdmin: Boolean(m.isSuperAdmin),
          status: 'ACTIVE',
        });
      }
    }
    return Array.from(map.values());
  }, [directoryEntries, members, activeOrg?.id]);

  if (!isCEOOrHead) {
    return (
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-10 text-center">
        <ShieldCheck className="w-8 h-8 text-[#89043D] mx-auto mb-2" />
        <h2 className="font-display font-bold text-base text-[#1C3041]">
          CEO / Head Access Required
        </h2>
        <p className="text-xs text-[#3D3A4B]/75 mt-1">
          Only the CEO or Super-Admin can create users and assign roles.
        </p>
      </div>
    );
  }

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !name.trim()) return;
    setErrorMsg(null);
    setSaving(true);
    try {
      await provisionTeamMember({
        email,
        password: password.trim() || undefined,
        name,
        designation,
        orgId: orgId || activeOrg?.id || 'nilty_hq',
        role,
      });
      setNotice(
        password.trim()
          ? `Created Firebase account for ${email.trim().toLowerCase()} with role ${formatRoleLabel(role)}. They can sign in immediately.`
          : `Provisioned ${email.trim().toLowerCase()} as ${formatRoleLabel(role)}. Their UID binds on first sign-in.`
      );
      setEmail('');
      setPassword('');
      setName('');
      setDesignation('');
      setRole('MEMBER');
      window.setTimeout(() => setNotice(null), 5000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message.replace('Firebase: ', '') : 'Failed to create user.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#1C3041] text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#89043D] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-display font-bold text-base">
              Firebase User Creation &amp; Role Assignment
            </h2>
            <p className="text-xs text-[#E3DFFF]/80 mt-0.5 max-w-2xl">
              Create Email + Password accounts directly in Firebase Authentication below (or
              bind users you already added in Firebase Console) and switch roles live across
              CEO, Admin, HR Manager, Manager, and Member.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenManageOrgsModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
          >
            <Building2 className="w-4 h-4 text-[#E5E8B6]" />
            <span>Manage Tenants ({organizations.length})</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewOrgModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold transition-colors"
          >
            <span>+ Create Organization</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#E5E8B6] text-[#1C3041] text-xs font-bold shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-[#89043D]/10 border border-[#89043D]/30 text-[#89043D] text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <form
        onSubmit={handleProvision}
        className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#89043D]" />
          <h3 className="font-display font-bold text-sm text-[#1C3041]">
            Create User via Firebase &amp; Assign Role
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
              Work Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kabir@nilty.tech"
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">
              Login Password (min 6 chars, optional if in Console)
            </label>
            <input
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Set user password"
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
              placeholder="HR Manager / Senior Engineer"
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
              aria-label="Select organization orgId"
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs bg-white font-medium text-[#1C3041]"
            >
              {orgOptions.map((o) => (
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
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {formatRoleLabel(r)}
                </option>
              ))}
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
            <span>
              {saving
                ? 'Creating & Assigning...'
                : password.trim()
                  ? 'Create Firebase User & Assign Role'
                  : 'Assign Role to Pre-Created User'}
            </span>
          </button>
        </div>
      </form>

      {/* Workspace Tenants (CEO Only) */}
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#3D3A4B]/10 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-sm text-[#1C3041]">
              Workspace Tenants (CEO Only)
            </h3>
            <p className="text-[11px] text-[#3D3A4B]/70">
              Create, switch, or delete client tenant organizations
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenManageOrgsModal}
            className="text-xs font-semibold text-[#89043D] hover:underline"
          >
            Open Tenant Manager
          </button>
        </div>

        <div className="divide-y divide-[#3D3A4B]/10">
          {orgOptions.map((org) => {
            const isActive = org.id === activeOrg?.id;
            const isHQ = org.id === 'nilty_hq';
            const isConfirming = confirmDeleteOrgId === org.id;
            const isDeleting = deletingOrgId === org.id;

            return (
              <div
                key={org.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#E3DFFF]/15"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-[#1C3041]">
                      {org.name}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#E3DFFF] text-[#1C3041] text-[10px] font-bold uppercase">
                      {org.plan}
                    </span>
                    {isActive && (
                      <span className="px-2 py-0.5 rounded bg-[#E5E8B6] text-[#1C3041] text-[10px] font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#3D3A4B]/70 mt-0.5 break-all">
                    Org ID: <code>{org.id}</code> · {org.subdomain}.nilty.vercel.app
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => switchOrg(org.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#1C3041] text-white text-xs font-semibold"
                    >
                      Switch
                    </button>
                  )}
                  {!isHQ && !isConfirming && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOrgId(org.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#89043D]/30 text-[#89043D] hover:bg-[#89043D]/10 text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                  {isConfirming && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOrgId(null)}
                        className="px-2.5 py-1 rounded-lg border border-[#3D3A4B]/20 text-xs font-semibold text-[#3D3A4B]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={async () => {
                          setErrorMsg(null);
                          setDeletingOrgId(org.id);
                          try {
                            await deleteTenantOrg(org.id);
                            setNotice(`Deleted organization "${org.name}".`);
                            setConfirmDeleteOrgId(null);
                          } catch (err) {
                            setErrorMsg(
                              err instanceof Error
                                ? err.message
                                : 'Failed to delete organization.'
                            );
                          } finally {
                            setDeletingOrgId(null);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#89043D] text-white text-xs font-semibold"
                      >
                        {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#3D3A4B]/10 flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-[#1C3041]">
            Current Users &amp; Authorized Roster
          </h3>
          <span className="text-xs text-[#3D3A4B]/70">
            {mergedUsers.length} authorized users
          </span>
        </div>

        {/* Mobile User Cards */}
        <div className="md:hidden divide-y divide-[#3D3A4B]/10">
          {mergedUsers.map((entry) => {
            const isSelf = entry.email.toLowerCase() === user?.email.toLowerCase();
            return (
              <div key={entry.email} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#1C3041] flex items-center gap-1.5 flex-wrap">
                      <span className="truncate">{entry.name}</span>
                      {entry.isSuperAdmin && (
                        <span className="px-1.5 py-0.5 rounded bg-[#89043D] text-white text-[9px] font-bold uppercase">
                          SUPER ADMIN
                        </span>
                      )}
                      {isSelf && (
                        <span className="px-1.5 py-0.5 rounded bg-[#E5E8B6] text-[#1C3041] text-[9px] font-bold uppercase">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#3D3A4B]/75 break-all">
                      {entry.email} · {entry.designation}
                    </div>
                  </div>
                  <code className="px-2 py-0.5 rounded bg-[#E3DFFF]/60 text-[#1C3041] text-[10px] font-semibold shrink-0">
                    {entry.orgId}
                  </code>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <select
                    value={entry.role}
                    disabled={isSelf}
                    onChange={(e) =>
                      updateMemberRole(entry.email, e.target.value as MemberRole)
                    }
                    aria-label={`Role for ${entry.email}`}
                    className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 bg-white text-xs font-bold text-[#1C3041] disabled:opacity-60"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {formatRoleLabel(r)}
                      </option>
                    ))}
                  </select>

                  {!isSelf && !entry.isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => revokeMemberAccess(entry.email)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#89043D] bg-[#89043D]/10 font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Revoke</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#E3DFFF]/40 border-b border-[#3D3A4B]/15 text-[11px] uppercase tracking-wider text-[#3D3A4B] font-bold">
                <th className="px-5 py-3">User &amp; Email</th>
                <th className="px-5 py-3">Organization</th>
                <th className="px-5 py-3">Binding Status</th>
                <th className="px-5 py-3">Role (Live Switch)</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3A4B]/10">
              {mergedUsers.map((entry) => {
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
                        {isSelf && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-[#E5E8B6] text-[#1C3041] text-[9px] font-bold uppercase">
                            YOU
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
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {formatRoleLabel(r)}
                          </option>
                        ))}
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
