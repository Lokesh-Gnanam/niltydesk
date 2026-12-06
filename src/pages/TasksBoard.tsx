import React, { useMemo, useState } from 'react';
import { DragDropContext, Draggable, Droppable, DropResult } from '@hello-pangea/dnd';
import {
  Lock,
  Calendar,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldAlert,
  Search,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOrg } from '../contexts/OrgContext';
import { TaskItem, TaskPriority, TaskStatus } from '../types';
import { formatShortDate, getInitials } from '../lib/formatters';
import { canRoleCreateTasks, formatRoleLabel } from '../lib/roles';

interface TasksBoardProps {
  onOpenCreateTask: () => void;
}

const COLUMNS: Array<{ id: TaskStatus; title: string; subtitle: string }> = [
  { id: 'TODO', title: 'To Do', subtitle: 'Queued deliverables' },
  { id: 'IN_WORKING', title: 'In Working', subtitle: 'Active execution' },
  { id: 'COMPLETED', title: 'Completed', subtitle: 'Verified & done' },
];

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  HIGH: 'bg-[#89043D]/10 text-[#89043D] border-[#89043D]/25',
  MEDIUM: 'bg-[#E3DFFF] text-[#1C3041] border-[#3D3A4B]/15',
  LOW: 'bg-slate-100 text-[#3D3A4B] border-[#3D3A4B]/15',
};

export const TasksBoard: React.FC<TasksBoardProps> = ({ onOpenCreateTask }) => {
  const { user, binding } = useAuth();
  const { tasks, members, currentMember, moveTaskStatus, deleteTask } = useOrg();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterAssignee, setFilterAssignee] = useState<string>('ALL');
  const [lockNotice, setLockNotice] = useState<string | null>(null);

  const isCEO = currentMember?.role === 'CEO' || Boolean(binding?.isSuperAdmin);
  const canCreateTasks = canRoleCreateTasks(currentMember?.role) || isCEO;

  const canModifyTask = (task: TaskItem): boolean => {
    if (!user) return false;
    return isCEO || task.assignedTo.includes(user.uid);
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesSearch =
        !searchQuery.trim() ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesAssignee =
        filterAssignee === 'ALL' || t.assignedTo.includes(filterAssignee);
      return matchesSearch && matchesAssignee;
    });
  }, [tasks, searchQuery, filterAssignee]);

  const handleDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const task = tasks.find((t) => t.id === draggableId);
    if (!task) return;

    if (!canModifyTask(task)) {
      setLockNotice('Only assigned members or CEO can move this task.');
      window.setTimeout(() => setLockNotice(null), 3500);
      return;
    }

    const newStatus = destination.droppableId as TaskStatus;
    const ok = await moveTaskStatus(draggableId, newStatus);
    if (!ok) {
      setLockNotice('Permission denied: Only assigned members or CEO can move this task.');
      window.setTimeout(() => setLockNotice(null), 3500);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-[#3D3A4B]/15 p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 flex-1">
          <div className="relative w-full sm:min-w-[220px] sm:flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-[#3D3A4B]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs focus:outline-none focus:ring-2 focus:ring-[#89043D]/25"
            />
          </div>

          <select
            value={filterAssignee}
            onChange={(e) => setFilterAssignee(e.target.value)}
            aria-label="Filter tasks by assignee"
            className="w-full sm:w-auto px-3 py-2 rounded-xl border border-[#3D3A4B]/20 text-xs font-medium bg-white text-[#1C3041] focus:outline-none focus:ring-2 focus:ring-[#89043D]/25"
          >
            <option value="ALL">All Assignees</option>
            {members.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.name} ({formatRoleLabel(m.role)})
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E3DFFF]/60 text-[11px] font-medium text-[#1C3041]">
            <Lock className="w-3.5 h-3.5 text-[#89043D] shrink-0" />
            <span>
              Strict Lock: Move{' '}
              <strong>{isCEO ? 'all tasks (CEO)' : 'only tasks assigned to you'}</strong>
            </span>
          </div>
        </div>

        {canCreateTasks && (
          <button
            type="button"
            onClick={onOpenCreateTask}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#89043D] hover:bg-[#6f0331] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Assign Task</span>
          </button>
        )}
      </div>

      {lockNotice && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#89043D] text-white text-xs font-semibold shadow-md">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{lockNotice}</span>
        </div>
      )}

      {/* 3-Column Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            return (
              <div
                key={col.id}
                className="bg-white/75 backdrop-blur-md rounded-2xl border border-[#3D3A4B]/15 shadow-sm flex flex-col min-h-[160px] lg:min-h-[480px]"
              >
                <div className="px-4 py-3.5 border-b border-[#3D3A4B]/10 flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-sm text-[#3D3A4B]">
                      {col.title}
                    </h3>
                    <p className="text-[11px] text-[#3D3A4B]/65">{col.subtitle}</p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      col.id === 'COMPLETED'
                        ? 'bg-[#E5E8B6] text-[#1C3041]'
                        : 'bg-[#E3DFFF] text-[#1C3041]'
                    }`}
                  >
                    {colTasks.length}
                  </span>
                </div>

                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex-1 p-3 space-y-3 transition-colors rounded-b-2xl ${
                        snapshot.isDraggingOver ? 'bg-[#E3DFFF]/50' : ''
                      }`}
                    >
                      {colTasks.map((task, index) => {
                        const unlocked = canModifyTask(task);
                        const isCompleted = task.status === 'COMPLETED';

                        return (
                          <Draggable
                            key={task.id}
                            draggableId={task.id}
                            index={index}
                            isDragDisabled={!unlocked}
                          >
                            {(dragProvided, dragSnapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                className={`bg-white rounded-xl p-4 border transition-all ${
                                  dragSnapshot.isDragging
                                    ? 'shadow-xl border-[#89043D] rotate-1'
                                    : 'border-[#3D3A4B]/15 shadow-sm hover:border-[#1C3041]/40'
                                } ${
                                  !unlocked
                                    ? 'opacity-90 cursor-not-allowed'
                                    : 'cursor-grab active:cursor-grabbing'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-2.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${
                                        PRIORITY_STYLE[task.priority]
                                      }`}
                                    >
                                      {task.priority}
                                    </span>
                                    {isCompleted && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E5E8B6] text-[#1C3041] text-[10px] font-bold">
                                        <CheckCircle2 className="w-3 h-3" />
                                        Completed
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1">
                                    {!unlocked && (
                                      <span
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#89043D]/10 text-[#89043D] text-[10px] font-semibold"
                                        title="Only assigned members can update status"
                                      >
                                        <Lock className="w-3 h-3" />
                                        <span>Locked</span>
                                      </span>
                                    )}
                                    {canCreateTasks && (
                                      <button
                                        type="button"
                                        onClick={() => deleteTask(task.id)}
                                        className="p-1 rounded-md text-[#3D3A4B]/40 hover:text-[#89043D] hover:bg-[#89043D]/10 transition-colors"
                                        title="Delete task"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <h4 className="font-display font-bold text-sm text-[#1C3041] leading-snug mb-1.5">
                                  {task.title}
                                </h4>
                                {task.description && (
                                  <p className="text-xs text-[#3D3A4B]/75 line-clamp-2 mb-3 leading-relaxed">
                                    {task.description}
                                  </p>
                                )}

                                <div className="pt-2.5 border-t border-[#3D3A4B]/10 flex items-center justify-between gap-2">
                                  <div className="flex items-center -space-x-2">
                                    {task.assignedUsers.map((au) => (
                                      <div
                                        key={au.uid}
                                        title={au.name}
                                        className="w-7 h-7 rounded-full bg-[#1C3041] text-white border-2 border-white text-[10px] font-bold flex items-center justify-center"
                                      >
                                        {getInitials(au.name)}
                                      </div>
                                    ))}
                                  </div>

                                  <div className="flex items-center gap-1 text-[11px] font-medium text-[#3D3A4B]/75">
                                    <Calendar className="w-3 h-3" />
                                    <span>{formatShortDate(task.dueDate)}</span>
                                  </div>
                                </div>

                                {unlocked && (
                                  <div className="mt-2.5 pt-2.5 border-t border-[#3D3A4B]/10 lg:hidden flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-semibold text-[#3D3A4B]/70">
                                      Move Stage:
                                    </span>
                                    <select
                                      value={task.status}
                                      onChange={(e) =>
                                        moveTaskStatus(task.id, e.target.value as TaskStatus)
                                      }
                                      aria-label={`Change status for ${task.title}`}
                                      className="px-2 py-1 rounded-lg border border-[#3D3A4B]/20 bg-[#E3DFFF]/40 text-[11px] font-bold text-[#1C3041]"
                                    >
                                      <option value="TODO">To Do</option>
                                      <option value="IN_WORKING">In Working</option>
                                      <option value="COMPLETED">Completed</option>
                                    </select>
                                  </div>
                                )}

                                {isCompleted && task.completedAt && (
                                  <div className="mt-2 pt-2 border-t border-[#3D3A4B]/10 text-[10px] text-[#1C3041]/75 flex items-center justify-between">
                                    <span>Completed {formatShortDate(task.completedAt)}</span>
                                    {task.completedBy && (
                                      <span className="font-semibold">
                                        by{' '}
                                        {members.find((m) => m.uid === task.completedBy)
                                          ?.name || 'Assignee'}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}

                      {colTasks.length === 0 && (
                        <div className="h-32 rounded-xl border border-dashed border-[#3D3A4B]/20 flex items-center justify-center text-xs text-[#3D3A4B]/50">
                          No tasks in {col.title}
                        </div>
                      )}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
};
