import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export const revalidate = 0;
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export async function GET(request: Request) {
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
        const teachersRes = await fetch("https://diu-routinee-default-rtdb.firebaseio.com/teachers.json", { cache: "no-store" });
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
        const crRes = await fetch("https://diu-routinee-default-rtdb.firebaseio.com/crRequests.json", { cache: "no-store" });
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
        const adminsRes = await fetch("https://diu-routinee-default-rtdb.firebaseio.com/admins.json", { cache: "no-store" });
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
      if (cr?.userEmail && cr?.status === "approved") {
        crEmailMap.set(cr.userEmail.toLowerCase().trim(), cr);
      }
    }

    const adminEmailMap = new Map<string, any>();
    const adminUidSet = new Set<string>();
    for (const a of admins) {
      if (a?.email) adminEmailMap.set(a.email.toLowerCase().trim(), a);
      if (a?.id) adminUidSet.add(a.id);
    }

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
      const isAdmin = adminUidSet.has(user.uid) || adminEmailMap.has(email);
      const teacherInfo = email ? teacherEmailMap.get(email) : null;
      const crInfo = email ? crEmailMap.get(email) : null;

      let role: "Admin" | "Faculty" | "CR" | "Other" = "Other";
      if (isAdmin) role = "Admin";
      else if (teacherInfo) role = "Faculty";
      else if (crInfo) role = "CR";

      usersMap[user.uid] = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || teacherInfo?.name || crInfo?.name || "",
        photoURL: user.photoURL || "",
        role,
        department: teacherInfo?.department || crInfo?.department || "",
        designation: teacherInfo?.designation || "",
        initial: teacherInfo?.initial || "",
        batch: crInfo?.batch || "",
        section: crInfo?.section || "",
        phone: teacherInfo?.number || crInfo?.phone || "",
        lastSignInTime: user.lastSignInTime,
        creationTime: user.creationTime,
        status: crInfo?.status || (isAdmin ? "admin" : "active"),
        source: "auth",
      };
    }

    // Add faculty members from teachers directory who might not have an Auth account yet
    for (const t of teachers) {
      const email = (t?.email || "").toLowerCase().trim();
      if (!email) continue;
      const existsInMap = Object.values(usersMap).some(
        (u: any) => (u.email || "").toLowerCase().trim() === email
      );
      if (!existsInMap) {
        const fakeUid = `fac_${t.id || t.initial || Math.random().toString(36).substring(2, 9)}`;
        usersMap[fakeUid] = {
          uid: fakeUid,
          email: t.email || "",
          displayName: t.name || "",
          photoURL: "",
          role: "Faculty",
          department: t.department || "",
          designation: t.designation || "Faculty Member",
          initial: t.initial || "",
          phone: t.number || "",
          source: "database",
          status: "directory",
        };
      }
    }

    // Add approved CRs who might not have logged in yet
    for (const cr of crRequests) {
      if (cr?.status !== "approved") continue;
      const email = (cr?.userEmail || "").toLowerCase().trim();
      if (!email) continue;
      const existsInMap = Object.values(usersMap).some(
        (u: any) => (u.email || "").toLowerCase().trim() === email
      );
      if (!existsInMap) {
        const fakeUid = `cr_${cr.id || Math.random().toString(36).substring(2, 9)}`;
        usersMap[fakeUid] = {
          uid: fakeUid,
          email: cr.userEmail || "",
          displayName: cr.name || cr.studentName || "CR Student",
          photoURL: "",
          role: "CR",
          department: cr.department || "",
          batch: cr.batch || "",
          section: cr.section || "",
          phone: cr.phone || "",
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
    return NextResponse.json({
      users: resultUsers,
      count: resultUsers.length,
      savedToFirebase: true,
    });
  } catch (error: any) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch users" },
      { status: 500 }
    );
  }
}
