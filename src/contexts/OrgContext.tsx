import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createFirebaseAuthUserAsAdmin, db } from '../lib/firebase';
import {
  BusinessDocument,
  Client,
  ClientSnapshot,
  CompanyProfile,
  DocumentStatus,
  DocumentType,
  LineItem,
  Member,
  MemberRole,
  Organization,
  OrgPlan,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TimeLog,
  UserDirectoryEntry,
} from '../types';
import {
  DEFAULT_NILTY_ORG,
  DEMO_CLIENTS,
  DEMO_DIRECTORY,
  DEMO_DOCUMENTS,
  DEMO_MEMBERS,
  DEMO_TASKS,
  DEMO_TIME_LOGS,
} from '../lib/demoData';
import { generateDocNumber, getTodayDateKey } from '../lib/formatters';
import { useAuth } from './AuthContext';

interface DemoTenantStore {
  orgs: Record<
    string,
    {
      org: Organization;
      members: Member[];
      tasks: TaskItem[];
      clients: Client[];
      documents: BusinessDocument[];
      timeLogs: TimeLog[];
    }
  >;
  directory: UserDirectoryEntry[];
  activeOrgId: string;
}

const DEMO_STORE_KEY = 'niltydesk_demo_store_v2';

function toIso(val: unknown, fallback = ''): string {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object' && val !== null) {
    const maybeTs = val as { toDate?: () => Date; seconds?: number };
    if (typeof maybeTs.toDate === 'function') {
      try {
        return maybeTs.toDate().toISOString();
      } catch {
        return fallback;
      }
    }
    if (typeof maybeTs.seconds === 'number') {
      return new Date(maybeTs.seconds * 1000).toISOString();
    }
  }
  return fallback;
}

function getInitialDemoStore(): DemoTenantStore {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoTenantStore;
      if (
        parsed &&
        parsed.orgs &&
        parsed.activeOrgId &&
        parsed.orgs[parsed.activeOrgId] &&
        Array.isArray(parsed.directory)
      ) {
        return parsed;
      }
    }
  } catch {
    // fallback
  }
  return {
    activeOrgId: 'nilty_hq',
    directory: DEMO_DIRECTORY,
    orgs: {
      nilty_hq: {
        org: DEFAULT_NILTY_ORG,
        members: DEMO_MEMBERS,
        tasks: DEMO_TASKS,
        clients: DEMO_CLIENTS,
        documents: DEMO_DOCUMENTS,
        timeLogs: DEMO_TIME_LOGS,
      },
    },
  };
}

export interface CreateTaskInput {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  assignedTo: string[];
}

export interface CreateClientInput {
  clientName: string;
  companyName: string;
  email: string;
  phone: string;
  gstin: string;
  address: string;
  notes: string;
}

export interface CreateDocumentInput {
  docType: DocumentType;
  docNumber?: string;
  customTitle?: string;
  taxLabel?: string;
  showBankDetails?: boolean;
  signatoryLabel?: string;
  clientId: string;
  clientSnapshotOverride?: ClientSnapshot;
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
}

export interface CreateTenantOrgInput {
  name: string;
  subdomain: string;
  plan: OrgPlan;
  tagline?: string;
  email?: string;
}

export interface ProvisionMemberInput {
  email: string;
  password?: string;
  name: string;
  designation: string;
  orgId: string;
  role: MemberRole;
}

interface OrgContextValue {
  organizations: Organization[];
  activeOrg: Organization | null;
  currentMember: Member | null;
  members: Member[];
  directoryEntries: UserDirectoryEntry[];
  tasks: TaskItem[];
  clients: Client[];
  documents: BusinessDocument[];
  timeLogs: TimeLog[];
  orgLoading: boolean;
  createTenantOrg: (input: CreateTenantOrgInput) => Promise<string>;
  updateTenantOrg: (
    orgId: string,
    updates: { name?: string; subdomain?: string; plan?: OrgPlan }
  ) => Promise<void>;
  deleteTenantOrg: (orgId: string) => Promise<void>;
  switchOrg: (orgId: string) => void;
  updateCompanyProfile: (updates: Partial<CompanyProfile> & { name?: string }) => Promise<void>;
  provisionTeamMember: (input: ProvisionMemberInput) => Promise<void>;
  updateMemberRole: (email: string, role: MemberRole) => Promise<void>;
  revokeMemberAccess: (email: string) => Promise<void>;
  createTask: (input: CreateTaskInput) => Promise<void>;
  updateTask: (taskId: string, updates: Partial<TaskItem>) => Promise<void>;
  moveTaskStatus: (taskId: string, newStatus: TaskStatus) => Promise<boolean>;
  deleteTask: (taskId: string) => Promise<void>;
  createClient: (input: CreateClientInput) => Promise<string>;
  updateClient: (clientId: string, updates: Partial<Client>) => Promise<void>;
  deleteClient: (clientId: string) => Promise<void>;
  recordClientPayment: (clientId: string, amount: number, note?: string) => Promise<void>;
  createDocument: (input: CreateDocumentInput) => Promise<BusinessDocument>;
  updateDocument: (docId: string, updates: Partial<BusinessDocument>) => Promise<void>;
  updateDocumentStatus: (docId: string, status: DocumentStatus) => Promise<void>;
  convertQuotationToInvoice: (quotationId: string) => Promise<BusinessDocument | null>;
  recordLoginSession: () => Promise<void>;
  recordHeartbeatTick: () => Promise<void>;
  recordLogoutSession: () => Promise<void>;
  resetDemoData: () => void;
}

const OrgContext = createContext<OrgContextValue | undefined>(undefined);

export const OrgProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, binding, isDemoMode, syncActiveUserRole } = useAuth();

  const [demoStore, setDemoStore] = useState<DemoTenantStore>(getInitialDemoStore);

  const [fbOrgs, setFbOrgs] = useState<Organization[]>([]);
  const [fbActiveOrgId, setFbActiveOrgId] = useState<string | null>(null);
  const [fbActiveOrg, setFbActiveOrg] = useState<Organization | null>(null);
  const [fbMembers, setFbMembers] = useState<Member[]>([]);
  const [fbDirectory, setFbDirectory] = useState<UserDirectoryEntry[]>([]);
  const [fbTasks, setFbTasks] = useState<TaskItem[]>([]);
  const [fbClients, setFbClients] = useState<Client[]>([]);
  const [fbDocuments, setFbDocuments] = useState<BusinessDocument[]>([]);
  const [fbTimeLogs, setFbTimeLogs] = useState<TimeLog[]>([]);
  const [fbLoading, setFbLoading] = useState<boolean>(false);

  useEffect(() => {
    if (isDemoMode) {
      try {
        localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(demoStore));
      } catch {
        // ignore quota errors
      }
    }
  }, [demoStore, isDemoMode]);

  // Resolve available orgs in Firebase mode from verified binding
  useEffect(() => {
    if (isDemoMode || !db || !user || !binding) {
      setFbOrgs([]);
      setFbActiveOrgId(null);
      setFbActiveOrg(null);
      setFbMembers([]);
      setFbDirectory([]);
      setFbTasks([]);
      setFbClients([]);
      setFbDocuments([]);
      setFbTimeLogs([]);
      setFbLoading(false);
      return;
    }

    let cancelled = false;
    setFbLoading(true);

    async function loadOrgs() {
      if (!db || !binding) return;
      try {
        if (binding.isSuperAdmin || binding.role === 'CEO') {
          const snap = await getDocs(collection(db, 'organizations'));
          const all: Organization[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: data.name,
              subdomain: data.subdomain,
              plan: data.plan || 'pro',
              companyProfile: data.companyProfile,
              createdAt: toIso(data.createdAt),
            };
          });
          if (!cancelled) {
            setFbOrgs(all);
            const targetId = all.some((o) => o.id === binding.orgId)
              ? binding.orgId
              : all[0]?.id || binding.orgId;
            setFbActiveOrgId(targetId);
            const matched = all.find((o) => o.id === targetId) || null;
            if (matched) setFbActiveOrg(matched);
            setFbLoading(false);
          }
        } else {
          const oSnap = await getDoc(doc(db, 'organizations', binding.orgId));
          if (oSnap.exists() && !cancelled) {
            const data = oSnap.data();
            const orgObj: Organization = {
              id: oSnap.id,
              name: data.name,
              subdomain: data.subdomain,
              plan: data.plan || 'pro',
              companyProfile: data.companyProfile,
              createdAt: toIso(data.createdAt),
            };
            setFbOrgs([orgObj]);
            setFbActiveOrgId(binding.orgId);
            setFbActiveOrg(orgObj);
            setFbLoading(false);
          }
        }
      } catch (err) {
        console.error('Error loading organizations:', err);
        if (!cancelled) setFbLoading(false);
      }
    }

    loadOrgs();
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, user, binding]);

  // Real-time listeners scoped under /organizations/{orgId}/...
  useEffect(() => {
    if (isDemoMode || !db || !user || !binding || !fbActiveOrgId) return;

    const orgId = fbActiveOrgId;

    const unsubOrg = onSnapshot(doc(db, 'organizations', orgId), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setFbActiveOrg({
          id: snap.id,
          name: d.name,
          subdomain: d.subdomain,
          plan: d.plan || 'pro',
          companyProfile: d.companyProfile,
          createdAt: toIso(d.createdAt),
        });
      }
    });

    const unsubMembers = onSnapshot(
      collection(db, 'organizations', orgId, 'members'),
      (snap) => {
        const list: Member[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: data.uid || d.id,
            name: data.name || 'Team Member',
            email: data.email || '',
            role: data.role || 'MEMBER',
            designation: data.designation || 'Team Member',
            isSuperAdmin: Boolean(data.isSuperAdmin),
            isOnline: Boolean(data.isOnline),
            lastSeen: toIso(data.lastSeen, new Date().toISOString()),
          };
        });
        setFbMembers(list);
      }
    );

    const unsubTasks = onSnapshot(
      collection(db, 'organizations', orgId, 'tasks'),
      (snap) => {
        const list: TaskItem[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title || '',
              description: data.description || '',
              priority: data.priority || 'MEDIUM',
              status: data.status || 'TODO',
              assignedTo: Array.isArray(data.assignedTo) ? data.assignedTo : [],
              assignedUsers: Array.isArray(data.assignedUsers) ? data.assignedUsers : [],
              createdBy: data.createdBy || '',
              dueDate: data.dueDate || '',
              createdAt: toIso(data.createdAt, new Date().toISOString()),
              completedAt: data.completedAt ? toIso(data.completedAt) : null,
              completedBy: data.completedBy || null,
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setFbTasks(list);
      },
      (err) => console.error('Tasks listener error:', err)
    );

    const unsubClients = onSnapshot(
      collection(db, 'organizations', orgId, 'clients'),
      (snap) => {
        const list: Client[] = snap.docs
          .map((d) => {
            const data = d.data();
            const totalInvoiced = Number(data.totalInvoiced || 0);
            const totalPaid = Number(data.totalPaid || 0);
            const balanceDue = Math.max(0, totalInvoiced - totalPaid);
            return {
              id: d.id,
              clientName: data.clientName || '',
              companyName: data.companyName || '',
              email: data.email || '',
              phone: data.phone || '',
              gstin: data.gstin || '',
              address: data.address || '',
              paymentStatus: data.paymentStatus || (balanceDue <= 0 ? 'SETTLED' : 'ONGOING'),
              totalQuoted: Number(data.totalQuoted || 0),
              totalInvoiced,
              totalPaid,
              balanceDue,
              notes: data.notes || '',
              updatedAt: toIso(data.updatedAt, new Date().toISOString()),
            };
          })
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        setFbClients(list);
      },
      (err) => console.error('Clients listener error:', err)
    );

    const unsubDocs = onSnapshot(
      collection(db, 'organizations', orgId, 'documents'),
      (snap) => {
        const list: BusinessDocument[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              docType: data.docType || 'QUOTATION',
              docNumber: data.docNumber || '',
              customTitle: data.customTitle,
              taxLabel: data.taxLabel,
              showBankDetails: data.showBankDetails,
              signatoryLabel: data.signatoryLabel,
              clientId: data.clientId || '',
              clientSnapshot: data.clientSnapshot,
              companyOverride: data.companyOverride,
              issueDate: data.issueDate || '',
              dueDate: data.dueDate || '',
              lineItems: Array.isArray(data.lineItems) ? data.lineItems : [],
              subtotal: Number(data.subtotal || 0),
              taxTotal: Number(data.taxTotal || 0),
              discount: Number(data.discount || 0),
              grandTotal: Number(data.grandTotal || 0),
              status: data.status || 'DRAFT',
              notes: data.notes || '',
              createdAt: toIso(data.createdAt, new Date().toISOString()),
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setFbDocuments(list);
      },
      (err) => console.error('Documents listener error:', err)
    );

    const unsubLogs = onSnapshot(
      collection(db, 'organizations', orgId, 'time_logs'),
      (snap) => {
        const list: TimeLog[] = snap.docs
          .map((d) => {
            const data = d.data();
            const firstLogin = toIso(data.firstLoginAt || data.clockIn, new Date().toISOString());
            return {
              id: d.id,
              uid: data.uid || '',
              userName: data.userName || 'Team Member',
              userEmail: data.userEmail || '',
              date: data.date || '',
              firstLoginAt: firstLogin,
              lastLoginAt: toIso(data.lastLoginAt, firstLogin),
              lastHeartbeatAt: toIso(data.lastHeartbeatAt || data.lastHeartbeat, firstLogin),
              totalMinutes: Number(data.totalMinutes || 0),
              sessions: Array.isArray(data.sessions) ? data.sessions : [],
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date));
        setFbTimeLogs(list);
      },
      (err) => console.error('Time logs listener error:', err)
    );

    // Subscribe to /user_directory only for CEO / Super-Admin
    let unsubDir = () => {};
    if (binding.role === 'CEO' || binding.isSuperAdmin) {
      const dirQuery =
        binding.isSuperAdmin || binding.role === 'CEO'
          ? collection(db, 'user_directory')
          : query(collection(db, 'user_directory'), where('orgId', '==', orgId));
      unsubDir = onSnapshot(dirQuery, (snap) => {
        const entries: UserDirectoryEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            email: data.email || d.id,
            uid: data.uid || null,
            orgId: data.orgId || orgId,
            name: data.name || '',
            designation: data.designation || '',
            role: data.role || 'MEMBER',
            isSuperAdmin: Boolean(data.isSuperAdmin),
            status: data.status || (data.uid ? 'ACTIVE' : 'INVITED'),
            createdAt: toIso(data.createdAt),
            lastLoginAt: toIso(data.lastLoginAt),
          };
        });
        setFbDirectory(entries);
      });
    }

    return () => {
      unsubOrg();
      unsubMembers();
      unsubTasks();
      unsubClients();
      unsubDocs();
      unsubLogs();
      unsubDir();
    };
  }, [isDemoMode, user, binding, fbActiveOrgId]);

  const activeDemoBucket = demoStore.orgs[demoStore.activeOrgId];

  const organizations = useMemo(() => {
    if (isDemoMode) return Object.values(demoStore.orgs).map((b) => b.org);
    if (fbOrgs.length > 0) return fbOrgs;
    if (fbActiveOrg) return [fbActiveOrg];
    return [];
  }, [isDemoMode, demoStore, fbOrgs, fbActiveOrg]);

  const activeOrg = isDemoMode ? activeDemoBucket?.org || null : fbActiveOrg;
  const members = isDemoMode ? activeDemoBucket?.members || [] : fbMembers;
  const directoryEntries = useMemo(() => {
    if (isDemoMode) {
      if (binding?.isSuperAdmin) return demoStore.directory;
      return demoStore.directory.filter((d) => d.orgId === activeOrg?.id);
    }
    return fbDirectory;
  }, [isDemoMode, demoStore.directory, fbDirectory, binding?.isSuperAdmin, activeOrg?.id]);

  const tasks = isDemoMode ? activeDemoBucket?.tasks || [] : fbTasks;
  const clients = isDemoMode ? activeDemoBucket?.clients || [] : fbClients;
  const documents = isDemoMode ? activeDemoBucket?.documents || [] : fbDocuments;
  const timeLogs = isDemoMode ? activeDemoBucket?.timeLogs || [] : fbTimeLogs;

  const currentMember = useMemo(() => {
    if (!user) return null;
    const found = members.find(
      (m) => m.uid === user.uid || m.email.toLowerCase() === user.email.toLowerCase()
    );
    if (found) return found;
    if (binding) {
      return {
        uid: user.uid,
        name: binding.name,
        email: user.email,
        role: binding.role,
        designation: binding.designation,
        isSuperAdmin: binding.isSuperAdmin,
        isOnline: true,
        lastSeen: new Date().toISOString(),
      };
    }
    return null;
  }, [user, members, binding]);

  const orgLoading = !isDemoMode && fbLoading;

  const createTenantOrg = useCallback(
    async (input: CreateTenantOrgInput): Promise<string> => {
      if (
        !user ||
        (!binding?.isSuperAdmin &&
          binding?.role !== 'CEO' &&
          currentMember?.role !== 'CEO')
      ) {
        throw new Error('Only CEO can create and manage workspace organizations.');
      }
      const cleanSub =
        input.subdomain
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, '')
          .slice(0, 24) || `org_${Date.now()}`;
      const orgId = cleanSub;

      const newOrg: Organization = {
        id: orgId,
        name: input.name.trim(),
        subdomain: cleanSub,
        plan: input.plan,
        companyProfile: {
          tagline: input.tagline?.trim() || 'Modern Operations & Client Delivery',
          email: input.email?.trim() || user.email,
          phone: '',
          address: '',
          gstin: '',
          bankName: '',
          accountNumber: '',
          ifsc: '',
          upiId: '',
        },
        createdAt: new Date().toISOString(),
      };

      if (isDemoMode) {
        setDemoStore((prev) => ({
          ...prev,
          activeOrgId: orgId,
          orgs: {
            ...prev.orgs,
            [orgId]: {
              org: newOrg,
              members: [],
              tasks: [],
              clients: [],
              documents: [],
              timeLogs: [],
            },
          },
        }));
        return orgId;
      }

      if (!db) return orgId;
      const orgRef = doc(db, 'organizations', orgId);
      const exists = await getDoc(orgRef);
      const finalOrgId = exists.exists() ? `${orgId}_${Date.now().toString().slice(-4)}` : orgId;

      await setDoc(doc(db, 'organizations', finalOrgId), {
        name: newOrg.name,
        subdomain: newOrg.subdomain,
        plan: newOrg.plan,
        companyProfile: newOrg.companyProfile,
        createdAt: serverTimestamp(),
      });

      const createdOrg = { ...newOrg, id: finalOrgId };
      setFbOrgs((prev) => [...prev, createdOrg]);
      setFbActiveOrgId(finalOrgId);
      setFbActiveOrg(createdOrg);
      return finalOrgId;
    },
    [user, binding, currentMember, isDemoMode]
  );

  const updateTenantOrg = useCallback(
    async (
      orgId: string,
      updates: { name?: string; subdomain?: string; plan?: OrgPlan }
    ) => {
      if (
        !user ||
        (!binding?.isSuperAdmin &&
          binding?.role !== 'CEO' &&
          currentMember?.role !== 'CEO')
      ) {
        throw new Error('Only CEO can update workspace organizations.');
      }

      const cleanUpdates: Partial<Organization> = {};
      if (updates.name !== undefined) cleanUpdates.name = updates.name.trim();
      if (updates.subdomain !== undefined) {
        cleanUpdates.subdomain = updates.subdomain
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, '')
          .slice(0, 24);
      }
      if (updates.plan !== undefined) cleanUpdates.plan = updates.plan;

      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[orgId];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [orgId]: {
                ...bucket,
                org: { ...bucket.org, ...cleanUpdates },
              },
            },
          };
        });
        return;
      }

      if (!db) return;
      await updateDoc(doc(db, 'organizations', orgId), cleanUpdates);
      setFbOrgs((prev) =>
        prev.map((o) => (o.id === orgId ? { ...o, ...cleanUpdates } : o))
      );
      if (fbActiveOrg?.id === orgId) {
        setFbActiveOrg((prev) => (prev ? { ...prev, ...cleanUpdates } : prev));
      }
    },
    [user, binding, currentMember, isDemoMode, fbActiveOrg?.id]
  );

  const deleteTenantOrg = useCallback(
    async (orgId: string) => {
      if (
        !user ||
        (!binding?.isSuperAdmin &&
          binding?.role !== 'CEO' &&
          currentMember?.role !== 'CEO')
      ) {
        throw new Error('Only CEO can delete workspace organizations.');
      }
      if (organizations.length <= 1) {
        throw new Error('Cannot delete the only remaining organization.');
      }
      if (orgId === 'nilty_hq') {
        throw new Error('Primary headquarters workspace (nilty_hq) cannot be deleted.');
      }

      const fallbackOrg =
        organizations.find((o) => o.id === 'nilty_hq' && o.id !== orgId) ||
        organizations.find((o) => o.id !== orgId);

      if (isDemoMode) {
        setDemoStore((prev) => {
          const { [orgId]: _removed, ...restOrgs } = prev.orgs;
          const nextActiveId =
            prev.activeOrgId === orgId
              ? fallbackOrg?.id || Object.keys(restOrgs)[0] || 'nilty_hq'
              : prev.activeOrgId;
          return {
            ...prev,
            activeOrgId: nextActiveId,
            directory: prev.directory.filter(
              (d) => d.orgId !== orgId || d.isSuperAdmin
            ),
            orgs: restOrgs,
          };
        });
        return;
      }

      if (!db) return;

      // Clean up subcollections and non-super-admin directory entries belonging to this org
      const subcollections = [
        'members',
        'tasks',
        'clients',
        'documents',
        'time_logs',
      ] as const;

      const refsToDelete = [];
      for (const sub of subcollections) {
        const snap = await getDocs(collection(db, 'organizations', orgId, sub));
        for (const d of snap.docs) {
          refsToDelete.push(d.ref);
        }
      }

      const dirSnap = await getDocs(
        query(collection(db, 'user_directory'), where('orgId', '==', orgId))
      );
      for (const d of dirSnap.docs) {
        if (!d.data()?.isSuperAdmin) {
          refsToDelete.push(d.ref);
        }
      }

      // Commit deletions in batches of 400
      for (let i = 0; i < refsToDelete.length; i += 400) {
        const batch = writeBatch(db);
        for (const ref of refsToDelete.slice(i, i + 400)) {
          batch.delete(ref);
        }
        await batch.commit();
      }

      await deleteDoc(doc(db, 'organizations', orgId));

      setFbOrgs((prev) => prev.filter((o) => o.id !== orgId));
      if (fbActiveOrgId === orgId && fallbackOrg) {
        setFbActiveOrgId(fallbackOrg.id);
        setFbActiveOrg(fallbackOrg);
      }
    },
    [
      user,
      binding,
      currentMember,
      organizations,
      isDemoMode,
      fbActiveOrgId,
    ]
  );

  const switchOrg = useCallback(
    (orgId: string) => {
      if (isDemoMode) {
        if (demoStore.orgs[orgId]) {
          setDemoStore((prev) => ({ ...prev, activeOrgId: orgId }));
        }
      } else {
        setFbActiveOrgId(orgId);
      }
    },
    [isDemoMode, demoStore.orgs]
  );

  const updateCompanyProfile = useCallback(
    async (updates: Partial<CompanyProfile> & { name?: string }) => {
      if (!activeOrg) return;
      const { name, ...profileUpdates } = updates;
      const nextProfile = { ...activeOrg.companyProfile, ...profileUpdates };

      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                org: {
                  ...bucket.org,
                  name: name ?? bucket.org.name,
                  companyProfile: nextProfile,
                },
              },
            },
          };
        });
        return;
      }

      if (!db) return;
      await updateDoc(doc(db, 'organizations', activeOrg.id), {
        ...(name ? { name } : {}),
        companyProfile: nextProfile,
      });

      const updatedOrg: Organization = {
        ...activeOrg,
        name: name ?? activeOrg.name,
        companyProfile: nextProfile,
      };
      setFbActiveOrg(updatedOrg);
      setFbOrgs((prev) => prev.map((o) => (o.id === activeOrg.id ? updatedOrg : o)));
    },
    [activeOrg, isDemoMode]
  );

  const provisionTeamMember = useCallback(
    async (input: ProvisionMemberInput) => {
      if (!user || (!binding?.isSuperAdmin && currentMember?.role !== 'CEO')) {
        throw new Error('Only CEO / Head can assign roles and provision users.');
      }

      const cleanEmail = input.email.trim().toLowerCase();
      const targetOrgId = input.orgId || activeOrg?.id || 'nilty_hq';

      if (isDemoMode) {
        const existingDir = demoStore.directory.find((d) => d.email === cleanEmail);
        const uid =
          existingDir?.uid || `mem_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`;
        const entry: UserDirectoryEntry = {
          email: cleanEmail,
          uid,
          orgId: targetOrgId,
          name: input.name.trim(),
          designation: input.designation.trim() || 'Team Member',
          role: input.role,
          isSuperAdmin: existingDir?.isSuperAdmin || false,
          status: input.password ? 'ACTIVE' : existingDir?.status || 'INVITED',
          createdAt: new Date().toISOString(),
        };

        const memberObj: Member = {
          uid,
          name: entry.name,
          email: cleanEmail,
          role: input.role,
          designation: entry.designation,
          isSuperAdmin: entry.isSuperAdmin,
          isOnline: false,
          lastSeen: new Date().toISOString(),
        };

        setDemoStore((prev) => {
          const bucket = prev.orgs[targetOrgId];
          const nextDir = existingDir
            ? prev.directory.map((d) => (d.email === cleanEmail ? entry : d))
            : [...prev.directory, entry];

          if (!bucket) return { ...prev, directory: nextDir };

          const existsMem = bucket.members.some((m) => m.email.toLowerCase() === cleanEmail);
          const nextMembers = existsMem
            ? bucket.members.map((m) =>
                m.email.toLowerCase() === cleanEmail ? { ...m, ...memberObj } : m
              )
            : [...bucket.members, memberObj];

          return {
            ...prev,
            directory: nextDir,
            orgs: {
              ...prev.orgs,
              [targetOrgId]: {
                ...bucket,
                members: nextMembers,
              },
            },
          };
        });
        syncActiveUserRole(cleanEmail, input.role);
        return;
      }

      if (!db) return;
      const dirRef = doc(db, 'user_directory', cleanEmail);
      const existingSnap = await getDoc(dirRef);
      let boundUid: string | null = existingSnap.exists()
        ? existingSnap.data().uid || null
        : null;

      // If CEO entered a password, create the real Firebase Auth account right away
      if (!boundUid && input.password && input.password.trim().length >= 6) {
        boundUid = await createFirebaseAuthUserAsAdmin(
          cleanEmail,
          input.password.trim(),
          input.name.trim()
        );
      }

      await setDoc(
        dirRef,
        {
          email: cleanEmail,
          uid: boundUid,
          orgId: targetOrgId,
          name: input.name.trim(),
          designation: input.designation.trim() || 'Team Member',
          role: input.role,
          isSuperAdmin: existingSnap.exists() ? Boolean(existingSnap.data().isSuperAdmin) : false,
          status: boundUid ? 'ACTIVE' : 'INVITED',
          addedBy: user.uid,
          createdAt: existingSnap.exists()
            ? existingSnap.data().createdAt
            : serverTimestamp(),
        },
        { merge: true }
      );

      if (boundUid) {
        await setDoc(
          doc(db, 'organizations', targetOrgId, 'members', boundUid),
          {
            uid: boundUid,
            name: input.name.trim(),
            email: cleanEmail,
            role: input.role,
            designation: input.designation.trim() || 'Team Member',
            isSuperAdmin: existingSnap.exists()
              ? Boolean(existingSnap.data().isSuperAdmin)
              : false,
            isOnline: false,
            lastSeen: serverTimestamp(),
          },
          { merge: true }
        );
      }
      syncActiveUserRole(cleanEmail, input.role);
    },
    [user, binding, currentMember, activeOrg, isDemoMode, demoStore.directory, syncActiveUserRole]
  );

  const updateMemberRole = useCallback(
    async (email: string, role: MemberRole) => {
      const cleanEmail = email.trim().toLowerCase();
      if (isDemoMode) {
        setDemoStore((prev) => {
          const entry = prev.directory.find((d) => d.email === cleanEmail);
          const targetOrg = entry?.orgId || prev.activeOrgId;
          const bucket = prev.orgs[targetOrg];
          return {
            ...prev,
            directory: prev.directory.map((d) =>
              d.email === cleanEmail ? { ...d, role } : d
            ),
            orgs: bucket
              ? {
                  ...prev.orgs,
                  [targetOrg]: {
                    ...bucket,
                    members: bucket.members.map((m) =>
                      m.email.toLowerCase() === cleanEmail ? { ...m, role } : m
                    ),
                  },
                }
              : prev.orgs,
          };
        });
        syncActiveUserRole(cleanEmail, role);
        return;
      }

      if (!db) return;
      const dirRef = doc(db, 'user_directory', cleanEmail);
      const dirSnap = await getDoc(dirRef);
      if (!dirSnap.exists()) return;
      const data = dirSnap.data();
      await updateDoc(dirRef, { role });
      if (data.uid && data.orgId) {
        await updateDoc(doc(db, 'organizations', data.orgId, 'members', data.uid), {
          role,
        }).catch(() => {});
      }
      syncActiveUserRole(cleanEmail, role);
    },
    [isDemoMode, syncActiveUserRole]
  );

  const revokeMemberAccess = useCallback(
    async (email: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (isDemoMode) {
        setDemoStore((prev) => {
          const entry = prev.directory.find((d) => d.email === cleanEmail);
          const targetOrg = entry?.orgId || prev.activeOrgId;
          const bucket = prev.orgs[targetOrg];
          return {
            ...prev,
            directory: prev.directory.filter((d) => d.email !== cleanEmail),
            orgs: bucket
              ? {
                  ...prev.orgs,
                  [targetOrg]: {
                    ...bucket,
                    members: bucket.members.filter(
                      (m) => m.email.toLowerCase() !== cleanEmail
                    ),
                  },
                }
              : prev.orgs,
          };
        });
        return;
      }

      if (!db) return;
      const dirRef = doc(db, 'user_directory', cleanEmail);
      const dirSnap = await getDoc(dirRef);
      if (dirSnap.exists()) {
        const data = dirSnap.data();
        if (data.uid && data.orgId) {
          await deleteDoc(
            doc(db, 'organizations', data.orgId, 'members', data.uid)
          ).catch(() => {});
        }
        await deleteDoc(dirRef);
      }
    },
    [isDemoMode]
  );

  const createTask = useCallback(
    async (input: CreateTaskInput) => {
      if (!activeOrg || !user) return;
      const assignedUsers = input.assignedTo.map((uid) => {
        const m = members.find((mem) => mem.uid === uid);
        return { uid, name: m?.name || 'Member' };
      });

      const newTask: TaskItem = {
        id: `task_${Date.now()}`,
        title: input.title.trim(),
        description: input.description.trim(),
        priority: input.priority,
        status: 'TODO',
        assignedTo: input.assignedTo,
        assignedUsers,
        createdBy: user.uid,
        dueDate: input.dueDate,
        createdAt: new Date().toISOString(),
        completedAt: null,
        completedBy: null,
      };

      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                tasks: [newTask, ...bucket.tasks],
              },
            },
          };
        });
        return;
      }

      if (!db) return;
      await addDoc(collection(db, 'organizations', activeOrg.id, 'tasks'), {
        title: newTask.title,
        description: newTask.description,
        priority: newTask.priority,
        status: newTask.status,
        assignedTo: newTask.assignedTo,
        assignedUsers: newTask.assignedUsers,
        createdBy: newTask.createdBy,
        dueDate: newTask.dueDate,
        createdAt: serverTimestamp(),
        completedAt: null,
        completedBy: null,
      });
    },
    [activeOrg, user, members, isDemoMode]
  );

  const updateTask = useCallback(
    async (taskId: string, updates: Partial<TaskItem>) => {
      if (!activeOrg) return;
      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                tasks: bucket.tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t)),
              },
            },
          };
        });
        return;
      }
      if (!db) return;
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'tasks', taskId), updates);
    },
    [activeOrg, isDemoMode]
  );

  const moveTaskStatus = useCallback(
    async (taskId: string, newStatus: TaskStatus): Promise<boolean> => {
      if (!activeOrg || !user) return false;
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return false;

      const isCEO = currentMember?.role === 'CEO' || binding?.isSuperAdmin;
      const isAssigned = task.assignedTo.includes(user.uid);
      if (!isCEO && !isAssigned) return false;

      const isCompleting = newStatus === 'COMPLETED';
      const completedAtIso = isCompleting ? new Date().toISOString() : null;
      const completedByUid = isCompleting ? user.uid : null;

      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                tasks: bucket.tasks.map((t) =>
                  t.id === taskId
                    ? {
                        ...t,
                        status: newStatus,
                        completedAt: completedAtIso,
                        completedBy: completedByUid,
                      }
                    : t
                ),
              },
            },
          };
        });
        return true;
      }

      if (!db) return false;
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'tasks', taskId), {
        status: newStatus,
        completedAt: isCompleting ? serverTimestamp() : null,
        completedBy: completedByUid,
      });
      return true;
    },
    [activeOrg, user, tasks, currentMember, binding, isDemoMode]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!activeOrg) return;
      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                tasks: bucket.tasks.filter((t) => t.id !== taskId),
              },
            },
          };
        });
        return;
      }
      if (!db) return;
      await deleteDoc(doc(db, 'organizations', activeOrg.id, 'tasks', taskId));
    },
    [activeOrg, isDemoMode]
  );

  const createClient = useCallback(
    async (input: CreateClientInput): Promise<string> => {
      if (!activeOrg) return '';
      const id = `cli_${Date.now()}`;
      const newClient: Client = {
        id,
        clientName: input.clientName.trim(),
        companyName: input.companyName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        gstin: input.gstin.trim().toUpperCase(),
        address: input.address.trim(),
        paymentStatus: 'SETTLED',
        totalQuoted: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        balanceDue: 0,
        notes: input.notes.trim(),
        updatedAt: new Date().toISOString(),
      };

      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                clients: [newClient, ...bucket.clients],
              },
            },
          };
        });
        return id;
      }

      if (!db) return '';
      const { id: _omitId, ...firestoreClient } = newClient;
      const ref = await addDoc(collection(db, 'organizations', activeOrg.id, 'clients'), {
        ...firestoreClient,
        updatedAt: serverTimestamp(),
      });
      return ref.id;
    },
    [activeOrg, isDemoMode]
  );

  const deleteClient = useCallback(
    async (clientId: string) => {
      if (!activeOrg) return;
      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                clients: bucket.clients.filter((c) => c.id !== clientId),
              },
            },
          };
        });
        return;
      }
      if (!db) return;
      await deleteDoc(doc(db, 'organizations', activeOrg.id, 'clients', clientId));
    },
    [activeOrg, isDemoMode]
  );

  const updateClient = useCallback(
    async (clientId: string, updates: Partial<Client>) => {
      if (!activeOrg) return;
      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                clients: bucket.clients.map((c) =>
                  c.id === clientId
                    ? { ...c, ...updates, updatedAt: new Date().toISOString() }
                    : c
                ),
              },
            },
          };
        });
        return;
      }
      if (!db) return;
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'clients', clientId), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    },
    [activeOrg, isDemoMode]
  );

  const recordClientPayment = useCallback(
    async (clientId: string, amount: number, note?: string) => {
      if (!activeOrg || amount <= 0) return;
      const client = clients.find((c) => c.id === clientId);
      if (!client) return;

      const nextPaid = client.totalPaid + amount;
      const nextBalance = Math.max(0, client.totalInvoiced - nextPaid);
      const nextStatus = nextBalance <= 0 ? 'SETTLED' : 'ONGOING';
      const updatedNotes = note?.trim()
        ? `${client.notes ? `${client.notes}\n` : ''}[${getTodayDateKey()}] Payment ₹${amount.toLocaleString('en-IN')}: ${note.trim()}`
        : client.notes;

      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                clients: bucket.clients.map((c) =>
                  c.id === clientId
                    ? {
                        ...c,
                        totalPaid: nextPaid,
                        balanceDue: nextBalance,
                        paymentStatus: nextStatus,
                        notes: updatedNotes,
                        updatedAt: new Date().toISOString(),
                      }
                    : c
                ),
              },
            },
          };
        });
        return;
      }

      if (!db) return;
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'clients', clientId), {
        totalPaid: nextPaid,
        balanceDue: nextBalance,
        paymentStatus: nextStatus,
        notes: updatedNotes,
        updatedAt: serverTimestamp(),
      });
    },
    [activeOrg, clients, isDemoMode]
  );

  const createDocument = useCallback(
    async (input: CreateDocumentInput): Promise<BusinessDocument> => {
      if (!activeOrg) throw new Error('No active organization');
      const client = clients.find((c) => c.id === input.clientId);
      if (!client) throw new Error('Selected client not found');

      const prefix =
        activeOrg.id === 'nilty_hq'
          ? 'NLT'
          : activeOrg.subdomain.slice(0, 3).toUpperCase() || 'ORG';
      const docNumber =
        input.docNumber?.trim() ||
        generateDocNumber(
          input.docType,
          documents.map((d) => d.docNumber),
          prefix
        );

      const clientSnapshot = input.clientSnapshotOverride || {
        clientName: client.clientName,
        companyName: client.companyName,
        email: client.email,
        phone: client.phone,
        gstin: client.gstin,
        address: client.address,
      };

      const newDoc: BusinessDocument = {
        id: `doc_${Date.now()}`,
        docType: input.docType,
        docNumber,
        customTitle: input.customTitle,
        taxLabel: input.taxLabel,
        showBankDetails: input.showBankDetails,
        signatoryLabel: input.signatoryLabel,
        clientId: client.id,
        clientSnapshot,
        companyOverride: input.companyOverride,
        issueDate: input.issueDate,
        dueDate: input.dueDate,
        lineItems: input.lineItems,
        subtotal: input.subtotal,
        taxTotal: input.taxTotal,
        discount: input.discount,
        grandTotal: input.grandTotal,
        status: input.status,
        notes: input.notes,
        createdAt: new Date().toISOString(),
      };

      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          const updatedClients = bucket.clients.map((c) => {
            if (c.id !== client.id) return c;
            if (input.docType === 'QUOTATION') {
              return {
                ...c,
                totalQuoted: c.totalQuoted + input.grandTotal,
                updatedAt: new Date().toISOString(),
              };
            }
            const nextInvoiced = c.totalInvoiced + input.grandTotal;
            const nextBalance = Math.max(0, nextInvoiced - c.totalPaid);
            return {
              ...c,
              totalInvoiced: nextInvoiced,
              balanceDue: nextBalance,
              paymentStatus: nextBalance <= 0 ? ('SETTLED' as const) : ('ONGOING' as const),
              updatedAt: new Date().toISOString(),
            };
          });

          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                documents: [newDoc, ...bucket.documents],
                clients: updatedClients,
              },
            },
          };
        });
        return newDoc;
      }

      if (!db) return newDoc;
      const docRef = await addDoc(collection(db, 'organizations', activeOrg.id, 'documents'), {
        docType: newDoc.docType,
        docNumber: newDoc.docNumber,
        ...(newDoc.customTitle ? { customTitle: newDoc.customTitle } : {}),
        ...(newDoc.taxLabel ? { taxLabel: newDoc.taxLabel } : {}),
        ...(newDoc.showBankDetails !== undefined ? { showBankDetails: newDoc.showBankDetails } : {}),
        ...(newDoc.signatoryLabel ? { signatoryLabel: newDoc.signatoryLabel } : {}),
        clientId: newDoc.clientId,
        clientSnapshot: newDoc.clientSnapshot,
        ...(newDoc.companyOverride ? { companyOverride: newDoc.companyOverride } : {}),
        issueDate: newDoc.issueDate,
        dueDate: newDoc.dueDate,
        lineItems: newDoc.lineItems,
        subtotal: newDoc.subtotal,
        taxTotal: newDoc.taxTotal,
        discount: newDoc.discount,
        grandTotal: newDoc.grandTotal,
        status: newDoc.status,
        notes: newDoc.notes,
        createdAt: serverTimestamp(),
      });

      const clientRef = doc(db, 'organizations', activeOrg.id, 'clients', client.id);
      if (input.docType === 'QUOTATION') {
        await updateDoc(clientRef, {
          totalQuoted: client.totalQuoted + input.grandTotal,
          updatedAt: serverTimestamp(),
        });
      } else {
        const nextInvoiced = client.totalInvoiced + input.grandTotal;
        const nextBalance = Math.max(0, nextInvoiced - client.totalPaid);
        await updateDoc(clientRef, {
          totalInvoiced: nextInvoiced,
          balanceDue: nextBalance,
          paymentStatus: nextBalance <= 0 ? 'SETTLED' : 'ONGOING',
          updatedAt: serverTimestamp(),
        });
      }

      return { ...newDoc, id: docRef.id };
    },
    [activeOrg, clients, documents, isDemoMode]
  );

  const updateDocument = useCallback(
    async (docId: string, updates: Partial<BusinessDocument>) => {
      if (!activeOrg) return;
      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                documents: bucket.documents.map((d) =>
                  d.id === docId ? { ...d, ...updates } : d
                ),
              },
            },
          };
        });
        return;
      }
      if (!db) return;
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'documents', docId), updates);
    },
    [activeOrg, isDemoMode]
  );

  const updateDocumentStatus = useCallback(
    async (docId: string, status: DocumentStatus) => {
      if (!activeOrg) return;
      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;
          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                documents: bucket.documents.map((d) =>
                  d.id === docId ? { ...d, status } : d
                ),
              },
            },
          };
        });
        return;
      }
      if (!db) return;
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'documents', docId), { status });
    },
    [activeOrg, isDemoMode]
  );

  const convertQuotationToInvoice = useCallback(
    async (quotationId: string): Promise<BusinessDocument | null> => {
      if (!activeOrg) return null;
      const quotation = documents.find((d) => d.id === quotationId);
      if (!quotation || quotation.docType !== 'QUOTATION' || quotation.status === 'CONVERTED') {
        return null;
      }

      const prefix =
        activeOrg.id === 'nilty_hq'
          ? 'NLT'
          : activeOrg.subdomain.slice(0, 3).toUpperCase() || 'ORG';
      const invNumber = generateDocNumber(
        'INVOICE',
        documents.map((d) => d.docNumber),
        prefix
      );

      const todayStr = getTodayDateKey();
      const due = new Date();
      due.setDate(due.getDate() + 14);
      const dueStr = due.toISOString().split('T')[0];

      const newInvoice: BusinessDocument = {
        id: `doc_${Date.now()}`,
        docType: 'INVOICE',
        docNumber: invNumber,
        clientId: quotation.clientId,
        clientSnapshot: quotation.clientSnapshot,
        issueDate: todayStr,
        dueDate: dueStr,
        lineItems: quotation.lineItems.map((li) => ({ ...li })),
        subtotal: quotation.subtotal,
        taxTotal: quotation.taxTotal,
        discount: quotation.discount,
        grandTotal: quotation.grandTotal,
        status: 'SENT',
        notes: `Converted from Quotation ${quotation.docNumber}. ${quotation.notes}`.trim(),
        createdAt: new Date().toISOString(),
      };

      const linkedClient = clients.find((c) => c.id === quotation.clientId);

      if (isDemoMode) {
        setDemoStore((prev) => {
          const bucket = prev.orgs[activeOrg.id];
          if (!bucket) return prev;

          const updatedDocs = bucket.documents.map((d) =>
            d.id === quotationId ? { ...d, status: 'CONVERTED' as const } : d
          );

          const updatedClients = bucket.clients.map((c) => {
            if (c.id !== quotation.clientId) return c;
            const nextInvoiced = c.totalInvoiced + newInvoice.grandTotal;
            const nextBalance = Math.max(0, nextInvoiced - c.totalPaid);
            return {
              ...c,
              totalInvoiced: nextInvoiced,
              balanceDue: nextBalance,
              paymentStatus: nextBalance <= 0 ? ('SETTLED' as const) : ('ONGOING' as const),
              updatedAt: new Date().toISOString(),
            };
          });

          return {
            ...prev,
            orgs: {
              ...prev.orgs,
              [activeOrg.id]: {
                ...bucket,
                documents: [newInvoice, ...updatedDocs],
                clients: updatedClients,
              },
            },
          };
        });
        return newInvoice;
      }

      if (!db) return null;
      const invRef = await addDoc(collection(db, 'organizations', activeOrg.id, 'documents'), {
        docType: newInvoice.docType,
        docNumber: newInvoice.docNumber,
        clientId: newInvoice.clientId,
        clientSnapshot: newInvoice.clientSnapshot,
        issueDate: newInvoice.issueDate,
        dueDate: newInvoice.dueDate,
        lineItems: newInvoice.lineItems,
        subtotal: newInvoice.subtotal,
        taxTotal: newInvoice.taxTotal,
        discount: newInvoice.discount,
        grandTotal: newInvoice.grandTotal,
        status: newInvoice.status,
        notes: newInvoice.notes,
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'organizations', activeOrg.id, 'documents', quotationId), {
        status: 'CONVERTED',
      });

      if (linkedClient) {
        const nextInvoiced = linkedClient.totalInvoiced + newInvoice.grandTotal;
        const nextBalance = Math.max(0, nextInvoiced - linkedClient.totalPaid);
        await updateDoc(doc(db, 'organizations', activeOrg.id, 'clients', linkedClient.id), {
          totalInvoiced: nextInvoiced,
          balanceDue: nextBalance,
          paymentStatus: nextBalance <= 0 ? 'SETTLED' : 'ONGOING',
          updatedAt: serverTimestamp(),
        });
      }

      return { ...newInvoice, id: invRef.id };
    },
    [activeOrg, documents, clients, isDemoMode]
  );

  // Session Start / Resume: /organizations/{orgId}/time_logs/{uid}_{YYYY-MM-DD}
  const recordLoginSession = useCallback(async () => {
    if (!activeOrg || !user) return;
    const dateKey = getTodayDateKey();
    const logId = `${user.uid}_${dateKey}`;
    const nowIso = new Date().toISOString();

    if (isDemoMode) {
      setDemoStore((prev) => {
        const bucket = prev.orgs[activeOrg.id];
        if (!bucket) return prev;
        const existing = bucket.timeLogs.find((l) => l.id === logId);
        let nextLogs: TimeLog[];
        if (!existing) {
          nextLogs = [
            {
              id: logId,
              uid: user.uid,
              userName: user.displayName,
              userEmail: user.email,
              date: dateKey,
              firstLoginAt: nowIso,
              lastLoginAt: nowIso,
              lastHeartbeatAt: nowIso,
              totalMinutes: 0,
              sessions: [{ loginTime: nowIso }],
            },
            ...bucket.timeLogs,
          ];
        } else {
          const lastSess = existing.sessions[existing.sessions.length - 1];
          const shouldAppend = !lastSess || Boolean(lastSess.logoutTime);
          nextLogs = bucket.timeLogs.map((l) =>
            l.id === logId
              ? {
                  ...l,
                  lastLoginAt: nowIso,
                  lastHeartbeatAt: nowIso,
                  sessions: shouldAppend
                    ? [...l.sessions, { loginTime: nowIso }]
                    : l.sessions,
                }
              : l
          );
        }

        const nextMembers = bucket.members.map((m) =>
          m.uid === user.uid ? { ...m, isOnline: true, lastSeen: nowIso } : m
        );

        return {
          ...prev,
          orgs: {
            ...prev.orgs,
            [activeOrg.id]: {
              ...bucket,
              timeLogs: nextLogs,
              members: nextMembers,
            },
          },
        };
      });
      return;
    }

    if (!db) return;
    const logRef = doc(db, 'organizations', activeOrg.id, 'time_logs', logId);
    const snap = await getDoc(logRef);
    if (!snap.exists()) {
      await setDoc(logRef, {
        uid: user.uid,
        userName: user.displayName,
        userEmail: user.email,
        date: dateKey,
        firstLoginAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
        lastHeartbeatAt: serverTimestamp(),
        totalMinutes: 0,
        sessions: [{ loginTime: nowIso }],
      });
    } else {
      const data = snap.data();
      const sessions = Array.isArray(data.sessions) ? [...data.sessions] : [];
      const lastSess = sessions[sessions.length - 1];
      if (!lastSess || lastSess.logoutTime) {
        sessions.push({ loginTime: nowIso });
      }
      await updateDoc(logRef, {
        lastLoginAt: serverTimestamp(),
        lastHeartbeatAt: serverTimestamp(),
        sessions,
      });
    }

    await updateDoc(doc(db, 'organizations', activeOrg.id, 'members', user.uid), {
      isOnline: true,
      lastSeen: serverTimestamp(),
    }).catch(() => {});
  }, [activeOrg, user, isDemoMode]);

  // 5-Minute Heartbeat Increment
  const recordHeartbeatTick = useCallback(async () => {
    if (!activeOrg || !user) return;
    const dateKey = getTodayDateKey();
    const logId = `${user.uid}_${dateKey}`;
    const nowIso = new Date().toISOString();

    if (isDemoMode) {
      setDemoStore((prev) => {
        const bucket = prev.orgs[activeOrg.id];
        if (!bucket) return prev;
        const existing = bucket.timeLogs.find((l) => l.id === logId);
        const nextLogs = existing
          ? bucket.timeLogs.map((l) =>
              l.id === logId
                ? {
                    ...l,
                    lastHeartbeatAt: nowIso,
                    totalMinutes: l.totalMinutes + 5,
                  }
                : l
            )
          : [
              {
                id: logId,
                uid: user.uid,
                userName: user.displayName,
                userEmail: user.email,
                date: dateKey,
                firstLoginAt: nowIso,
                lastLoginAt: nowIso,
                lastHeartbeatAt: nowIso,
                totalMinutes: 5,
                sessions: [{ loginTime: nowIso }],
              },
              ...bucket.timeLogs,
            ];

        return {
          ...prev,
          orgs: {
            ...prev.orgs,
            [activeOrg.id]: {
              ...bucket,
              timeLogs: nextLogs,
              members: bucket.members.map((m) =>
                m.uid === user.uid ? { ...m, isOnline: true, lastSeen: nowIso } : m
              ),
            },
          },
        };
      });
      return;
    }

    if (!db) return;
    const logRef = doc(db, 'organizations', activeOrg.id, 'time_logs', logId);
    await updateDoc(logRef, {
      lastHeartbeatAt: serverTimestamp(),
      totalMinutes: increment(5),
    });

    await updateDoc(doc(db, 'organizations', activeOrg.id, 'members', user.uid), {
      isOnline: true,
      lastSeen: serverTimestamp(),
    }).catch(() => {});
  }, [activeOrg, user, isDemoMode]);

  // Stamp logoutTime & session duration on explicit Sign Out
  const recordLogoutSession = useCallback(async () => {
    if (!activeOrg || !user) return;
    const dateKey = getTodayDateKey();
    const logId = `${user.uid}_${dateKey}`;
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    if (isDemoMode) {
      setDemoStore((prev) => {
        const bucket = prev.orgs[activeOrg.id];
        if (!bucket) return prev;
        return {
          ...prev,
          orgs: {
            ...prev.orgs,
            [activeOrg.id]: {
              ...bucket,
              timeLogs: bucket.timeLogs.map((l) => {
                if (l.id !== logId) return l;
                const sessions = [...l.sessions];
                let extraMins = 0;
                if (sessions.length > 0 && !sessions[sessions.length - 1].logoutTime) {
                  const loginMs = new Date(sessions[sessions.length - 1].loginTime).getTime();
                  const sessDur = Math.max(0, Math.round((nowMs - loginMs) / 60000));
                  const lastHbMs = new Date(l.lastHeartbeatAt || l.lastLoginAt).getTime();
                  extraMins = Math.min(240, Math.max(0, Math.floor((nowMs - lastHbMs) / 60000)));
                  sessions[sessions.length - 1] = {
                    ...sessions[sessions.length - 1],
                    logoutTime: nowIso,
                    durationMinutes: sessDur,
                  };
                }
                return {
                  ...l,
                  lastHeartbeatAt: nowIso,
                  totalMinutes: l.totalMinutes + extraMins,
                  sessions,
                };
              }),
              members: bucket.members.map((m) =>
                m.uid === user.uid ? { ...m, isOnline: false, lastSeen: nowIso } : m
              ),
            },
          },
        };
      });
      return;
    }

    if (!db) return;
    const logRef = doc(db, 'organizations', activeOrg.id, 'time_logs', logId);
    const snap = await getDoc(logRef);
    if (snap.exists()) {
      const data = snap.data();
      const sessions = Array.isArray(data.sessions) ? [...data.sessions] : [];
      let extraMins = 0;
      if (sessions.length > 0 && !sessions[sessions.length - 1].logoutTime) {
        const loginMs = new Date(sessions[sessions.length - 1].loginTime).getTime();
        const sessDur = Math.max(0, Math.round((nowMs - loginMs) / 60000));
        const lastHbIso = toIso(data.lastHeartbeatAt || data.lastLoginAt, nowIso);
        const lastHbMs = new Date(lastHbIso).getTime();
        extraMins = Math.min(240, Math.max(0, Math.floor((nowMs - lastHbMs) / 60000)));
        sessions[sessions.length - 1] = {
          ...sessions[sessions.length - 1],
          logoutTime: nowIso,
          durationMinutes: sessDur,
        };
      }
      await updateDoc(logRef, {
        lastHeartbeatAt: serverTimestamp(),
        ...(extraMins > 0 ? { totalMinutes: increment(extraMins) } : {}),
        sessions,
      });
    }

    await updateDoc(doc(db, 'organizations', activeOrg.id, 'members', user.uid), {
      isOnline: false,
      lastSeen: serverTimestamp(),
    }).catch(() => {});
  }, [activeOrg, user, isDemoMode]);

  const resetDemoData = useCallback(() => {
    if (!isDemoMode) return;
    localStorage.removeItem(DEMO_STORE_KEY);
    setDemoStore({
      activeOrgId: 'nilty_hq',
      directory: DEMO_DIRECTORY,
      orgs: {
        nilty_hq: {
          org: DEFAULT_NILTY_ORG,
          members: DEMO_MEMBERS,
          tasks: DEMO_TASKS,
          clients: DEMO_CLIENTS,
          documents: DEMO_DOCUMENTS,
          timeLogs: DEMO_TIME_LOGS,
        },
      },
    });
  }, [isDemoMode]);

  return (
    <OrgContext.Provider
      value={{
        organizations,
        activeOrg,
        currentMember,
        members,
        directoryEntries,
        tasks,
        clients,
        documents,
        timeLogs,
        orgLoading,
        createTenantOrg,
        updateTenantOrg,
        deleteTenantOrg,
        switchOrg,
        updateCompanyProfile,
        provisionTeamMember,
        updateMemberRole,
        revokeMemberAccess,
        createTask,
        updateTask,
        moveTaskStatus,
        deleteTask,
        createClient,
        updateClient,
        deleteClient,
        recordClientPayment,
        createDocument,
        updateDocument,
        updateDocumentStatus,
        convertQuotationToInvoice,
        recordLoginSession,
        recordHeartbeatTick,
        recordLogoutSession,
        resetDemoData,
      }}
    >
      {children}
    </OrgContext.Provider>
  );
};

export function useOrg(): OrgContextValue {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error('useOrg must be used within OrgProvider');
  return ctx;
}
