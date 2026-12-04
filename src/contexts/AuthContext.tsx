import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { UserProfile } from '../types';
import { DEMO_MEMBERS } from '../lib/demoData';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  authError: string | null;
  clearError: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  switchDemoUser: (uid: string) => void;
  enterDemoAsRole: (uid?: string) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_USER_STORAGE_KEY = 'niltydesk_demo_user_uid';

function mapFirebaseUser(fbUser: User): UserProfile {
  return {
    uid: fbUser.uid,
    email: fbUser.email || '',
    displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Team Member',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const isDemoMode = !isFirebaseConfigured;

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      // Boot immediately into Demo Mode on first launch if .env keys are missing
      const savedUid = localStorage.getItem(DEMO_USER_STORAGE_KEY);
      if (savedUid === 'signed_out') {
        setUser(null);
      } else {
        const target =
          DEMO_MEMBERS.find((m) => m.uid === savedUid) || DEMO_MEMBERS[0];
        localStorage.setItem(DEMO_USER_STORAGE_KEY, target.uid);
        setUser({
          uid: target.uid,
          email: target.email,
          displayName: target.name,
        });
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        setUser(mapFirebaseUser(fbUser));
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearError = () => setAuthError(null);

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    if (!isFirebaseConfigured || !auth) {
      const matched = DEMO_MEMBERS.find(
        (m) => m.email.toLowerCase() === email.trim().toLowerCase()
      );
      const demoProfile: UserProfile = matched
        ? { uid: matched.uid, email: matched.email, displayName: matched.name }
        : {
            uid: `demo_${email.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`,
            email: email.trim(),
            displayName: email.split('@')[0] || 'Demo User',
          };
      localStorage.setItem(DEMO_USER_STORAGE_KEY, demoProfile.uid);
      setUser(demoProfile);
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to sign in';
      setAuthError(msg.replace('Firebase: ', ''));
      throw err;
    }
  };

  const signUpWithEmail = async (name: string, email: string, password: string) => {
    setAuthError(null);
    if (!isFirebaseConfigured || !auth) {
      const uid = `demo_${Date.now()}`;
      localStorage.setItem(DEMO_USER_STORAGE_KEY, uid);
      setUser({
        uid,
        email: email.trim(),
        displayName: name.trim() || 'Founder',
      });
      return;
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      setUser({
        uid: cred.user.uid,
        email: cred.user.email || email.trim(),
        displayName: name.trim() || cred.user.email?.split('@')[0] || 'Team Member',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create account';
      setAuthError(msg.replace('Firebase: ', ''));
      throw err;
    }
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      const ceo = DEMO_MEMBERS[0];
      localStorage.setItem(DEMO_USER_STORAGE_KEY, ceo.uid);
      setUser({ uid: ceo.uid, email: ceo.email, displayName: ceo.name });
      return;
    }

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed';
      setAuthError(msg.replace('Firebase: ', ''));
      throw err;
    }
  };

  const signOut = async () => {
    setAuthError(null);
    if (!isFirebaseConfigured || !auth) {
      localStorage.setItem(DEMO_USER_STORAGE_KEY, 'signed_out');
      setUser(null);
      return;
    }
    await firebaseSignOut(auth);
  };

  const switchDemoUser = (uid: string) => {
    const member = DEMO_MEMBERS.find((m) => m.uid === uid);
    if (!member) return;
    localStorage.setItem(DEMO_USER_STORAGE_KEY, member.uid);
    setUser({ uid: member.uid, email: member.email, displayName: member.name });
  };

  const enterDemoAsRole = (uid = 'demo_ceo') => {
    const member = DEMO_MEMBERS.find((m) => m.uid === uid) || DEMO_MEMBERS[0];
    localStorage.setItem(DEMO_USER_STORAGE_KEY, member.uid);
    setUser({ uid: member.uid, email: member.email, displayName: member.name });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        authError,
        clearError,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signOut,
        switchDemoUser,
        enterDemoAsRole,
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
