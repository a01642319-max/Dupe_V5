import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  signOut,
  updateProfile
} from 'firebase/auth';
import type { User as FirebaseUser } from 'firebase/auth';
import { ref, get, set, serverTimestamp } from 'firebase/database';
import { auth, rtDb, googleProvider, appleProvider, debugFirebaseSetup } from '@/lib/firebase';

export const createUserProfileIfMissing = async (user: FirebaseUser, provider: string) => {
  const userRef = ref(rtDb, `users/${user.uid}`);
  
  try {
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('FIRESTORE_TIMEOUT')), 3000)
    );
    
    // Tratamos de obtener el doc de forma segura con timeout
    const userSnap: any = await Promise.race([get(userRef), timeoutPromise]);

    if (!userSnap.exists()) {
      const newUser = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || 'Usuario',
        photoURL: user.photoURL || null,
        provider,
        profileCompleted: false,
        role: 'agent', // Role base default
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      
      const savePromise = set(userRef, newUser);
      await Promise.race([savePromise, timeoutPromise]);
      return newUser;
    }
    return userSnap.val();
  } catch (error) {
    console.warn('⚠️ No se pudo sincronizar usuario con Firestore (puede no estar creado):', error);
    // Devolvemos datos básicos en memoria para no romper el flujo
    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || 'Usuario',
      profileCompleted: false,
    };
  }
};

export const registerWithEmail = async (email: string, password: string, name: string) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  
  await updateProfile(userCredential.user, {
    displayName: name
  });

  await createUserProfileIfMissing(userCredential.user, 'email');
  return userCredential.user;
};

export const loginWithEmail = async (email: string, password: string) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  await createUserProfileIfMissing(userCredential.user, 'email');
  return userCredential.user;
};

export const loginWithGoogle = async () => {
  debugFirebaseSetup();
  try {
    const userCredential = await signInWithPopup(auth, googleProvider);
    await createUserProfileIfMissing(userCredential.user, 'google');
    return userCredential.user;
  } catch (error: any) {
    console.error('❌ Firebase Google Login Error:', {
      code: error.code,
      message: error.message,
    });
    throw error;
  }
};

export const loginWithApple = async () => {
  debugFirebaseSetup();
  try {
    const userCredential = await signInWithPopup(auth, appleProvider);
    await createUserProfileIfMissing(userCredential.user, 'apple');
    return userCredential.user;
  } catch (error: any) {
    console.error('❌ Firebase Apple Login Error:', {
      code: error.code,
      message: error.message,
    });
    throw error;
  }
};

export const logout = async () => {
  await signOut(auth);
};
