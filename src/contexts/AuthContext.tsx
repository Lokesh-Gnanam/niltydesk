import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  HEAD_ADMIN_EMAIL,
  isFirebaseConfigured,
  RAW_HEAD_ADMIN_EMAIL,
} from '../lib/firebase';
import { MemberRole, UserDirectoryEntry, UserProfile } from '../types';
import { DEFAULT_NILTY_ORG, DEMO_DIRECTORY, DEMO_MEMBERS } from '../lib/demoData';

export interface AuthorizedBinding {
  orgId: string;
  role: MemberRole;
  isSuperAdmin: boolean;
  name: string;
  designation: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  binding: AuthorizedBinding | null;
  loading: boolean;
  isDemoMode: boolean;
  authError: string | null;
  clearError: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  registerBeforeSignOut: (cb: () => Promise<void>) => () => void;
  switchDemoUser: (uid: string) => void;
  syncActiveUserRole: (email: string, role: MemberRole) => void;
  testUnauthorizedDemoVisitor: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_USER_STORAGE_KEY = 'niltydesk_demo_user_uid_v2';
const DEMO_STORE_KEY = 'niltydesk_demo_store_v2';

const ACCESS_DENIED_MESSAGE =
  'Access Denied: Your account has not been assigned a role by the administrator.';

function getDemoDirectoryFromStorage(): UserDirectoryEntry[] {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.directory)) {
        return parsed.directory as UserDirectoryEntry[];
      }
    }
  } catch {
    // ignore
  }
  return DEMO_DIRECTORY;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [binding, setBinding] = useState<AuthorizedBinding | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const beforeSignOutHandlers = useRef<Set<() => Promise<void>>>(new Set());
  const dirUnsubRef = useRef<(() => void) | null>(null);
  const isDemoMode = !isFirebaseConfigured;

  const registerBeforeSignOut = useCallback((cb: () => Promise<void>) => {
    beforeSignOutHandlers.current.add(cb);
    return () => {
      beforeSignOutHandlers.current.delete(cb);
    };
  }, []);

  const verifyAndBindFirebaseUser = useCallback(async (fbUser: User) => {
    if (!db || !auth) return;
    const email = (fbUser.email || '').trim().toLowerCase();
    if (!email) {
      await firebaseSignOut(auth);
      setAuthError(ACCESS_DENIED_MESSAGE);
      setUser(null);
      setBinding(null);
      return;
    }

    const dirRef = doc(db, 'user_directory', email);
    const dirSnap = await getDoc(dirRef);

    // Check if nilty_hq exists for first-ever workspace head bootstrap
    let shouldBootstrapHead = false;
    if (!dirSnap.exists()) {
      const orgRef = doc(db, 'organizations', 'nilty_hq');
      const orgSnap = await getDoc(orgRef).catch(() => null);
      const isDefaultEnvEmail =
        !RAW_HEAD_ADMIN_EMAIL || RAW_HEAD_ADMIN_EMAIL === 'ceo@nilty.tech';

      if (email === HEAD_ADMIN_EMAIL) {
        shouldBootstrapHead = true;
      } else if (orgSnap && !orgSnap.exists() && isDefaultEnvEmail) {
        // First authenticated user on a fresh project when VITE_HEAD_ADMIN_EMAIL is not customized
        shouldBootstrapHead = true;
      }
    }

    if (!dirSnap.exists() && shouldBootstrapHead) {
      const orgRef = doc(db, 'organizations', 'nilty_hq');
      const orgSnap = await getDoc(orgRef).catch(() => null);
      if (!orgSnap || !orgSnap.exists()) {
        await setDoc(orgRef, {
          name: DEFAULT_NILTY_ORG.name,
          subdomain: DEFAULT_NILTY_ORG.subdomain,
          plan: DEFAULT_NILTY_ORG.plan,
          companyProfile: DEFAULT_NILTY_ORG.companyProfile,
          createdAt: serverTimestamp(),
        });
      }

      const ceoName = fbUser.displayName || email.split('@')[0] || 'Founder & CEO';
      const ceoDesignation = 'Founder & Chief Executive Officer';

      await setDoc(doc(db, 'organizations', 'nilty_hq', 'members', fbUser.uid), {
        uid: fbUser.uid,
        name: ceoName,
        email,
        role: 'CEO' as MemberRole,
        designation: ceoDesignation,
        isSuperAdmin: true,
        isOnline: true,
        lastSeen: serverTimestamp(),
      });

      await setDoc(dirRef, {
        email,
        uid: fbUser.uid,
        orgId: 'nilty_hq',
        name: ceoName,
        designation: ceoDesignation,
        role: 'CEO' as MemberRole,
        isSuperAdmin: true,
        status: 'ACTIVE',
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });

      setUser({ uid: fbUser.uid, email, displayName: ceoName });
      setBinding({
        orgId: 'nilty_hq',
        role: 'CEO',
        isSuperAdmin: true,
        name: ceoName,
        designation: ceoDesignation,
      });
    } else if (!dirSnap.exists()) {
      await firebaseSignOut(auth);
      setAuthError(ACCESS_DENIED_MESSAGE);
      setUser(null);
      setBinding(null);
      return;
    } else {
      const dirData = dirSnap.data() as UserDirectoryEntry;
      const targetOrgId = dirData.orgId || 'nilty_hq';
      const assignedRole: MemberRole = dirData.role || 'MEMBER';
      const isSuper = Boolean(dirData.isSuperAdmin);
      const fullName = dirData.name || fbUser.displayName || email.split('@')[0];
      const designation = dirData.designation || 'Team Member';

      const memberRef = doc(db, 'organizations', targetOrgId, 'members', fbUser.uid);
      const memberSnap = await getDoc(memberRef);

      if (!memberSnap.exists()) {
        await setDoc(memberRef, {
          uid: fbUser.uid,
          name: fullName,
          email,
          role: assignedRole,
          designation,
          isSuperAdmin: isSuper,
          isOnline: true,
          lastSeen: serverTimestamp(),
        });
      } else {
        await updateDoc(memberRef, {
          isOnline: true,
          lastSeen: serverTimestamp(),
        });
      }

      await updateDoc(dirRef, {
        uid: fbUser.uid,
        status: 'ACTIVE',
        lastLoginAt: serverTimestamp(),
      });

      setUser({ uid: fbUser.uid, email, displayName: fullName });
      setBinding({
        orgId: targetOrgId,
        role: assignedRole,
        isSuperAdmin: isSuper,
        name: fullName,
        designation,
      });
    }

    // Attach real-time listener on /user_directory/{email} so role switches reflect immediately
    if (dirUnsubRef.current) {
      dirUnsubRef.current();
    }
    dirUnsubRef.current = onSnapshot(dirRef, async (snap) => {
      if (!snap.exists()) {
        if (auth) await firebaseSignOut(auth);
        setAuthError('Your workspace access was revoked by the administrator.');
        setUser(null);
        setBinding(null);
        return;
      }
      const latest = snap.data() as UserDirectoryEntry;
      setBinding({
        orgId: latest.orgId || 'nilty_hq',
        role: latest.role || 'MEMBER',
        isSuperAdmin: Boolean(latest.isSuperAdmin),
        name: latest.name || fbUser.displayName || email.split('@')[0],
        designation: latest.designation || 'Team Member',
      });
      setUser((prev) =>
        prev
          ? { ...prev, displayName: latest.name || prev.displayName }
          : prev
      );
    });
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const savedUid = localStorage.getItem(DEMO_USER_STORAGE_KEY);
      if (savedUid === 'signed_out') {
        setUser(null);
        setBinding(null);
      } else {
        const dir = getDemoDirectoryFromStorage();
        const dirMatch = dir.find((d) => d.uid === savedUid);
        const fallbackMember = DEMO_MEMBERS.find((m) => m.uid === savedUid) || DEMO_MEMBERS[0];

        if (dirMatch) {
          localStorage.setItem(DEMO_USER_STORAGE_KEY, dirMatch.uid || fallbackMember.uid);
          setUser({
            uid: dirMatch.uid || fallbackMember.uid,
            email: dirMatch.email,
            displayName: dirMatch.name,
          });
          setBinding({
            orgId: dirMatch.orgId,
            role: dirMatch.role,
            isSuperAdmin: dirMatch.isSuperAdmin,
            name: dirMatch.name,
            designation: dirMatch.designation,
          });
        } else {
          localStorage.setItem(DEMO_USER_STORAGE_KEY, fallbackMember.uid);
          setUser({
            uid: fallbackMember.uid,
            email: fallbackMember.email,
            displayName: fallbackMember.name,
          });
          setBinding({
            orgId: 'nilty_hq',
            role: fallbackMember.role,
            isSuperAdmin: Boolean(fallbackMember.isSuperAdmin),
            name: fallbackMember.name,
            designation: fallbackMember.designation,
          });
        }
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        if (dirUnsubRef.current) {
          dirUnsubRef.current();
          dirUnsubRef.current = null;
        }
        setUser(null);
        setBinding(null);
        setLoading(false);
        return;
      }

      try {
        await verifyAndBindFirebaseUser(fbUser);
      } catch (err) {
        console.error('Authorization verification error:', err);
        const code = (err as { code?: string })?.code || '';
        const msg = err instanceof Error ? err.message : '';
        if (auth) await firebaseSignOut(auth);
        if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
          setAuthError(
            'Firestore permission denied: please deploy firestore.rules to your Firebase project and verify VITE_HEAD_ADMIN_EMAIL in .env.'
          );
        } else {
          setAuthError(msg || ACCESS_DENIED_MESSAGE);
        }
        setUser(null);
        setBinding(null);
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (dirUnsubRef.current) {
        dirUnsubRef.current();
      }
    };
  }, [verifyAndBindFirebaseUser]);

  const clearError = () => setAuthError(null);

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    const cleanEmail = email.trim().toLowerCase();

    if (!password) {
      const msg = 'Password is required to sign in.';
      setAuthError(msg);
      throw new Error(msg);
    }

    if (!isFirebaseConfigured || !auth) {
      const dir = getDemoDirectoryFromStorage();
      const entry = dir.find((d) => d.email.toLowerCase() === cleanEmail);
      if (!entry) {
        setAuthError(ACCESS_DENIED_MESSAGE);
        throw new Error(ACCESS_DENIED_MESSAGE);
      }
      const uid = entry.uid || `demo_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`;
      localStorage.setItem(DEMO_USER_STORAGE_KEY, uid);
      setUser({ uid, email: entry.email, displayName: entry.name });
      setBinding({
        orgId: entry.orgId,
        role: entry.role,
        isSuperAdmin: entry.isSuperAdmin,
        name: entry.name,
        designation: entry.designation,
      });
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid email or password.';
      setAuthError(msg.replace('Firebase: ', ''));
      throw err;
    }
  };

  const signOut = async () => {
    setAuthError(null);
    for (const handler of beforeSignOutHandlers.current) {
      try {
        await handler();
      } catch (err) {
        console.error('Before sign-out hook error:', err);
      }
    }

    if (dirUnsubRef.current) {
      dirUnsubRef.current();
      dirUnsubRef.current = null;
    }

    if (!isFirebaseConfigured || !auth) {
      localStorage.setItem(DEMO_USER_STORAGE_KEY, 'signed_out');
      setUser(null);
      setBinding(null);
      return;
    }
    await firebaseSignOut(auth);
    setUser(null);
    setBinding(null);
  };

  const switchDemoUser = (uid: string) => {
    if (!isDemoMode) return;
    setAuthError(null);
    const dir = getDemoDirectoryFromStorage();
    const entry = dir.find((d) => d.uid === uid);
    const fallback = DEMO_MEMBERS.find((m) => m.uid === uid);
    if (!entry && !fallback) return;

    const targetUid = entry?.uid || fallback!.uid;
    const targetEmail = entry?.email || fallback!.email;
    const targetName = entry?.name || fallback!.name;
    const targetRole = entry?.role || fallback!.role;
    const targetSuper = entry?.isSuperAdmin ?? Boolean(fallback?.isSuperAdmin);
    const targetDesig = entry?.designation || fallback!.designation;
    const targetOrg = entry?.orgId || 'nilty_hq';

    localStorage.setItem(DEMO_USER_STORAGE_KEY, targetUid);
    setUser({ uid: targetUid, email: targetEmail, displayName: targetName });
    setBinding({
      orgId: targetOrg,
      role: targetRole,
      isSuperAdmin: targetSuper,
      name: targetName,
      designation: targetDesig,
    });
  };

  const syncActiveUserRole = useCallback(
    (email: string, role: MemberRole) => {
      if (user && user.email.toLowerCase() === email.trim().toLowerCase()) {
        setBinding((prev) => (prev ? { ...prev, role } : prev));
      }
    },
    [user]
  );

  const testUnauthorizedDemoVisitor = () => {
    if (!isDemoMode) return;
    localStorage.setItem(DEMO_USER_STORAGE_KEY, 'signed_out');
    setUser(null);
    setBinding(null);
    setAuthError(ACCESS_DENIED_MESSAGE);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        binding,
        loading,
        isDemoMode,
        authError,
        clearError,
        signInWithEmail,
        signOut,
        registerBeforeSignOut,
        switchDemoUser,
        syncActiveUserRole,
        testUnauthorizedDemoVisitor,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
