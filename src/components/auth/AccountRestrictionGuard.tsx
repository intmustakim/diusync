"use client";

import React, { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { ref, onValue, get, update } from "firebase/database";
import { AccountRestrictedModal } from "./AccountRestrictedModal";

export function AccountRestrictionGuard() {
  const [restricted, setRestricted] = useState(false);
  const [restrictedEmail, setRestrictedEmail] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribeBanned: (() => void) | undefined;
    let unsubscribeAppUser: (() => void) | undefined;
    let unsubscribeAdmin: (() => void) | undefined;

    const handleBanTrigger = async (userEmail?: string | null) => {
      setRestrictedEmail(userEmail || null);
      sessionStorage.setItem("account_restricted", "true");
      setRestricted(true);
      try {
        localStorage.removeItem("faculty_teacher_id");
        localStorage.removeItem("admin_token");
        sessionStorage.removeItem("admin_authed");
        await signOut(auth);
      } catch (err) {
        console.error("Error signing out banned user:", err);
      }
    };

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubscribeBanned) {
        unsubscribeBanned();
        unsubscribeBanned = undefined;
      }
      if (unsubscribeAppUser) {
        unsubscribeAppUser();
        unsubscribeAppUser = undefined;
      }
      if (unsubscribeAdmin) {
        unsubscribeAdmin();
        unsubscribeAdmin = undefined;
      }

      if (!user) {
        if (sessionStorage.getItem("account_restricted") === "true") {
          setRestricted(true);
        }
        return;
      }

      // Check immediate ban status & register live presence in app_users
      try {
        const directBanSnap = await get(ref(db, `banned_users/${user.uid}`));
        if (
          directBanSnap.exists() &&
          (directBanSnap.val()?.banned === true ||
            directBanSnap.val()?.status === "banned")
        ) {
          await handleBanTrigger(user.email);
          return;
        }

        const selfRef = ref(db, `app_users/${user.uid}`);
        const selfSnap = await get(selfRef).catch(() => null);
        const existingSelf = selfSnap?.exists() ? selfSnap.val() : null;
        if (!existingSelf) {
          await update(selfRef, {
            uid: user.uid,
            email: user.email || "",
            displayName: user.displayName || "",
            photoURL: user.photoURL || "",
            role: "Other",
            status: "active",
            source: "auth",
            creationTime: user.metadata?.creationTime || new Date().toISOString(),
            lastSignInTime: new Date().toISOString(),
          }).catch(() => {});
        } else {
          const patch: Record<string, any> = {
            lastSignInTime: new Date().toISOString(),
          };
          if (user.email && !existingSelf.email) patch.email = user.email;
          if (user.displayName && !existingSelf.displayName) patch.displayName = user.displayName;
          if (user.photoURL && !existingSelf.photoURL) patch.photoURL = user.photoURL;
          await update(selfRef, patch).catch(() => {});
        }

        // Sync Google profile photo into matching crRequests entry if missing
        if (user.email && user.photoURL) {
          const crSnap = await get(ref(db, "crRequests")).catch(() => null);
          if (crSnap?.exists()) {
            const targetEmail = user.email.trim().toLowerCase();
            const entries = Object.entries(crSnap.val() || {}) as [string, any][];
            for (const [reqKey, reqVal] of entries) {
              const reqEmail = String(reqVal?.userEmail || reqVal?.email || "")
                .trim()
                .toLowerCase();
              if (reqEmail === targetEmail && !reqVal?.userPhoto && !reqVal?.photoURL) {
                await update(ref(db, `crRequests/${reqKey}`), {
                  userPhoto: user.photoURL,
                  photoURL: user.photoURL,
                  ...(reqVal?.userId ? {} : { userId: user.uid }),
                }).catch(() => {});
              }
            }
          }
        }
      } catch {}

      // 1. Real-time listener on banned_users/${user.uid}
      const bannedRef = ref(db, `banned_users/${user.uid}`);
      unsubscribeBanned = onValue(
        bannedRef,
        async (snapshot) => {
          if (snapshot.exists()) {
            const val = snapshot.val();
            if (val && (val.banned === true || val.status === "banned")) {
              await handleBanTrigger(user.email);
            }
          }
        },
        () => {}
      );

      // 2. Real-time listener on app_users/${user.uid}
      const appUserRef = ref(db, `app_users/${user.uid}`);
      unsubscribeAppUser = onValue(
        appUserRef,
        async (snapshot) => {
          if (snapshot.exists()) {
            const val = snapshot.val();
            if (val && (val.banned === true || val.status === "banned")) {
              await handleBanTrigger(user.email);
            }
          }
        },
        () => {}
      );

      // 3. Real-time listener on admins/${user.uid}
      const adminRef = ref(db, `admins/${user.uid}`);
      unsubscribeAdmin = onValue(
        adminRef,
        async (snapshot) => {
          if (snapshot.exists()) {
            const val = snapshot.val();
            if (val && (val.banned === true || val.status === "banned")) {
              await handleBanTrigger(user.email);
            }
          }
        },
        () => {}
      );
    });

    const handleCustomRestrictedEvent = (e: any) => {
      const email = e?.detail?.email || null;
      handleBanTrigger(email);
    };

    window.addEventListener("diu:account-restricted", handleCustomRestrictedEvent);

    return () => {
      unsubscribeAuth();
      if (unsubscribeBanned) unsubscribeBanned();
      if (unsubscribeAppUser) unsubscribeAppUser();
      if (unsubscribeAdmin) unsubscribeAdmin();
      window.removeEventListener("diu:account-restricted", handleCustomRestrictedEvent);
    };
  }, []);

  return (
    <AccountRestrictedModal
      open={restricted}
      onOpenChange={(open) => {
        setRestricted(open);
        if (!open) {
          sessionStorage.removeItem("account_restricted");
        }
      }}
      email={restrictedEmail}
    />
  );
}

