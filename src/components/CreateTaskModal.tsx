import React, { useState } from 'react';
import { X, Check, Calendar, Flag, Users, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import { TaskPriority } from '../types';
import { getInitials, getOffsetDateKey } from '../lib/formatters';
import { canAssignTaskTo, formatRoleLabel } from '../lib/roles';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({ open, onClose }) => {
  const { user } = useAuth();
  const { members, currentMember, createTask } = useOrg();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [dueDate, setDueDate] = useState(getOffsetDateKey(3));
  const [assignedTo, setAssignedTo] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const creatorRole = currentMember?.role;
  const assignableRoster =
    members.length > 0 ? members : currentMember ? [currentMember] : [];

  const toggleMember = (uid: string) => {
    setAssignedTo((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || assignedTo.length === 0) return;
    setSaving(true);
    try {
      await createTask({
        title,
        description,
        priority,
        dueDate,
        assignedTo,
      });
      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      setDueDate(getOffsetDateKey(3));
      setAssignedTo([]);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1C3041]/55 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-[#3D3A4B]/15 shadow-2xl">
        <div className="bg-[#1C3041] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base">Assign New Task</h2>
            <p className="text-xs text-[#E3DFFF]/75">
              {creatorRole === 'CEO'
                ? 'As CEO, you can assign tasks to Admins, HR Managers, Managers, and Members.'
                : `As ${creatorRole ? formatRoleLabel(creatorRole) : 'Lead'}, you can assign tasks to lower-tier team members.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship client portal authentication flow"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1C3041] mb-1.5">
              Description / Acceptance Criteria
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline key deliverables, links, or dependencies..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1C3041] mb-1.5">
                <Flag className="w-3.5 h-3.5 text-[#89043D]" />
                <span>Priority</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1C3041] mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#1C3041]" />
                <span>Due Date</span>
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#3D3A4B]/20 text-sm focus:outline-none focus:ring-2 focus:ring-[#89043D]/30"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center justify-between text-xs font-semibold text-[#1C3041] mb-2">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#1C3041]" />
                <span>Assign Team Members * (Multi-select)</span>
              </span>
              <span className="text-[11px] font-medium text-[#89043D]">
                {assignedTo.length} selected
              </span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
              {assignableRoster.map((m) => {
                const selected = assignedTo.includes(m.uid);
                const eligible = canAssignTaskTo(
                  creatorRole,
                  m.role,
                  m.uid === user?.uid
                );

                return (
                  <button
                    key={m.uid}
                    type="button"
                    disabled={!eligible}
                    onClick={() => eligible && toggleMember(m.uid)}
                    title={
                      eligible
                        ? `Assign to ${m.name}`
                        : `Your role (${creatorRole}) cannot assign tasks to ${formatRoleLabel(m.role)}`
                    }
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all ${
                      !eligible
                        ? 'bg-slate-50 border-[#3D3A4B]/10 opacity-55 cursor-not-allowed'
                        : selected
                          ? 'bg-[#E3DFFF]/70 border-[#1C3041] text-[#1C3041]'
                          : 'bg-white border-[#3D3A4B]/15 hover:bg-[#E3DFFF]/25'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-[#1C3041] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {getInitials(m.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{m.name}</div>
                        <div className="text-[10px] text-[#3D3A4B]/70 truncate">
                          {formatRoleLabel(m.role)} · {m.designation}
                        </div>
                      </div>
                    </div>
                    {!eligible ? (
                      <Lock className="w-3.5 h-3.5 text-[#3D3A4B]/50 shrink-0" />
                    ) : (
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#89043D] text-white'
                            : 'border border-[#3D3A4B]/30'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            {assignedTo.length === 0 && (
              <p className="text-[11px] text-[#89043D] mt-1">
                Select at least one eligible assignee to enforce Kanban status ownership.
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#3D3A4B]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs font-semibold text-[#3D3A4B] hover:bg-[#E3DFFF]/30"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim() || assignedTo.length === 0}
              className="px-4 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              {saving ? 'Assigning...' : 'Create & Assign Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
