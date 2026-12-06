export type OrgPlan = 'enterprise' | 'pro' | 'starter';
export type MemberRole = 'CEO' | 'ADMIN' | 'HR_MANAGER' | 'MANAGER' | 'MEMBER';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskStatus = 'TODO' | 'IN_WORKING' | 'COMPLETED';
export type PaymentStatus = 'ONGOING' | 'SETTLED';
export type DocumentType = 'QUOTATION' | 'INVOICE';
export type DocumentStatus = 'DRAFT' | 'SENT' | 'APPROVED' | 'PARTIAL' | 'PAID' | 'CONVERTED';
export type LogoSize = 'sm' | 'md' | 'lg';

export interface CompanyProfile {
  tagline: string;
  email: string;
  phone: string;
  address: string;
  gstin: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
  logoUrl?: string;
  logoSize?: LogoSize;
}

export interface Organization {
  id: string;
  name: string;
  subdomain: string;
  plan: OrgPlan;
  companyProfile: CompanyProfile;
  createdAt?: string;
}

export interface Member {
  uid: string;
  name: string;
  email: string;
  role: MemberRole;
  designation: string;
  isSuperAdmin?: boolean;
  isOnline: boolean;
  lastSeen: string; // ISO string
}

export interface UserDirectoryEntry {
  email: string; // lowercase doc key
  uid: string | null;
  orgId: string;
  name: string;
  designation: string;
  role: MemberRole;
  isSuperAdmin: boolean;
  status: 'INVITED' | 'ACTIVE';
  createdAt?: string;
  lastLoginAt?: string;
}

export interface TimeLogSession {
  loginTime: string;
  logoutTime?: string;
  durationMinutes?: number;
}

export interface TimeLog {
  id: string; // {uid}_{YYYY-MM-DD}
  uid: string;
  userName: string;
  userEmail: string;
  date: string; // YYYY-MM-DD
  firstLoginAt: string; // ISO string
  lastLoginAt: string; // ISO string
  lastHeartbeatAt: string; // ISO string
  totalMinutes: number;
  sessions: TimeLogSession[];
}

export interface AssignedUser {
  uid: string;
  name: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedTo: string[];
  assignedUsers: AssignedUser[];
  createdBy: string;
  dueDate: string;
  createdAt: string;
  completedAt: string | null;
  completedBy: string | null;
}

export interface Client {
  id: string;
  clientName: string;
  companyName: string;
  email: string;
  phone: string;
  gstin: string;
  address: string;
  paymentStatus: PaymentStatus;
  totalQuoted: number;
  totalInvoiced: number;
  totalPaid: number;
  balanceDue: number;
  notes: string;
  updatedAt: string;
}

export interface ClientSnapshot {
  clientName: string;
  companyName: string;
  email: string;
  phone: string;
  gstin: string;
  address: string;
}

export interface LineItem {
  id: string;
  description: string;
  details?: string;
  hsnSac?: string;
  unit?: string;
  qty: number;
  unitPrice: number;
  taxPercent: number;
  amount: number;
}

export interface BusinessDocument {
  id: string;
  docType: DocumentType;
  docNumber: string;
  customTitle?: string;
  taxLabel?: string;
  showBankDetails?: boolean;
  signatoryLabel?: string;
  clientId: string;
  clientSnapshot: ClientSnapshot;
  companyOverride?: Partial<CompanyProfile> & { name?: string };
  issueDate: string;
  dueDate: string;
  lineItems: LineItem[];
  subtotal: number;
  taxTotal: number;
  discount: number;
  grandTotal: number;
  status: DocumentStatus;
  notes: string;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
}

export type ActiveTab =
  | 'dashboard'
  | 'tasks'
  | 'attendance'
  | 'documents'
  | 'clients'
  | 'team'
  | 'settings';
