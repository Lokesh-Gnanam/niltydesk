import React from 'react';
import {
  CheckCircle2,
  Clock,
  IndianRupee,
  AlertCircle,
  ArrowUpRight,
  Users,
  FileText,
  Kanban,
} from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import {
  formatCurrency,
  formatMinutesToHours,
  formatShortDate,
  formatTimeOnly,
  getInitials,
  getTodayDateKey,
} from '../lib/formatters';
import { formatRoleLabel } from '../lib/roles';
import { ActiveTab } from '../types';

interface DashboardProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { activeOrg, members, tasks, clients, documents, timeLogs } = useOrg();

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

  return (
    <div className="space-y-6">
      {/* Dark Prussian Navy Executive Hero Banner */}
      <div className="bg-[#1C3041] text-white rounded-2xl p-6 shadow-sm border border-[#1C3041] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-[#E3DFFF] text-[11px] font-semibold mb-3">
            <span>{activeOrg?.name || 'Nilty Technologies'}</span>
            <span>·</span>
            <span className="uppercase">{activeOrg?.plan || 'enterprise'} Plan</span>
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

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#3D3A4B]/10 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-base text-[#1C3041]">
                CEO Attendance &amp; Active Hours
              </h3>
              <p className="text-xs text-[#3D3A4B]/70">
                First login, last heartbeat &amp; today&apos;s hours ({todayKey})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#89043D] hover:underline"
            >
              <span>Full Attendance Logs</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#3D3A4B]/10">
            {members.map((member) => {
              const todayLog = timeLogs.find(
                (l) => l.uid === member.uid && l.date === todayKey
              );
              return (
                <div
                  key={member.uid}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#E3DFFF]/20 transition-colors"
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
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E3DFFF] text-[#1C3041]">
                          {formatRoleLabel(member.role)}
                        </span>
                      </div>
                      <div className="text-xs text-[#3D3A4B]/70 truncate">
                        {member.designation}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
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

        {/* Recent Tasks & Client Receivables */}
        <div className="lg:col-span-5 space-y-6">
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
              {clients.slice(0, 3).map((client) => (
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
              {clients.length === 0 && (
                <p className="text-xs text-[#3D3A4B]/60 text-center py-4">
                  No clients added yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
