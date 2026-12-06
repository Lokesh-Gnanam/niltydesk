import { initializeApp, getApps, deleteApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  Auth,
} from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const RAW_HEAD_ADMIN_EMAIL = (
  import.meta.env.VITE_HEAD_ADMIN_EMAIL || ''
)
  .trim()
  .toLowerCase();

export const HEAD_ADMIN_EMAIL = RAW_HEAD_ADMIN_EMAIL || 'aarav@nilty.tech';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== 'your_api_key_here' &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== 'your_project_id' &&
    firebaseConfig.appId &&
    firebaseConfig.appId !== 'your_app_id'
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

/**
 * Creates a real Firebase Authentication Email + Password user using an isolated
 * secondary Firebase App instance so the currently signed-in CEO/Admin session
 * is NOT disturbed. Returns the created Firebase Auth UID.
 */
export async function createFirebaseAuthUserAsAdmin(
  email: string,
  password: string,
  displayName: string
): Promise<string> {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured in .env.');
  }

  const secondaryName = `niltydesk-provision-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);

  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim().toLowerCase(),
      password
    );
    if (displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    const uid = cred.user.uid;
    await signOut(secondaryAuth);
    return uid;
  } finally {
    await deleteApp(secondaryApp).catch(() => {});
  }
}

export { app, auth, db };
