import React, { useMemo, useState } from 'react';
import { Clock, Calendar, Wifi, WifiOff, Shield, CheckCircle2 } from 'lucide-react';
import { useOrg } from '../contexts/OrgContext';
import {
  formatMinutesToHours,
  formatShortDate,
  formatTimeOnly,
  getInitials,
  getTodayDateKey,
} from '../lib/formatters';
import { formatRoleLabel } from '../lib/roles';

export const AttendanceLogs: React.FC = () => {
  const { members, timeLogs, activeOrg } = useOrg();

  const todayKey = getTodayDateKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [selectedMonth, setSelectedMonth] = useState<string>(todayKey.slice(0, 7));

  const memberStats = useMemo(() => {
    return members.map((m) => {
      const dayLog = timeLogs.find((l) => l.uid === m.uid && l.date === selectedDate);
      const monthlyMinutes = timeLogs
        .filter((l) => l.uid === m.uid && l.date.startsWith(selectedMonth))
        .reduce((sum, l) => sum + l.totalMinutes, 0);
      const totalAllTimeMinutes = timeLogs
        .filter((l) => l.uid === m.uid)
        .reduce((sum, l) => sum + l.totalMinutes, 0);

      return {
        member: m,
        dayLog,
        dayMinutes: dayLog?.totalMinutes ?? 0,
        monthlyMinutes,
        totalAllTimeMinutes,
      };
    });
  }, [members, timeLogs, selectedDate, selectedMonth]);

  const filteredLogs = useMemo(() => {
    return timeLogs.filter(
      (l) => l.date === selectedDate || l.date.startsWith(selectedMonth)
    );
  }, [timeLogs, selectedDate, selectedMonth]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-base text-[#1C3041]">
            Attendance &amp; Login Hours Monitor
          </h2>
          <p className="text-xs text-[#3D3A4B]/75 mt-0.5">
            Every login session is logged automatically with 5-minute heartbeat increments and
            logout duration calculation for <strong>{activeOrg?.name}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#1C3041]">
            <Calendar className="w-4 h-4 text-[#89043D]" />
            <span>Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                if (e.target.value) setSelectedMonth(e.target.value.slice(0, 7));
              }}
              className="px-3 py-1.5 rounded-xl border border-[#3D3A4B]/20 text-xs font-medium bg-white"
            />
          </label>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#1C3041]">
            <span>Month:</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#3D3A4B]/20 text-xs font-medium bg-white"
            />
          </label>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#E3DFFF]/40 border-b border-[#3D3A4B]/15 text-[11px] uppercase tracking-wider text-[#3D3A4B] font-bold">
                <th className="px-5 py-3.5">Team Member</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Online Status</th>
                <th className="px-5 py-3.5">First Login ({selectedDate})</th>
                <th className="px-5 py-3.5">Last Active</th>
                <th className="px-5 py-3.5">Logged ({selectedDate})</th>
                <th className="px-5 py-3.5">Month ({selectedMonth})</th>
                <th className="px-5 py-3.5">Total Login Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3A4B]/10 text-xs">
              {memberStats.map(
                ({ member, dayLog, dayMinutes, monthlyMinutes, totalAllTimeMinutes }) => (
                  <tr key={member.uid} className="hover:bg-[#E3DFFF]/15 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-9 h-9 rounded-full bg-[#1C3041] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(member.name)}
                          </div>
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                              member.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                          />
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
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E3DFFF] text-[#1C3041] font-bold text-[11px]">
                        <Shield className="w-3 h-3 text-[#89043D]" />
                        {formatRoleLabel(member.role)}
                      </span>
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
                      {dayLog ? formatTimeOnly(dayLog.firstLoginAt) : '—'}
                    </td>

                    <td className="px-5 py-3.5 text-[#3D3A4B]/80">
                      {dayLog
                        ? formatTimeOnly(dayLog.lastHeartbeatAt)
                        : `Seen ${formatShortDate(member.lastSeen)}`}
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#1C3041]">
                        <Clock className="w-3.5 h-3.5 text-[#89043D]" />
                        {formatMinutesToHours(dayMinutes)}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E3DFFF]/60 text-[#1C3041] font-bold">
                        <CheckCircle2 className="w-3 h-3 text-[#1C3041]" />
                        {formatMinutesToHours(monthlyMinutes)}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 font-bold text-[#89043D]">
                      {formatMinutesToHours(totalAllTimeMinutes)}
                    </td>
                  </tr>
                )
              )}
              {memberStats.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-xs text-[#3D3A4B]/60">
                    No members found in this organization.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#3D3A4B]/10 flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-[#1C3041]">
            Login &amp; Session Audit Log ({selectedMonth})
          </h3>
          <span className="text-[11px] text-[#3D3A4B]/70">
            {filteredLogs.length} daily records
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#E3DFFF]/25 border-b border-[#3D3A4B]/10 text-[11px] uppercase text-[#3D3A4B]">
                <th className="px-5 py-2.5">Date</th>
                <th className="px-5 py-2.5">Employee</th>
                <th className="px-5 py-2.5">First Login</th>
                <th className="px-5 py-2.5">Last Heartbeat</th>
                <th className="px-5 py-2.5">Every Login Session (Login → Logout)</th>
                <th className="px-5 py-2.5">Total Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3A4B]/10">
              {filteredLogs.slice(0, 30).map((log) => (
                <tr key={log.id} className="hover:bg-[#E3DFFF]/10">
                  <td className="px-5 py-2.5 font-semibold text-[#1C3041]">{log.date}</td>
                  <td className="px-5 py-2.5">
                    <div className="font-medium text-[#1C3041]">{log.userName}</div>
                    <div className="text-[10px] text-[#3D3A4B]/65">{log.userEmail}</div>
                  </td>
                  <td className="px-5 py-2.5">{formatTimeOnly(log.firstLoginAt)}</td>
                  <td className="px-5 py-2.5">{formatTimeOnly(log.lastHeartbeatAt)}</td>
                  <td className="px-5 py-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {log.sessions.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded bg-[#E3DFFF]/50 text-[#1C3041] text-[10px] font-medium"
                        >
                          {formatTimeOnly(s.loginTime)} →{' '}
                          {s.logoutTime ? formatTimeOnly(s.logoutTime) : 'Active'}
                          {typeof s.durationMinutes === 'number'
                            ? ` (${s.durationMinutes}m)`
                            : ''}
                        </span>
                      ))}
                      {log.sessions.length === 0 && (
                        <span className="text-[#3D3A4B]/50">—</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-2.5 font-bold text-[#89043D]">
                    {formatMinutesToHours(log.totalMinutes)}
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-xs text-[#3D3A4B]/60">
                    No attendance logs recorded for {selectedMonth}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
