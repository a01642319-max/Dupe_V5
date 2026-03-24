import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, OAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL
};

if (!firebaseConfig.apiKey) {
  console.error("❌ ERROR CRÍTICO: VITE_FIREBASE_API_KEY es undefined. O el archivo .env no existe, o debes reiniciar el servidor de Vite usando 'npm run dev'.");
}

// Evita auto-inicializar múltiples veces si HMR recarga el archivo
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const rtDb = getDatabase(app);
const storage = getStorage(app);
const googleProvider = new GoogleAuthProvider();
const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

export const debugFirebaseSetup = () => {
  console.group('🔍 Firebase Setup Verification');
  console.log('1. Env variables present:', {
    apiKey: !!firebaseConfig.apiKey,
    authDomain: !!firebaseConfig.authDomain,
    projectId: !!firebaseConfig.projectId
  });
  console.log('2. Firebase App initialized:', !!app);
  console.log('3. Firebase Auth initialized:', !!auth);
  console.log('Auth Domain configuration:', firebaseConfig.authDomain);
  console.groupEnd();
};

// Solo inicializar analytics si está en el entorno del cliente soportado
let analytics = null;
if (typeof window !== 'undefined') {
  isSupported().then(supported => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export { app, auth, db, rtDb, storage, googleProvider, appleProvider, analytics };
