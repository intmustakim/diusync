import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export const revalidate = 0;
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { verifyAdminRequest } from "@/lib/server-auth";

export async function GET(request: Request) {
  // 1. Enforce Admin Authentication
  const authCheck = await verifyAdminRequest(request);
  if (!authCheck.authorized) {
    return authCheck.response;
  }

  try {
    if (!adminAuth || !adminDb) {
      return NextResponse.json(
        { error: "Firebase Admin SDK not initialized" },
        { status: 500 }
      );
    }

    // 1. Fetch teachers (faculty) from RTDB
    let teachers: any[] = [];
    try {
      const teachersSnap = await adminDb.ref("teachers").once("value");
      if (teachersSnap.exists()) {
        teachers = Object.entries(teachersSnap.val() || {}).map(([id, t]: any) => ({ ...t, id }));
      }
    } catch (e) {
      console.warn("Failed to fetch teachers via adminDb, trying fetch fallback:", e);
      try {
        const teachersRes = await fetch(`${process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://diusyncs-default-rtdb.firebaseio.com"}/teachers.json`, { cache: "no-store" });
        if (teachersRes.ok) {
          const data = await teachersRes.json();
          teachers = Object.entries(data || {}).map(([id, t]: any) => ({ ...t, id }));
        }
      } catch {}
    }

    // 2. Fetch CRs from RTDB
    let crRequests: any[] = [];
    try {
      const crSnap = await adminDb.ref("crRequests").once("value");
      if (crSnap.exists()) {
        crRequests = Object.entries(crSnap.val() || {}).map(([id, cr]: any) => ({ ...cr, id }));
      }
    } catch (e) {
      console.warn("Failed to fetch crRequests via adminDb, trying fetch fallback:", e);
      try {
        const crRes = await fetch(`${process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://diusyncs-default-rtdb.firebaseio.com"}/crRequests.json`, { cache: "no-store" });
        if (crRes.ok) {
          const data = await crRes.json();
          crRequests = Object.entries(data || {}).map(([id, cr]: any) => ({ ...cr, id }));
        }
      } catch {}
    }

    // 3. Fetch Admins from RTDB
    let admins: any[] = [];
    try {
      const adminsSnap = await adminDb.ref("admins").once("value");
      if (adminsSnap.exists()) {
        admins = Object.entries(adminsSnap.val() || {}).map(([id, a]: any) => ({ ...a, id }));
      }
    } catch (e) {
      console.warn("Failed to fetch admins via adminDb, trying fetch fallback:", e);
      try {
        const adminsRes = await fetch(`${process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://diusyncs-default-rtdb.firebaseio.com"}/admins.json`, { cache: "no-store" });
        if (adminsRes.ok) {
          const data = await adminsRes.json();
          admins = Object.entries(data || {}).map(([id, a]: any) => ({ ...a, id }));
        }
      } catch {}
    }

    // Build lookup maps
    const teacherEmailMap = new Map<string, any>();
    for (const t of teachers) {
      if (t?.email) teacherEmailMap.set(t.email.toLowerCase().trim(), t);
    }

    const crEmailMap = new Map<string, any>();
    for (const cr of crRequests) {
      const crEmail = (cr?.userEmail || cr?.email || "").toLowerCase().trim();
      const isApproved = String(cr?.status || "").trim().toLowerCase() === "approved";
      if (crEmail && isApproved) {
        crEmailMap.set(crEmail, cr);
      }
    }

    const adminEmailMap = new Map<string, any>();
    const adminUidSet = new Set<string>();
    for (const a of admins) {
      if (a?.email) adminEmailMap.set(a.email.toLowerCase().trim(), a);
      if (a?.id) adminUidSet.add(a.id);
    }

    // Preserve existing restriction/revocation flags from RTDB app_users
    let existingAppUsers: Record<string, any> = {};
    try {
      const appUsersSnap = await adminDb.ref("app_users").once("value");
      if (appUsersSnap.exists()) {
        existingAppUsers = appUsersSnap.val() || {};
      }
    } catch {}

    // 4. Fetch up to 1000 users from Firebase Auth
    let authUsers: any[] = [];
    try {
      const listUsersPromise = adminAuth.listUsers(1000);
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Firebase Auth Admin SDK Timeout on Vercel")), 5000)
      );
      const listUsersResult = (await Promise.race([listUsersPromise, timeoutPromise])) as any;
      if (listUsersResult?.users) {
        authUsers = listUsersResult.users.map((user: any) => ({
          uid: user.uid,
          email: user.email || "",
          displayName: user.displayName || "",
          photoURL: user.photoURL || "",
          lastSignInTime: user.metadata?.lastSignInTime || "",
          creationTime: user.metadata?.creationTime || "",
        }));
      }
    } catch (authErr) {
      console.warn("Auth listUsers timed out or failed:", authErr);
    }

    const usersMap: Record<string, any> = {};

    // First process Auth users
    for (const user of authUsers) {
      const email = (user.email || "").toLowerCase().trim();
      const existing = existingAppUsers[user.uid] || {};
      const isAdmin = adminUidSet.has(user.uid) || adminEmailMap.has(email);
      const teacherInfo = email ? teacherEmailMap.get(email) : null;
      const crInfo = email ? crEmailMap.get(email) : null;

      let role: "Admin" | "Faculty" | "CR" | "Other" = "Other";
      if (isAdmin) role = "Admin";
      else if (teacherInfo && existing.status !== "revoked") role = "Faculty";
      else if (crInfo) role = "CR";

      usersMap[user.uid] = {
        uid: user.uid,
        email: user.email,
        displayName:
          (crInfo && (crInfo.userName || crInfo.name)) ||
          teacherInfo?.name ||
          user.displayName ||
          existing.displayName ||
          "",
        photoURL:
          (crInfo && (crInfo.userPhoto || crInfo.photoURL || crInfo.photo)) ||
          user.photoURL ||
          existing.photoURL ||
          "",
        role,
        department: teacherInfo?.department || crInfo?.department || existing.department || "",
        designation: teacherInfo?.designation || existing.designation || "",
        initial: teacherInfo?.initial || existing.initial || "",
        batch: crInfo?.batch || existing.batch || "",
        section: crInfo?.section || existing.section || "",
        studentId: crInfo?.studentId || existing.studentId || "",
        phone:
          teacherInfo?.number ||
          crInfo?.personalPhone ||
          crInfo?.phone ||
          existing.phone ||
          "",
        lastSignInTime: user.lastSignInTime,
        creationTime: user.creationTime,
        status:
          existing.status === "revoked" && !crInfo
            ? "revoked"
            : crInfo?.status || (isAdmin ? "admin" : "active"),
        banned: existing.banned || false,
        source: "auth",
      };
    }

    // Add approved CRs who might not have logged in via Auth yet
    for (const cr of crRequests) {
      const isApproved = String(cr?.status || "").trim().toLowerCase() === "approved";
      if (!isApproved) continue;
      const email = (cr?.userEmail || cr?.email || "").toLowerCase().trim();
      if (!email) continue;
      const existsInMap = Object.values(usersMap).some(
        (u: any) => (u.email || "").toLowerCase().trim() === email
      );
      if (!existsInMap) {
        const crUid = cr.userId || `cr_${cr.id}`;
        usersMap[crUid] = {
          uid: crUid,
          email: cr.userEmail || cr.email || "",
          displayName: cr.userName || cr.name || cr.studentName || "CR Student",
          photoURL: cr.userPhoto || cr.photoURL || cr.photo || "",
          role: "CR",
          department: cr.department || "",
          batch: cr.batch || "",
          section: cr.section || "",
          studentId: cr.studentId || "",
          phone: cr.personalPhone || cr.phone || "",
          status: "approved",
          source: "database",
        };
      }
    }

    // Store consolidated users into Firebase Realtime Database at 'app_users'
    if (Object.keys(usersMap).length > 0) {
      try {
        await adminDb.ref("app_users").set(usersMap);
      } catch (dbErr) {
        console.error("Failed to store app_users in RTDB:", dbErr);
      }
    }

    const resultUsers = Object.values(usersMap);
    return NextResponse.json(
      {
        users: resultUsers,
        count: resultUsers.length,
        savedToFirebase: true,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch users" },
      { status: 500 }
    );
  }
}
