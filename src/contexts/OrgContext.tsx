import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  BusinessDocument,
  Client,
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
} from '../types';
import {
  DEFAULT_NILTY_ORG,
  DEMO_CLIENTS,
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
  activeOrgId: string;
}

const DEMO_STORE_KEY = 'niltydesk_demo_store_v1';

function toIso(val: unknown, fallback = ''): string {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    const fn = (val as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') {
      return fn().toISOString();
    }
  }
  return fallback;
}

function getInitialDemoStore(): DemoTenantStore {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoTenantStore;
      if (parsed && parsed.orgs && parsed.activeOrgId && parsed.orgs[parsed.activeOrgId]) {
        return parsed;
      }
    }
  } catch {
    // fallback to default seed
  }
  return {
    activeOrgId: 'nilty_hq',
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
  clientId: string;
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

interface OrgContextValue {
  organizations: Organization[];
  activeOrg: Organization | null;
  currentMember: Member | null;
  members: Member[];
  tasks: TaskItem[];
  clients: Client[];
  documents: BusinessDocument[];
  timeLogs: TimeLog[];
  orgLoading: boolean;
  needsOnboarding: boolean;
  initializeNiltyWorkspace: () => Promise<void>;
  createTenantOrg: (input: CreateTenantOrgInput) => Promise<void>;
  joinOrgById: (orgId: string, designation?: string) => Promise<void>;
  switchOrg: (orgId: string) => void;
  updateCompanyProfile: (updates: Partial<CompanyProfile> & { name?: string }) => Promise<void>;
  addMember: (input: {
    name: string;
    email: string;
    role: MemberRole;
    designation: string;
  }) => Promise<void>;
  updateMemberRole: (uid: string, role: MemberRole) => Promise<void>;
  createTask: (input: CreateTaskInput) => Promise<void>;
  updateTask: (taskId: string, updates: Partial<TaskItem>) => Promise<void>;
  moveTaskStatus: (taskId: string, newStatus: TaskStatus) => Promise<boolean>;
  deleteTask: (taskId: string) => Promise<void>;
  createClient: (input: CreateClientInput) => Promise<string>;
  updateClient: (clientId: string, updates: Partial<Client>) => Promise<void>;
  recordClientPayment: (clientId: string, amount: number, note?: string) => Promise<void>;
  createDocument: (input: CreateDocumentInput) => Promise<BusinessDocument>;
  updateDocumentStatus: (docId: string, status: DocumentStatus) => Promise<void>;
  convertQuotationToInvoice: (quotationId: string) => Promise<BusinessDocument | null>;
  upsertHeartbeat: (incrementMinutes: number) => Promise<void>;
  setMemberOnlineStatus: (isOnline: boolean) => Promise<void>;
  resetDemoData: () => void;
}

const OrgContext = createContext<OrgContextValue | undefined>(undefined);

export const OrgProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isDemoMode } = useAuth();

  // Demo Store state
  const [demoStore, setDemoStore] = useState<DemoTenantStore>(getInitialDemoStore);

  // Firebase state
  const [fbOrgs, setFbOrgs] = useState<Organization[]>([]);
  const [fbActiveOrgId, setFbActiveOrgId] = useState<string | null>(null);
  const [fbActiveOrg, setFbActiveOrg] = useState<Organization | null>(null);
  const [fbMembers, setFbMembers] = useState<Member[]>([]);
  const [fbTasks, setFbTasks] = useState<TaskItem[]>([]);
  const [fbClients, setFbClients] = useState<Client[]>([]);
  const [fbDocuments, setFbDocuments] = useState<BusinessDocument[]>([]);
  const [fbTimeLogs, setFbTimeLogs] = useState<TimeLog[]>([]);
  const [fbLoading, setFbLoading] = useState<boolean>(false);

  // Persist demo store
  useEffect(() => {
    if (isDemoMode) {
      try {
        localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(demoStore));
      } catch {
        // ignore quota issues
      }
    }
  }, [demoStore, isDemoMode]);

  // Firebase: Resolve user's organization memberships
  useEffect(() => {
    if (isDemoMode || !db || !user) {
      setFbActiveOrgId(null);
      setFbActiveOrg(null);
      setFbOrgs([]);
      setFbMembers([]);
      setFbTasks([]);
      setFbClients([]);
      setFbDocuments([]);
      setFbTimeLogs([]);
      setFbLoading(false);
      return;
    }

    let cancelled = false;
    setFbLoading(true);

    async function loadUserOrg() {
      if (!db || !user) return;
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const data = userSnap.data();
          const orgIds: string[] = Array.isArray(data.orgIds)
            ? data.orgIds
            : data.defaultOrgId
              ? [data.defaultOrgId]
              : [];
          const defaultOrgId: string | undefined = data.defaultOrgId || orgIds[0];

          if (orgIds.length > 0) {
            const loadedOrgs: Organization[] = [];
            for (const oid of orgIds) {
              const oSnap = await getDoc(doc(db, 'organizations', oid));
              if (oSnap.exists()) {
                const oData = oSnap.data();
                loadedOrgs.push({
                  id: oSnap.id,
                  name: oData.name,
                  subdomain: oData.subdomain,
                  plan: oData.plan || 'pro',
                  companyProfile: oData.companyProfile,
                  createdAt: toIso(oData.createdAt),
                });
              }
            }
            if (!cancelled) {
              setFbOrgs(loadedOrgs);
              setFbActiveOrgId(defaultOrgId || loadedOrgs[0]?.id || null);
              setFbLoading(false);
              return;
            }
          }
        }

        // Check if nilty_hq exists and has member doc for user
        const niltyMemberRef = doc(db, 'organizations', 'nilty_hq', 'members', user.uid);
        const niltyMemberSnap = await getDoc(niltyMemberRef);
        if (niltyMemberSnap.exists()) {
          const niltyOrgSnap = await getDoc(doc(db, 'organizations', 'nilty_hq'));
          if (niltyOrgSnap.exists() && !cancelled) {
            const oData = niltyOrgSnap.data();
            setFbOrgs([
              {
                id: 'nilty_hq',
                name: oData.name,
                subdomain: oData.subdomain,
                plan: oData.plan || 'enterprise',
                companyProfile: oData.companyProfile,
              },
            ]);
            setFbActiveOrgId('nilty_hq');
            setFbLoading(false);
            return;
          }
        }

        if (!cancelled) {
          setFbActiveOrgId(null);
          setFbLoading(false);
        }
      } catch (err) {
        console.error('Error resolving user organization:', err);
        if (!cancelled) setFbLoading(false);
      }
    }

    loadUserOrg();
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, user]);

  // Firebase: Real-time subscriptions scoped strictly under /organizations/{orgId}/...
  useEffect(() => {
    if (isDemoMode || !db || !user || !fbActiveOrgId) return;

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
            isOnline: Boolean(data.isOnline),
            lastSeen: toIso(data.lastSeen, new Date().toISOString()),
          };
        });
        setFbMembers(list);
      }
    );

    const unsubTasks = onSnapshot(
      query(collection(db, 'organizations', orgId, 'tasks'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: TaskItem[] = snap.docs.map((d) => {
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
        });
        setFbTasks(list);
      }
    );

    const unsubClients = onSnapshot(
      query(collection(db, 'organizations', orgId, 'clients'), orderBy('updatedAt', 'desc')),
      (snap) => {
        const list: Client[] = snap.docs.map((d) => {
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
        });
        setFbClients(list);
      }
    );

    const unsubDocs = onSnapshot(
      query(collection(db, 'organizations', orgId, 'documents'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: BusinessDocument[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            docType: data.docType || 'QUOTATION',
            docNumber: data.docNumber || '',
            clientId: data.clientId || '',
            clientSnapshot: data.clientSnapshot,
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
        });
        setFbDocuments(list);
      }
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'organizations', orgId, 'time_logs'), orderBy('date', 'desc')),
      (snap) => {
        const list: TimeLog[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            uid: data.uid || '',
            userName: data.userName || 'Team Member',
            date: data.date || '',
            clockIn: toIso(data.clockIn, new Date().toISOString()),
            lastHeartbeat: toIso(data.lastHeartbeat, new Date().toISOString()),
            totalMinutes: Number(data.totalMinutes || 0),
          };
        });
        setFbTimeLogs(list);
      }
    );

    return () => {
      unsubOrg();
      unsubMembers();
      unsubTasks();
      unsubClients();
      unsubDocs();
      unsubLogs();
    };
  }, [isDemoMode, user, fbActiveOrgId]);

  const activeDemoBucket = demoStore.orgs[demoStore.activeOrgId];

  const organizations = useMemo(() => {
    if (isDemoMode) {
      return Object.values(demoStore.orgs).map((b) => b.org);
    }
    return fbOrgs;
  }, [isDemoMode, demoStore, fbOrgs]);

  const activeOrg = isDemoMode ? activeDemoBucket?.org || null : fbActiveOrg;
  const members = isDemoMode ? activeDemoBucket?.members || [] : fbMembers;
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
    if (isDemoMode) {
      return {
        uid: user.uid,
        name: user.displayName,
        email: user.email,
        role: 'CEO' as MemberRole,
        designation: 'Workspace Owner',
        isOnline: true,
        lastSeen: new Date().toISOString(),
      };
    }
    return null;
  }, [user, members, isDemoMode]);

  const orgLoading = !isDemoMode && fbLoading;
  const needsOnboarding = Boolean(user && !orgLoading && !activeOrg);

  const initializeNiltyWorkspace = useCallback(async () => {
    if (!user) return;
    if (isDemoMode) {
      setDemoStore((prev) => ({
        ...prev,
        activeOrgId: 'nilty_hq',
      }));
      return;
    }
    if (!db) return;

    const orgId = 'nilty_hq';
    const orgRef = doc(db, 'organizations', orgId);
    const existing = await getDoc(orgRef);

    if (!existing.exists()) {
      await setDoc(orgRef, {
        name: DEFAULT_NILTY_ORG.name,
        subdomain: DEFAULT_NILTY_ORG.subdomain,
        plan: DEFAULT_NILTY_ORG.plan,
        companyProfile: DEFAULT_NILTY_ORG.companyProfile,
        createdAt: serverTimestamp(),
      });
    }

    const memberData = {
      uid: user.uid,
      name: user.displayName,
      email: user.email,
      role: 'CEO' as MemberRole,
      designation: 'Founder & CEO',
      isOnline: true,
      lastSeen: serverTimestamp(),
    };

    await setDoc(doc(db, 'organizations', orgId, 'members', user.uid), memberData);
    await setDoc(
      doc(db, 'users', user.uid),
      {
        defaultOrgId: orgId,
        orgIds: [orgId],
        email: user.email,
        displayName: user.displayName,
      },
      { merge: true }
    );

    setFbOrgs([DEFAULT_NILTY_ORG]);
    setFbActiveOrgId(orgId);
  }, [user, isDemoMode]);

  const createTenantOrg = useCallback(
    async (input: CreateTenantOrgInput) => {
      if (!user) return;
      const cleanSub =
        input.subdomain
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, '')
          .slice(0, 24) || `org_${Date.now()}`;
      const orgId = isDemoMode ? `${cleanSub}_${Date.now().toString().slice(-4)}` : cleanSub;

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

      const ceoMember: Member = {
        uid: user.uid,
        name: user.displayName,
        email: user.email,
        role: 'CEO',
        designation: 'Founder & CEO',
        isOnline: true,
        lastSeen: new Date().toISOString(),
      };

      if (isDemoMode) {
        setDemoStore((prev) => ({
          activeOrgId: orgId,
          orgs: {
            ...prev.orgs,
            [orgId]: {
              org: newOrg,
              members: [ceoMember],
              tasks: [],
              clients: [],
              documents: [],
              timeLogs: [],
            },
          },
        }));
        return;
      }

      if (!db) return;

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

      await setDoc(doc(db, 'organizations', finalOrgId, 'members', user.uid), {
        ...ceoMember,
        lastSeen: serverTimestamp(),
      });

      const userSnap = await getDoc(doc(db, 'users', user.uid));
      const existingOrgIds: string[] = userSnap.exists()
        ? userSnap.data().orgIds || []
        : [];
      await setDoc(
        doc(db, 'users', user.uid),
        {
          defaultOrgId: finalOrgId,
          orgIds: Array.from(new Set([...existingOrgIds, finalOrgId])),
          email: user.email,
          displayName: user.displayName,
        },
        { merge: true }
      );

      setFbOrgs((prev) => [...prev, { ...newOrg, id: finalOrgId }]);
      setFbActiveOrgId(finalOrgId);
    },
    [user, isDemoMode]
  );

  const joinOrgById = useCallback(
    async (orgId: string, designation = 'Team Member') => {
      if (!user || !orgId.trim()) return;
      const cleanId = orgId.trim();

      if (isDemoMode) {
        if (demoStore.orgs[cleanId]) {
          setDemoStore((prev) => ({ ...prev, activeOrgId: cleanId }));
        }
        return;
      }

      if (!db) return;
      const orgSnap = await getDoc(doc(db, 'organizations', cleanId));
      if (!orgSnap.exists()) {
        throw new Error(`Workspace "${cleanId}" was not found.`);
      }

      await setDoc(
        doc(db, 'organizations', cleanId, 'members', user.uid),
        {
          uid: user.uid,
          name: user.displayName,
          email: user.email,
          role: 'MEMBER' as MemberRole,
          designation,
          isOnline: true,
          lastSeen: serverTimestamp(),
        },
        { merge: true }
      );

      const userSnap = await getDoc(doc(db, 'users', user.uid));
      const existingOrgIds: string[] = userSnap.exists()
        ? userSnap.data().orgIds || []
        : [];
      await setDoc(
        doc(db, 'users', user.uid),
        {
          defaultOrgId: cleanId,
          orgIds: Array.from(new Set([...existingOrgIds, cleanId])),
          email: user.email,
          displayName: user.displayName,
        },
        { merge: true }
      );

      const oData = orgSnap.data();
      setFbOrgs((prev) => {
        if (prev.some((o) => o.id === cleanId)) return prev;
        return [
          ...prev,
          {
            id: cleanId,
            name: oData.name,
            subdomain: oData.subdomain,
            plan: oData.plan || 'pro',
            companyProfile: oData.companyProfile,
          },
        ];
      });
      setFbActiveOrgId(cleanId);
    },
    [user, isDemoMode, demoStore.orgs]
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
    },
    [activeOrg, isDemoMode]
  );

  const addMember = useCallback(
    async (input: { name: string; email: string; role: MemberRole; designation: string }) => {
      if (!activeOrg) return;
      const uid = `mem_${input.email.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`;
      const newMember: Member = {
        uid,
        name: input.name.trim(),
        email: input.email.trim(),
        role: input.role,
        designation: input.designation.trim() || 'Team Member',
        isOnline: false,
        lastSeen: new Date().toISOString(),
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
                members: [...bucket.members, newMember],
              },
            },
          };
        });
        return;
      }

      if (!db) return;
      await setDoc(doc(db, 'organizations', activeOrg.id, 'members', uid), {
        ...newMember,
        lastSeen: serverTimestamp(),
      });
    },
    [activeOrg, isDemoMode]
  );

  const updateMemberRole = useCallback(
    async (uid: string, role: MemberRole) => {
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
                members: bucket.members.map((m) => (m.uid === uid ? { ...m, role } : m)),
              },
            },
          };
        });
        return;
      }
      if (!db) return;
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'members', uid), { role });
    },
    [activeOrg, isDemoMode]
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

      // Strict Assignee Lock: Only assigned members or CEO can update task status
      const isCEO = currentMember?.role === 'CEO';
      const isAssigned = task.assignedTo.includes(user.uid);
      if (!isCEO && !isAssigned) {
        return false;
      }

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
    [activeOrg, user, tasks, currentMember, isDemoMode]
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
      const ref = await addDoc(collection(db, 'organizations', activeOrg.id, 'clients'), {
        ...newClient,
        updatedAt: serverTimestamp(),
      });
      return ref.id;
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
      if (!activeOrg) {
        throw new Error('No active organization');
      }
      const client = clients.find((c) => c.id === input.clientId);
      if (!client) {
        throw new Error('Selected client not found');
      }

      const prefix =
        activeOrg.id === 'nilty_hq'
          ? 'NLT'
          : activeOrg.subdomain.slice(0, 3).toUpperCase() || 'ORG';
      const docNumber = generateDocNumber(
        input.docType,
        documents.map((d) => d.docNumber),
        prefix
      );

      const clientSnapshot = {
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
        clientId: client.id,
        clientSnapshot,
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
        clientId: newDoc.clientId,
        clientSnapshot: newDoc.clientSnapshot,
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

  const upsertHeartbeat = useCallback(
    async (incrementMinutes: number) => {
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
                      lastHeartbeat: nowIso,
                      totalMinutes: l.totalMinutes + incrementMinutes,
                    }
                  : l
              )
            : [
                {
                  id: logId,
                  uid: user.uid,
                  userName: user.displayName,
                  date: dateKey,
                  clockIn: nowIso,
                  lastHeartbeat: nowIso,
                  totalMinutes: incrementMinutes,
                },
                ...bucket.timeLogs,
              ];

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
          date: dateKey,
          clockIn: serverTimestamp(),
          lastHeartbeat: serverTimestamp(),
          totalMinutes: incrementMinutes,
        });
      } else if (incrementMinutes > 0) {
        await updateDoc(logRef, {
          lastHeartbeat: serverTimestamp(),
          totalMinutes: increment(incrementMinutes),
        });
      } else {
        await updateDoc(logRef, {
          lastHeartbeat: serverTimestamp(),
        });
      }

      await updateDoc(doc(db, 'organizations', activeOrg.id, 'members', user.uid), {
        isOnline: true,
        lastSeen: serverTimestamp(),
      });
    },
    [activeOrg, user, isDemoMode]
  );

  const setMemberOnlineStatus = useCallback(
    async (isOnline: boolean) => {
      if (!activeOrg || !user) return;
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
                members: bucket.members.map((m) =>
                  m.uid === user.uid
                    ? { ...m, isOnline, lastSeen: new Date().toISOString() }
                    : m
                ),
              },
            },
          };
        });
        return;
      }
      if (!db) return;
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'members', user.uid), {
        isOnline,
        lastSeen: serverTimestamp(),
      }).catch(() => {});
    },
    [activeOrg, user, isDemoMode]
  );

  const resetDemoData = useCallback(() => {
    if (!isDemoMode) return;
    localStorage.removeItem(DEMO_STORE_KEY);
    setDemoStore({
      activeOrgId: 'nilty_hq',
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
        tasks,
        clients,
        documents,
        timeLogs,
        orgLoading,
        needsOnboarding,
        initializeNiltyWorkspace,
        createTenantOrg,
        joinOrgById,
        switchOrg,
        updateCompanyProfile,
        addMember,
        updateMemberRole,
        createTask,
        updateTask,
        moveTaskStatus,
        deleteTask,
        createClient,
        updateClient,
        recordClientPayment,
        createDocument,
        updateDocumentStatus,
        convertQuotationToInvoice,
        upsertHeartbeat,
        setMemberOnlineStatus,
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
