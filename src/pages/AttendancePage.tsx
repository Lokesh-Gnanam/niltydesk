import React, { useMemo, useState } from 'react';
import { Clock, UserPlus, Wifi, WifiOff, Shield, CheckCircle2 } from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import {
  formatMinutesToHours,
  formatShortDate,
  formatTimeOnly,
  getInitials,
  getOffsetDateKey,
  getTodayDateKey,
} from '../lib/formatters';
import { MemberRole } from '../types';

export const AttendancePage: React.FC = () => {
  const { members, timeLogs, currentMember, addMember, updateMemberRole, activeOrg } = useOrg();

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('');
  const [role, setRole] = useState<MemberRole>('MEMBER');
  const [saving, setSaving] = useState(false);

  const todayKey = getTodayDateKey();
  const weekKeys = useMemo(
    () => Array.from({ length: 7 }, (_, idx) => getOffsetDateKey(-idx)),
    []
  );

  const isCEO = currentMember?.role === 'CEO';
  const canManageTeam = isCEO || currentMember?.role === 'ADMIN';

  const memberStats = useMemo(() => {
    return members.map((m) => {
      const todayLog = timeLogs.find((l) => l.uid === m.uid && l.date === todayKey);
      const weeklyMinutes = timeLogs
        .filter((l) => l.uid === m.uid && weekKeys.includes(l.date))
        .reduce((sum, l) => sum + l.totalMinutes, 0);
      return {
        member: m,
        todayLog,
        todayMinutes: todayLog?.totalMinutes ?? 0,
        weeklyMinutes,
      };
    });
  }, [members, timeLogs, todayKey, weekKeys]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSaving(true);
    try {
      await addMember({ name, email, role, designation });
      setName('');
      setEmail('');
      setDesignation('');
      setRole('MEMBER');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-base text-[#1C3041]">
            Team Attendance &amp; Spark Heartbeat Ledger
          </h2>
          <p className="text-xs text-[#3D3A4B]/75 mt-0.5">
            Client-side 5-minute heartbeat tracking — zero server compute required. Org ID:{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#E3DFFF] text-[#1C3041] font-semibold">
              {activeOrg?.id}
            </code>
          </p>
        </div>

        {canManageTeam && (
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>{showAdd ? 'Close Form' : 'Add Team Member'}</span>
          </button>
        )}
      </div>

      {showAdd && canManageTeam && (
        <form
          onSubmit={handleAddMember}
          className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">Full Name *</label>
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
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">Work Email *</label>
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
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">Designation</label>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="Backend Engineer"
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as MemberRole)}
              className="w-full px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs bg-white"
            >
              <option value="MEMBER">MEMBER</option>
              <option value="ADMIN">ADMIN</option>
              {isCEO && <option value="CEO">CEO</option>}
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="py-2 px-4 rounded-xl bg-[#1C3041] hover:bg-[#132230] text-white text-xs font-semibold"
          >
            {saving ? 'Adding...' : 'Save Member'}
          </button>
        </form>
      )}

      {/* Daily & Weekly Hours Table */}
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#E3DFFF]/40 border-b border-[#3D3A4B]/15 text-[11px] uppercase tracking-wider text-[#3D3A4B] font-bold">
                <th className="px-5 py-3.5">Team Member</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Presence</th>
                <th className="px-5 py-3.5">Clock-In Today</th>
                <th className="px-5 py-3.5">Last Heartbeat</th>
                <th className="px-5 py-3.5">Today Logged</th>
                <th className="px-5 py-3.5">7-Day Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3A4B]/10 text-xs">
              {memberStats.map(({ member, todayLog, todayMinutes, weeklyMinutes }) => (
                <tr key={member.uid} className="hover:bg-[#E3DFFF]/15 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#1C3041] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(member.name)}
                      </div>
                      <div>
                        <div className="font-semibold text-[#1C3041]">{member.name}</div>
                        <div className="text-[11px] text-[#3D3A4B]/70">
                          {member.designation} · {member.email}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-3.5">
                    {isCEO ? (
                      <select
                        value={member.role}
                        onChange={(e) =>
                          updateMemberRole(member.uid, e.target.value as MemberRole)
                        }
                        aria-label={`Role for ${member.name}`}
                        className="px-2 py-1 rounded-lg border border-[#3D3A4B]/20 bg-white text-[11px] font-bold text-[#1C3041]"
                      >
                        <option value="CEO">CEO</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="MEMBER">MEMBER</option>
                      </select>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E3DFFF] text-[#1C3041] font-bold text-[11px]">
                        <Shield className="w-3 h-3 text-[#89043D]" />
                        {member.role}
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-3.5">
                    {member.isOnline ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E5E8B6] text-[#1C3041] font-semibold text-[11px]">
                        <Wifi className="w-3 h-3" />
                        Online
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-[#3D3A4B]/70 font-medium text-[11px]">
                        <WifiOff className="w-3 h-3" />
                        Offline
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-3.5 font-medium text-[#1C3041]">
                    {todayLog ? formatTimeOnly(todayLog.clockIn) : '—'}
                  </td>

                  <td className="px-5 py-3.5 text-[#3D3A4B]/80">
                    {todayLog
                      ? formatTimeOnly(todayLog.lastHeartbeat)
                      : `Seen ${formatShortDate(member.lastSeen)}`}
                  </td>

                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#1C3041]">
                      <Clock className="w-3.5 h-3.5 text-[#89043D]" />
                      {formatMinutesToHours(todayMinutes)}
                    </span>
                  </td>

                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E3DFFF]/60 text-[#1C3041] font-bold">
                      <CheckCircle2 className="w-3 h-3 text-[#1C3041]" />
                      {formatMinutesToHours(weeklyMinutes)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Time Logs History */}
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#3D3A4B]/10">
          <h3 className="font-display font-bold text-sm text-[#1C3041]">
            Recent Daily Time Logs
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#E3DFFF]/25 border-b border-[#3D3A4B]/10 text-[11px] uppercase text-[#3D3A4B]">
                <th className="px-5 py-2.5">Date</th>
                <th className="px-5 py-2.5">Employee</th>
                <th className="px-5 py-2.5">Clock In</th>
                <th className="px-5 py-2.5">Last Sync</th>
                <th className="px-5 py-2.5">Total Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3A4B]/10">
              {timeLogs.slice(0, 12).map((log) => (
                <tr key={log.id} className="hover:bg-[#E3DFFF]/10">
                  <td className="px-5 py-2.5 font-semibold text-[#1C3041]">{log.date}</td>
                  <td className="px-5 py-2.5">{log.userName}</td>
                  <td className="px-5 py-2.5">{formatTimeOnly(log.clockIn)}</td>
                  <td className="px-5 py-2.5">{formatTimeOnly(log.lastHeartbeat)}</td>
                  <td className="px-5 py-2.5 font-bold text-[#89043D]">
                    {formatMinutesToHours(log.totalMinutes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
