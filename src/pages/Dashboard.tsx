import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  IndianRupee,
  AlertCircle,
  ArrowUpRight,
  Users,
  FileText,
  Kanban,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import {
  formatCurrency,
  formatMinutesToHours,
  formatShortDate,
  formatTimeOnly,
  getInitials,
  getTodayDateKey,
} from '../lib/formatters';
import { ALL_ROLES, formatRoleLabel } from '../lib/roles';
import { ActiveTab, MemberRole } from '../types';

interface DashboardProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { user, binding } = useAuth();
  const {
    activeOrg,
    members,
    tasks,
    clients,
    documents,
    timeLogs,
    currentMember,
    updateMemberRole,
    provisionTeamMember,
  } = useOrg();

  const [showQuickUser, setShowQuickUser] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newDesignation, setNewDesignation] = useState('');
  const [newRole, setNewRole] = useState<MemberRole>('MEMBER');
  const [creating, setCreating] = useState(false);
  const [roleToast, setRoleToast] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);

  const isCEO =
    currentMember?.role === 'CEO' ||
    Boolean(currentMember?.isSuperAdmin) ||
    Boolean(binding?.isSuperAdmin);

  const todayKey = getTodayDateKey();
  const totalInvoiced = clients.reduce((sum, c) => sum + c.totalInvoiced, 0);
  const totalCollected = clients.reduce((sum, c) => sum + c.totalPaid, 0);
  const totalOutstanding = clients.reduce((sum, c) => sum + c.balanceDue, 0);
  const totalQuoted = clients.reduce((sum, c) => sum + c.totalQuoted, 0);

  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length;
  const activeTasks = tasks.filter((t) => t.status !== 'COMPLETED').length;
  const onlineMembers = members.filter((m) => m.isOnline).length;
  const todayTeamMinutes = timeLogs
    .filter((l) => l.date === todayKey)
    .reduce((sum, l) => sum + l.totalMinutes, 0);

  const collectionRate =
    totalInvoiced > 0 ? Math.round((totalCollected / totalInvoiced) * 100) : 100;

  const handleDashboardRoleChange = async (email: string, nextRole: MemberRole) => {
    setRoleError(null);
    try {
      await updateMemberRole(email, nextRole);
      setRoleToast(`Updated ${email} to ${formatRoleLabel(nextRole)} — reflected live.`);
      window.setTimeout(() => setRoleToast(null), 3000);
    } catch (err) {
      setRoleError(err instanceof Error ? err.message : 'Failed to update role.');
    }
  };

  const handleQuickCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !newName.trim() || !activeOrg) return;
    setRoleError(null);
    setCreating(true);
    try {
      await provisionTeamMember({
        email: newEmail,
        password: newPassword || undefined,
        name: newName,
        designation: newDesignation || 'Team Member',
        orgId: activeOrg.id,
        role: newRole,
      });
      setRoleToast(
        newPassword
          ? `Created Firebase account for ${newEmail.trim().toLowerCase()} as ${formatRoleLabel(newRole)}!`
          : `Assigned ${formatRoleLabel(newRole)} to ${newEmail.trim().toLowerCase()}.`
      );
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewDesignation('');
      setNewRole('MEMBER');
      setShowQuickUser(false);
      window.setTimeout(() => setRoleToast(null), 4000);
    } catch (err) {
      setRoleError(
        err instanceof Error ? err.message.replace('Firebase: ', '') : 'Failed to create user.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Dark Prussian Navy Executive Hero Banner */}
      <div className="bg-[#1C3041] text-white rounded-2xl p-6 shadow-sm border border-[#1C3041] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-[#E3DFFF] text-[11px] font-semibold mb-3">
            <span>{activeOrg?.name}</span>
            <span>·</span>
            <span className="uppercase">{activeOrg?.plan} Plan</span>
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
            Agency Command Center
          </h2>
          <p className="text-sm text-white/75 mt-1 max-w-xl">
            {activeOrg?.companyProfile.tagline ||
              'Multi-tenant operations, delivery velocity, and cashflow visibility.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
          <div className="rounded-xl bg-white/10 backdrop-blur-md px-4 py-3 border border-white/10">
            <div className="text-[11px] text-[#E3DFFF]/80">Collected Revenue</div>
            <div className="font-display font-bold text-lg text-[#E5E8B6] mt-0.5">
              {formatCurrency(totalCollected)}
            </div>
            <div className="text-[10px] text-white/65 mt-0.5">
              {collectionRate}% collection rate
            </div>
          </div>
          <div className="rounded-xl bg-white/10 backdrop-blur-md px-4 py-3 border border-white/10">
            <div className="text-[11px] text-[#E3DFFF]/80">Balance Due</div>
            <div className="font-display font-bold text-lg text-white mt-0.5">
              {formatCurrency(totalOutstanding)}
            </div>
            <div className="text-[10px] text-[#E3DFFF]/80 mt-0.5">
              {clients.filter((c) => c.paymentStatus === 'ONGOING').length} ongoing ledgers
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#89043D] px-4 py-3 border border-white/10">
            <div className="text-[11px] text-white/85">Team Logged Today</div>
            <div className="font-display font-bold text-lg text-white mt-0.5">
              {formatMinutesToHours(todayTeamMinutes)}
            </div>
            <div className="text-[10px] text-white/80 mt-0.5">
              {onlineMembers}/{members.length} members online
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#3D3A4B]/15 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#3D3A4B]/75">Pipeline Quoted</span>
            <span className="w-8 h-8 rounded-xl bg-[#E3DFFF] text-[#1C3041] flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display font-bold text-2xl text-[#1C3041]">
            {formatCurrency(totalQuoted)}
          </div>
          <div className="text-xs text-[#3D3A4B]/70 mt-1">
            {documents.filter((d) => d.docType === 'QUOTATION').length} quotations issued
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#3D3A4B]/15 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#3D3A4B]/75">Total Invoiced</span>
            <span className="w-8 h-8 rounded-xl bg-[#E5E8B6] text-[#1C3041] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display font-bold text-2xl text-[#1C3041]">
            {formatCurrency(totalInvoiced)}
          </div>
          <div className="text-xs text-[#3D3A4B]/70 mt-1">
            {documents.filter((d) => d.docType === 'INVOICE').length} tax invoices generated
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#3D3A4B]/15 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#3D3A4B]/75">Active Tasks</span>
            <span className="w-8 h-8 rounded-xl bg-[#89043D]/10 text-[#89043D] flex items-center justify-center">
              <Kanban className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display font-bold text-2xl text-[#1C3041]">{activeTasks}</div>
          <div className="text-xs text-[#3D3A4B]/70 mt-1">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#E5E8B6] text-[#1C3041] font-semibold">
              {completedTasks} Completed
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#3D3A4B]/15 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#3D3A4B]/75">Team Attendance</span>
            <span className="w-8 h-8 rounded-xl bg-[#E3DFFF] text-[#1C3041] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display font-bold text-2xl text-[#1C3041]">
            {onlineMembers} / {members.length}
          </div>
          <div className="text-xs text-[#3D3A4B]/70 mt-1">Active right now via heartbeat</div>
        </div>
      </div>

      {/* Live Role & User Management Directly Inside the Dashboard */}
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#3D3A4B]/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E3DFFF] text-[#89043D] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-[#1C3041]">
                Live Role Management &amp; Team Directory
              </h3>
              <p className="text-xs text-[#3D3A4B]/70">
                {isCEO
                  ? 'Create Firebase users with Email + Password and switch roles live — changes reflect immediately.'
                  : 'Current workspace team hierarchy and live roles.'}
              </p>
            </div>
          </div>

          {isCEO && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowQuickUser((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{showQuickUser ? 'Close' : 'Create User (Firebase)'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('team')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C3041] hover:underline"
              >
                <span>Full Console</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {roleToast && (
          <div className="mx-5 mt-4 px-3.5 py-2.5 rounded-xl bg-[#E5E8B6] text-[#1C3041] text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{roleToast}</span>
          </div>
        )}
        {roleError && (
          <div className="mx-5 mt-4 px-3.5 py-2.5 rounded-xl bg-[#89043D]/10 border border-[#89043D]/30 text-[#89043D] text-xs font-semibold">
            {roleError}
          </div>
        )}

        {showQuickUser && isCEO && (
          <form
            onSubmit={handleQuickCreateUser}
            className="m-5 p-4 rounded-xl bg-[#E3DFFF]/30 border border-[#3D3A4B]/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Kabir Sharma"
                className="w-full px-2.5 py-2 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="kabir@nilty.tech"
                className="w-full px-2.5 py-2 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                Password * (min 6)
              </label>
              <input
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 chars"
                className="w-full px-2.5 py-2 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                Designation
              </label>
              <input
                type="text"
                value={newDesignation}
                onChange={(e) => setNewDesignation(e.target.value)}
                placeholder="HR Manager / Dev"
                className="w-full px-2.5 py-2 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#1C3041] mb-1">
                Assign Role
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as MemberRole)}
                className="w-full px-2.5 py-2 rounded-lg border border-[#3D3A4B]/20 text-xs bg-white font-semibold"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {formatRoleLabel(r)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={creating}
              className="py-2 px-3 rounded-lg bg-[#1C3041] hover:bg-[#89043D] text-white text-xs font-semibold transition-colors"
            >
              {creating ? 'Creating...' : 'Create & Assign'}
            </button>
          </form>
        )}

        <div className="divide-y divide-[#3D3A4B]/10">
          {members.map((member) => {
            const todayLog = timeLogs.find(
              (l) => l.uid === member.uid && l.date === todayKey
            );
            const isSelf = member.email.toLowerCase() === user?.email.toLowerCase();
            return (
              <div
                key={member.uid}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#E3DFFF]/20 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative">
                    <div className="w-9 h-9 rounded-full bg-[#1C3041] text-white text-xs font-bold flex items-center justify-center">
                      {getInitials(member.name)}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                        member.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1C3041] truncate">
                        {member.name}
                      </span>
                      {isSelf && (
                        <span className="px-1.5 py-0.5 rounded bg-[#E5E8B6] text-[#1C3041] text-[10px] font-bold">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#3D3A4B]/70 truncate">
                      {member.designation} · {member.email}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C3041]">
                      <Clock className="w-3.5 h-3.5 text-[#89043D]" />
                      <span>
                        {todayLog ? formatMinutesToHours(todayLog.totalMinutes) : '00h 00m'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#3D3A4B]/65 mt-0.5">
                      {todayLog ? `In ${formatTimeOnly(todayLog.firstLoginAt)}` : 'Not logged in'}
                    </div>
                  </div>

                  {isCEO ? (
                    <select
                      value={member.role}
                      disabled={isSelf}
                      onChange={(e) =>
                        handleDashboardRoleChange(member.email, e.target.value as MemberRole)
                      }
                      aria-label={`Role for ${member.name}`}
                      className="px-2.5 py-1.5 rounded-lg border border-[#3D3A4B]/20 bg-white text-xs font-bold text-[#1C3041] disabled:opacity-60"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {formatRoleLabel(r)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-[#E3DFFF] text-[#1C3041] text-xs font-bold">
                      {formatRoleLabel(member.role)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          {members.length === 0 && (
            <div className="p-6 text-center text-xs text-[#3D3A4B]/60">
              No team members provisioned in this organization yet.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Split: Recent Tasks & Client Receivables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#3D3A4B]/10 flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#1C3041]">
              Recent Task Activity
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#89043D] hover:underline"
            >
              <span>Open Board</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-4 space-y-2.5">
            {tasks.slice(0, 4).map((task) => (
              <div
                key={task.id}
                className="p-3 rounded-xl border border-[#3D3A4B]/10 bg-[#E3DFFF]/15 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#1C3041] truncate">
                    {task.title}
                  </div>
                  <div className="text-[11px] text-[#3D3A4B]/70 mt-0.5">
                    Due {formatShortDate(task.dueDate)} ·{' '}
                    {task.assignedUsers.map((u) => u.name.split(' ')[0]).join(', ')}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    task.status === 'COMPLETED'
                      ? 'bg-[#E5E8B6] text-[#1C3041]'
                      : task.status === 'IN_WORKING'
                        ? 'bg-[#E3DFFF] text-[#1C3041]'
                        : 'bg-[#89043D]/10 text-[#89043D]'
                  }`}
                >
                  {task.status === 'IN_WORKING' ? 'WORKING' : task.status}
                </span>
              </div>
            ))}
            {tasks.length === 0 && (
              <p className="text-xs text-[#3D3A4B]/60 text-center py-4">
                No tasks assigned yet.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#3D3A4B]/10 flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#1C3041]">
              Client Ledger Highlights
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('clients')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#89043D] hover:underline"
            >
              <span>View Ledger</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-4 space-y-2.5">
            {clients.slice(0, 4).map((client) => (
              <div
                key={client.id}
                className="p-3 rounded-xl border border-[#3D3A4B]/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#1C3041] truncate">
                    {client.companyName}
                  </div>
                  <div className="text-[11px] text-[#3D3A4B]/70">{client.clientName}</div>
                </div>
                <div className="text-right shrink-0">
                  {client.paymentStatus === 'SETTLED' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5E8B6] text-[#1C3041] text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      SETTLED
                    </span>
                  ) : (
                    <div>
                      <div className="text-xs font-bold text-[#89043D]">
                        {formatCurrency(client.balanceDue)} due
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#89043D]">
                        <AlertCircle className="w-2.5 h-2.5" />
                        ONGOING
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
