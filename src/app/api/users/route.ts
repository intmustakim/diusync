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

    // Fetch up to 1000 users from Firebase Auth with a 5s timeout to prevent Serverless function hangs
    const listUsersPromise = adminAuth.listUsers(1000);
    const timeoutPromise = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Firebase Auth Admin SDK Timeout on Vercel")), 5000));
    const listUsersResult = await Promise.race([listUsersPromise, timeoutPromise]) as any;

    const authUsers = listUsersResult.users.map((user: any) => ({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      lastSignInTime: user.metadata.lastSignInTime,
      creationTime: user.metadata.creationTime,
    }));

    // Fetch teachers (faculty)
    const teachersRes = await fetch("https://diu-routinee-default-rtdb.firebaseio.com/teachers.json", { cache: "no-store" });
    const teachersData = teachersRes.ok ? await teachersRes.json() : {};
    const teachers = Object.values(teachersData || {}) as any[];
    const teacherEmails = teachers.filter(t => t?.email).map(t => t.email.toLowerCase());

    // Fetch CRs
    const crRes = await fetch("https://diu-routinee-default-rtdb.firebaseio.com/crRequests.json", { cache: "no-store" });
    const crData = crRes.ok ? await crRes.json() : {};
    const crs = Object.values(crData || {}) as any[];
    const crEmails = crs.filter(cr => cr?.status === "approved" && cr?.userEmail).map(cr => cr.userEmail.toLowerCase());

    // Fetch Admins
    const adminsRes = await fetch("https://diu-routinee-default-rtdb.firebaseio.com/admins.json", { cache: "no-store" });
    const adminsData = adminsRes.ok ? await adminsRes.json() : {};
    const admins = Object.values(adminsData || {}) as any[];
    const adminEmails = admins.filter(a => a?.email).map(a => a.email.toLowerCase());

    const resultUsers = authUsers.map(user => {
      const email = user.email ? user.email.toLowerCase() : "";
      const isFaculty = teacherEmails.includes(email);
      const isCR = crEmails.includes(email);
      const isAdmin = adminEmails.includes(email);

      let role = "Other";
      if (isAdmin) role = "Admin";
      else if (isFaculty) role = "Faculty";
      else if (isCR) role = "CR";

      return {
        ...user,
        role
      };
    });

    return NextResponse.json({ users: resultUsers });
  } catch (error: any) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch users" },
      { status: 500 }
    );
  }
}
