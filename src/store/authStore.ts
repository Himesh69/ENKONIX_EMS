import { create } from 'zustand';
import { 
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { getPermissionsForRole, normalizeRole } from '../lib/rbac';

interface UserData {
  uid: string;
  email: string | null;
  role: string;
  fullName: string;
  department?: string;
  permissions: string[];
}

interface AuthState {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: User | null) => void;
  setUserData: (userData: UserData | null) => void;
}

async function resolveUserData(user: User): Promise<UserData> {
  const email = user.email || '';
  const usersRef = collection(db, 'users');
  const userQuery = query(usersRef, where('email', '==', email));
  const userSnapshot = await getDocs(userQuery);

  if (!userSnapshot.empty) {
    const raw = userSnapshot.docs[0].data() as Partial<UserData>;
    const role = normalizeRole(raw.role, email);
    return {
      uid: user.uid,
      email,
      role,
      fullName: raw.fullName || email.split('@')[0] || 'User',
      department: raw.department || '',
      permissions: getPermissionsForRole(role, email),
    };
  }

  // Check employees collection by UID, email doc ID, or email field
  let empData: Record<string, any> | null = null;
  const uidSnap = await getDoc(doc(db, 'employees', user.uid));
  if (uidSnap.exists()) {
    empData = uidSnap.data();
  } else if (email) {
    const emailSnap = await getDoc(doc(db, 'employees', email));
    if (emailSnap.exists()) {
      empData = emailSnap.data();
    } else {
      const empQuery = query(collection(db, 'employees'), where('email', '==', email));
      const empQuerySnap = await getDocs(empQuery);
      if (!empQuerySnap.empty) {
        empData = empQuerySnap.docs[0].data();
      }
    }
  }

  if (empData) {
    const role = normalizeRole(empData.role || 'employee', email);
    return {
      uid: user.uid,
      email,
      role,
      fullName: empData.name || 'Employee',
      department: empData.department || '',
      permissions: getPermissionsForRole(role, email),
    };
  }

  const fallbackRole = normalizeRole(null, email);
  return {
    uid: user.uid,
    email,
    role: fallbackRole,
    fullName: email.split('@')[0] || 'User',
    permissions: getPermissionsForRole(fallbackRole, email),
  };
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  userData: null,
  loading: true,
  signIn: async (email: string, password: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      set({ user: userCredential.user });
      const userData = await resolveUserData(userCredential.user);
      set({ userData });
    } catch (error: any) {
      console.error('Sign in error:', error);
      throw error; // Re-throw to let Login component handle the error
    }
  },
  signOut: async () => {
    try {
      await firebaseSignOut(auth);
      set({ user: null, userData: null });
      toast.success('Successfully signed out!');
    } catch (error: any) {
      console.error('Sign out error:', error);
      toast.error(error.message || 'Failed to sign out');
      throw error;
    }
  },
  setUser: (user) => set({ user, loading: false }),
  setUserData: (userData) => set({ userData }),
}));

// Initialize auth state listener
onAuthStateChanged(auth, async (user) => {
  const state = useAuthStore.getState();
  if (user) {
    const userData = await resolveUserData(user);
    state.setUserData(userData);
  } else {
    state.setUserData(null);
  }
  state.setUser(user);
});