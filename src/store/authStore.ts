import { create } from 'zustand';
import type { User as AppUser } from '@/types';
import { auth, rtDb } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, get } from 'firebase/database';

interface AuthState {
  user: AppUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: AppUser) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  login: (user) => set({ user, isAuthenticated: true }),
  logout: () => set({ user: null, isAuthenticated: false }),
}));

export const initAuthListener = () => {
  // Timeout de seguridad: si Firebase no responde en 5s, salimos del estado de carga
  const fallbackTimer = setTimeout(() => {
    const { isLoading } = useAuthStore.getState();
    if (isLoading) {
      console.warn('[Auth] Timeout al esperar Firebase Auth. Saliendo de isLoading.');
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    }
  }, 5000);

  return onAuthStateChanged(auth, async (firebaseUser) => {
    clearTimeout(fallbackTimer);

    if (firebaseUser) {
      // Primero marcamos como autenticado con datos básicos de Firebase Auth
      // para que la UI no quede jamás atascada en "Cargando..."
      const baseUser: AppUser = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || 'Usuario',
        photoURL: firebaseUser.photoURL || null,
        provider: firebaseUser.providerData[0]?.providerId || 'email',
        role: 'agent',
        profileCompleted: false,
      };

      // Ponemos isLoading en false inmediatamente con datos base
      useAuthStore.setState({
        user: baseUser,
        isAuthenticated: true,
        isLoading: false,
      });

      // Luego intentamos enriquecer con datos de Realtime Database (sin bloquear UI)
      try {
        const userSnap = await get(ref(rtDb, `users/${firebaseUser.uid}`));
        if (userSnap.exists()) {
          const userData = userSnap.val();
          useAuthStore.setState({
            user: {
              ...baseUser,
              email: userData.email || baseUser.email,
              displayName: userData.displayName || baseUser.displayName,
              photoURL: userData.photoURL || baseUser.photoURL,
              provider: userData.provider || baseUser.provider,
              role: userData.role || 'agent',
              agencyId: userData.agencyId,
              profileCompleted: userData.profileCompleted || false,
              createdAt: userData.createdAt,
              updatedAt: userData.updatedAt,
            },
          });
        }
      } catch (error) {
        // Firestore falló (puede no estar habilitado), pero el usuario YA está en la app
        console.warn('[Auth] No se pudo leer Firestore (¿está habilitado en Firebase Console?):', error);
      }
    } else {
      useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
    }
  });
};
