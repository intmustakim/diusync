import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithCustomToken,
  sendPasswordResetEmail,
  signOut,
  type User,
} from "firebase/auth";
import { get, ref } from "firebase/database";
import { auth, db } from "./firebase";

export interface AdminRole {
  canManageAdmins: boolean;
  fullControl: boolean;
  departments: string[];
  permissions?: string[];
}

export interface AdminState {
  user: User | null;
  isAdmin: boolean;
  role: AdminRole | null;
  loading: boolean;
}

/**
 * Authorization is verified against /admins/{uid} in the database,
 * token custom claims ({ admin: true }), and email matching.
 */
export function useAdminAuth(): AdminState {
  const [state, setState] = useState<AdminState>({
    user: null,
    isAdmin: false,
    role: null,
    loading: true,
  });

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ user: null, isAdmin: false, role: null, loading: false });
        return;
      }
      let isAdmin = false;
      let role: AdminRole | null = null;

      // 1. Isolated check for banned status (safe: doesn't crash admin lookup if node unreadable)
      try {
        const banSnap = await get(ref(db, `banned_users/${user.uid}`));
        if (banSnap.exists() && (banSnap.val()?.banned === true || banSnap.val()?.status === "banned")) {
          await signOut(auth).catch(() => {});
          setState({ user: null, isAdmin: false, role: null, loading: false });
          if (typeof window !== "undefined") {
            sessionStorage.setItem("account_restricted", "true");
            window.dispatchEvent(new CustomEvent("diu:account-restricted", { detail: { email: user.email } }));
          }
          return;
        }
      } catch {
        // Safe ignore
      }

      // 2. Primary check: /admins/{uid} in RTDB
      try {
        const snapshot = await get(ref(db, `admins/${user.uid}`));
        if (snapshot.exists() && snapshot.val() !== false) {
          const val = snapshot.val();
          if (val && (val.banned === true || val.status === "banned")) {
            await signOut(auth).catch(() => {});
            setState({ user: null, isAdmin: false, role: null, loading: false });
            if (typeof window !== "undefined") {
              sessionStorage.setItem("account_restricted", "true");
              window.dispatchEvent(new CustomEvent("diu:account-restricted", { detail: { email: user.email } }));
            }
            return;
          }
          isAdmin = true;
          
          if (typeof val === "object") {
            role = {
              canManageAdmins: !!val.canManageAdmins,
              fullControl: !!val.fullControl,
              departments: Array.isArray(val.departments) ? val.departments : [],
              permissions: Array.isArray(val.permissions) ? val.permissions : [],
            };
          } else {
            // Legacy fallback (val === true)
            role = {
              canManageAdmins: true,
              fullControl: true,
              departments: [],
              permissions: [],
            };
          }
        }
      } catch {
        // If admins/$uid throws, fall through to secondary checks
      }

      // 3. Secondary check: Match admin by email in /admins
      if (!isAdmin && user.email) {
        try {
          const allAdminsSnap = await get(ref(db, "admins"));
          if (allAdminsSnap.exists()) {
            const allAdmins = allAdminsSnap.val();
            const foundAdmin = Object.values(allAdmins).find(
              (a: any) => typeof a === "object" && a.email?.toLowerCase() === user.email?.toLowerCase()
            ) as any;
            if (foundAdmin) {
              if (foundAdmin.banned === true || foundAdmin.status === "banned") {
                await signOut(auth).catch(() => {});
                setState({ user: null, isAdmin: false, role: null, loading: false });
                if (typeof window !== "undefined") {
                  sessionStorage.setItem("account_restricted", "true");
                  window.dispatchEvent(new CustomEvent("diu:account-restricted", { detail: { email: user.email } }));
                }
                return;
              }
              isAdmin = true;
              role = {
                canManageAdmins: !!foundAdmin.canManageAdmins,
                fullControl: !!foundAdmin.fullControl,
                departments: Array.isArray(foundAdmin.departments) ? foundAdmin.departments : [],
                permissions: Array.isArray(foundAdmin.permissions) ? foundAdmin.permissions : [],
              };
            }
          }
        } catch {
          // Safe ignore
        }
      }

      // 4. Token Custom Claims check (Server-signed custom token { admin: true })
      if (!isAdmin) {
        try {
          const tokenResult = await user.getIdTokenResult();
          if (tokenResult.claims && (tokenResult.claims.admin === true || tokenResult.claims.role === "admin")) {
            isAdmin = true;
            role = {
              canManageAdmins: true,
              fullControl: true,
              departments: [],
              permissions: [],
            };
          }
        } catch {
          // Safe ignore
        }
      }
      
      // 5. Fallback: probe access to admin/settings
      if (!isAdmin) {
        try {
          const probe = await get(ref(db, "admin/settings"));
          isAdmin = probe.exists();
          if (isAdmin) {
            role = {
              canManageAdmins: true,
              fullControl: true,
              departments: [],
              permissions: [],
            };
          }
        } catch {
          isAdmin = false;
        }
      }

      setState({ user, isAdmin, role, loading: false });
    });
  }, []);

  return state;
}

export const adminAuth = {
  signIn: (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password),
  signInWithCustomToken: (token: string) => signInWithCustomToken(auth, token),
  resetPassword: async (email: string) => {
    try {
      const res = await fetch("/api/admin/send-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to send reset link via server");
      }
      return data;
    } catch {
      // Fallback to client SDK if API encounters issue
      return sendPasswordResetEmail(auth, email);
    }
  },
  signOut: () => signOut(auth),
};
