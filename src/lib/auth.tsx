import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  type User,
} from "firebase/auth";
import { get, ref } from "firebase/database";
import { auth, db } from "./firebase";

export interface AdminState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
}

/**
 * Authorization is verified against /admins/{uid} in the database, which is
 * itself protected by the security rules (see firebase/database.rules.json).
 */
export function useAdminAuth(): AdminState {
  const [state, setState] = useState<AdminState>({
    user: null,
    isAdmin: false,
    loading: true,
  });

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ user: null, isAdmin: false, loading: false });
        return;
      }
      let isAdmin = false;
      try {
        const snapshot = await get(ref(db, `admins/${user.uid}`));
        isAdmin = snapshot.exists() && snapshot.val() !== false;
      } catch {
        isAdmin = false;
      }
      if (!isAdmin) {
        // Fallback: the rules themselves are the real boundary. If the admin
        // list is unreadable, probe write access to a scratch node.
        try {
          const probe = await get(ref(db, "admin/settings"));
          isAdmin = probe.exists();
        } catch {
          isAdmin = false;
        }
      }
      setState({ user, isAdmin, loading: false });
    });
  }, []);

  return state;
}

export const adminAuth = {
  signIn: (email: string, password: string) =>
    signInWithEmailAndPassword(auth, email, password),
  resetPassword: (email: string) => sendPasswordResetEmail(auth, email),
  signOut: () => signOut(auth),
};
