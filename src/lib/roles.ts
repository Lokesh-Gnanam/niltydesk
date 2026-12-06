import { MemberRole } from '../types';

export const ALL_ROLES: MemberRole[] = [
  'CEO',
  'ADMIN',
  'HR_MANAGER',
  'MANAGER',
  'MEMBER',
];

export const ROLE_LABELS: Record<MemberRole, string> = {
  CEO: 'CEO',
  ADMIN: 'Admin',
  HR_MANAGER: 'HR Manager',
  MANAGER: 'Manager',
  MEMBER: 'Member',
};

export const ROLE_RANK: Record<MemberRole, number> = {
  CEO: 5,
  ADMIN: 4,
  HR_MANAGER: 3,
  MANAGER: 2,
  MEMBER: 1,
};

export function formatRoleLabel(role: MemberRole): string {
  return ROLE_LABELS[role] || role;
}

export function canRoleCreateTasks(role?: MemberRole | null): boolean {
  if (!role) return false;
  return role === 'CEO' || role === 'ADMIN' || role === 'HR_MANAGER' || role === 'MANAGER';
}

/**
 * Enforces task assignment hierarchy:
 * - CEO can assign tasks to everyone (CEO, Admin, HR Manager, Manager, Member)
 * - Admin can assign tasks to HR Manager, Manager, Member (and self)
 * - HR Manager can assign tasks to Manager, Member (and self)
 * - Manager can assign tasks to Member (and self)
 * - Member cannot create tasks
 */
export function canAssignTaskTo(
  creatorRole: MemberRole | undefined | null,
  targetRole: MemberRole,
  isSelf = false
): boolean {
  if (!creatorRole || creatorRole === 'MEMBER') return false;
  if (creatorRole === 'CEO') return true;
  if (isSelf) return true;
  return ROLE_RANK[targetRole] < ROLE_RANK[creatorRole];
}
