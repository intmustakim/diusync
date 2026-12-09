import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export const revalidate = 0;
import { getAdminAccessToken, resolveCredentials, rtdbGet, rtdbPut } from "@/lib/server-admin";
import { verifyAdminRequest } from "@/lib/server-auth";

export async function POST() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use GET with admin authorization." },
    { status: 405, headers: { Allow: "GET" } }
  );
}

export async function GET(request: Request) {
  // 1. Enforce Admin Authentication
  const authCheck = await verifyAdminRequest(request);
  if (!authCheck.authorized) {
    return authCheck.response;
  }

  try {
    // 1. Fetch teachers, crRequests, admins, app_users in parallel via pure REST
    const [teachersRaw, crRaw, adminsRaw, appUsersRaw] = await Promise.all([
      rtdbGet("teachers").catch(() => null),
      rtdbGet("crRequests").catch(() => null),
      rtdbGet("admins").catch(() => null),
      rtdbGet("app_users").catch(() => null),
    ]);

    const teachers: any[] = teachersRaw && typeof teachersRaw === "object"
      ? Object.entries(teachersRaw).map(([id, t]: any) => ({ ...t, id }))
      : [];
    const crRequests: any[] = crRaw && typeof crRaw === "object"
      ? Object.entries(crRaw).map(([id, cr]: any) => ({ ...cr, id }))
      : [];
    const admins: any[] = adminsRaw && typeof adminsRaw === "object"
      ? Object.entries(adminsRaw).map(([id, a]: any) => ({ ...a, id }))
      : [];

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
    const existingAppUsers: Record<string, any> =
      appUsersRaw && typeof appUsersRaw === "object" ? appUsersRaw : {};

    // 4. Fetch up to 1000 users from Firebase Auth via Identity Toolkit REST
    let authUsers: any[] = [];
    try {
      const token = await getAdminAccessToken();
      const projectId = resolveCredentials().projectId || "diusyncs";
      const listRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/accounts:batchGet?maxResults=1000`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(6000),
        }
      );
      if (listRes.ok) {
        const listJson = await listRes.json();
        if (Array.isArray(listJson?.users)) {
          authUsers = listJson.users.map((user: any) => ({
            uid: user.localId || user.uid,
            email: user.email || "",
            displayName: user.displayName || "",
            photoURL: user.photoUrl || user.photoURL || "",
            lastSignInTime: user.lastLoginAt ? new Date(Number(user.lastLoginAt)).toISOString() : "",
            creationTime: user.createdAt ? new Date(Number(user.createdAt)).toISOString() : "",
          }));
        }
      }
    } catch (authErr) {
      console.warn("Auth accounts:batchGet failed:", authErr);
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
        await rtdbPut("app_users", usersMap);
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
