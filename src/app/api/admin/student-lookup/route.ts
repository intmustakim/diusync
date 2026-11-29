import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Format raw student ID to standard DIU format (e.g., "252-15-579" or "262-35-573")
 */
function normalizeStudentId(input: string): string {
  const trimmed = input.trim();
  if (trimmed.includes("-")) return trimmed;
  // If provided as 25215579 or 26235573 (8 or 9 digits) -> 262-35-573
  if (/^\d{8,10}$/.test(trimmed)) {
    const sem = trimmed.slice(0, 3);
    const dept = trimmed.slice(3, 5);
    const num = trimmed.slice(5);
    return `${sem}-${dept}-${num}`;
  }
  return trimmed;
}

/**
 * Detect if input looks like a phone number (e.g. 017..., +8801..., 8801..., 11 digits)
 */
function isPhoneNumber(input: string): boolean {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+8801") || trimmed.startsWith("8801") || trimmed.startsWith("01")) {
    return digits.length >= 10 && digits.length <= 14;
  }
  return digits.length === 11 && digits.startsWith("01");
}

/**
 * Normalize phone number to standard 11 digits (e.g. "01340942325")
 */
function normalizePhone(raw: string): string {
  if (!raw) return "";
  let digits = String(raw).replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length >= 13) {
    digits = digits.slice(2);
  } else if (digits.length === 10 && digits.startsWith("1")) {
    digits = "0" + digits;
  }
  return digits;
}

/**
 * In-memory token cache for Teacher Portal session
 */
let cachedTeacherToken: { token: string; expiresAt: number; userKey: string } | null = null;

async function getTeacherAccessToken(
  username?: string,
  password?: string
): Promise<{ token: string | null; error?: string }> {
  const user = username || process.env.DIU_TEACHER_USERNAME || process.env.DIU_TEACHER_INITIAL;
  const pass = password || process.env.DIU_TEACHER_PASSWORD;

  if (!user || !pass) {
    return { token: null, error: "Teacher credentials not configured" };
  }

  const userKey = `${user}:${pass}`;

  // Use cached token if valid for more than 5 minutes for this user
  if (
    cachedTeacherToken &&
    cachedTeacherToken.userKey === userKey &&
    Date.now() < cachedTeacherToken.expiresAt
  ) {
    return { token: cachedTeacherToken.token };
  }

  try {
    const res = await fetch("https://apimentoring.diu.edu.bd/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: user, password: pass }),
    });

    const data = await res.json();
    if (data && data.message === "success" && data.accessToken) {
      cachedTeacherToken = {
        token: data.accessToken,
        userKey,
        expiresAt: Date.now() + 2 * 60 * 60 * 1000, // 2 hours
      };
      return { token: data.accessToken };
    }

    return {
      token: null,
      error: data?.message || "Invalid teacher username or password on apimentoring.diu.edu.bd",
    };
  } catch (e: any) {
    console.warn("Failed to login to DIU Teacher Portal:", e);
    return { token: null, error: e?.message || "Failed to reach apimentoring.diu.edu.bd" };
  }
}

/**
 * Check Firebase RTDB for an existing cached student photo
 */
async function getCachedStudentPhoto(studentId: string): Promise<string | null> {
  if (!adminDb || !studentId) return null;
  try {
    const safeKey = studentId.replace(/[.#$[\]]/g, "_");
    const photoSnap = await adminDb.ref(`student_photos/${safeKey}`).once("value");
    const val = photoSnap.val();
    if (val && typeof val === "string" && val.length > 50) {
      return val;
    }
    const studentSnap = await adminDb.ref(`cached_students/${safeKey}/photo`).once("value");
    const sVal = studentSnap.val();
    if (sVal && typeof sVal === "string" && sVal.length > 50) {
      return sVal;
    }
  } catch (err) {
    console.warn("Error getting cached student photo:", err);
  }
  return null;
}

/**
 * Fetch a student photo directly from DIU Student Portal API (gateway7.diu.edu.bd)
 * using a student portal document code (e.g. "FILE0000265091") and bearer token.
 */
async function fetchStudentPortalDocument(
  docCode: string,
  token: string
): Promise<{ photoUrl: string | null; error?: string }> {
  if (!docCode || !token) return { photoUrl: null, error: "Missing document code or token" };
  const cleanToken = token.trim().replace(/^Bearer\s+/i, "");
  const cleanCode = docCode.trim();

  try {
    const res = await fetch(
      `https://gateway7.diu.edu.bd/api/student/portal/student/document/find?code=${encodeURIComponent(
        cleanCode
      )}`,
      {
        headers: {
          Authorization: `Bearer ${cleanToken}`,
          Accept: "*/*",
          Origin: "https://studentportal.diu.edu.bd",
          Referer: "https://studentportal.diu.edu.bd/",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      }
    );

    if (res.ok) {
      const arrayBuffer = await res.arrayBuffer();
      if (arrayBuffer.byteLength > 50) {
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        const photoUrl = `data:image/jpeg;base64,${base64}`;
        return { photoUrl };
      }
    }
    return { photoUrl: null, error: `Student portal returned status ${res.status}` };
  } catch (err: any) {
    console.warn("Failed fetching document from gateway7.diu.edu.bd:", err);
    return { photoUrl: null, error: err?.message || "Failed to reach gateway7.diu.edu.bd" };
  }
}

/**
 * Fetch student account metadata from Student Portal API to discover the profile document code
 */
async function fetchStudentPortalAccount(
  token: string
): Promise<{ studentId?: string; docCode?: string; error?: string } | null> {
  if (!token) return null;
  const cleanToken = token.trim().replace(/^Bearer\s+/i, "");
  try {
    const res = await fetch("https://gateway7.diu.edu.bd/api/student/portal/student/account", {
      headers: {
        Authorization: `Bearer ${cleanToken}`,
        Accept: "application/json, text/plain, */*",
        Origin: "https://studentportal.diu.edu.bd",
        Referer: "https://studentportal.diu.edu.bd/dashboard",
      },
    });
    if (res.ok) {
      const data = await res.json();
      return {
        studentId: data?.studentId || data?.id,
        docCode: data?.documentCode || data?.photoCode || data?.photoDocumentCode,
      };
    }
  } catch (err) {
    console.warn("Failed fetching student portal account info:", err);
  }
  return null;
}

/**
 * Search Firebase RTDB across multiple collections to resolve a phone number to student ID or profile
 */
async function resolvePhoneToStudent(
  cleanPhone: string
): Promise<{ studentId?: string; directRecord?: any; isTeacher?: boolean; source?: string }> {
  if (!adminDb) return {};

  try {
    // 1. Direct phone index lookup (fastest)
    const idxSnap = await adminDb.ref(`student_phone_index/${cleanPhone}`).once("value");
    const idxVal = idxSnap.val();
    if (idxVal && typeof idxVal === "string") {
      return { studentId: idxVal, source: "Indexed student phone record" };
    }

    // 2. Cached students lookup
    const cacheSnap = await adminDb.ref("cached_students").once("value");
    const cached = cacheSnap.val() || {};
    for (const [id, s] of Object.entries(cached) as [string, any][]) {
      if (!s) continue;
      const phones = [
        normalizePhone(s.phone || ""),
        normalizePhone(s.parents?.fatherPhone || ""),
        normalizePhone(s.parents?.motherPhone || ""),
        normalizePhone(s.guardian?.phone || ""),
      ];
      if (phones.includes(cleanPhone)) {
        return {
          studentId: s.studentId || id,
          directRecord: s,
          source: "Cached student directory",
        };
      }
    }

    // 3. Class Representative (CR) requests directory
    const crSnap = await adminDb.ref("crRequests").once("value");
    const cr = crSnap.val() || {};
    for (const [, req] of Object.entries(cr) as [string, any][]) {
      if (!req) continue;
      const p1 = normalizePhone(req.personalPhone || "");
      const p2 = normalizePhone(req.personalWhatsapp || "");
      const p3 = normalizePhone(req.telegramNumber || "");
      if (p1 === cleanPhone || p2 === cleanPhone || p3 === cleanPhone) {
        if (req.studentId && typeof req.studentId === "string" && req.studentId.trim().length >= 6) {
          return { studentId: req.studentId.trim(), source: "Verified CR records" };
        }
      }
    }

    // 4. App users directory
    const uSnap = await adminDb.ref("app_users").once("value");
    const users = uSnap.val() || {};
    for (const [, u] of Object.entries(users) as [string, any][]) {
      if (!u) continue;
      if (normalizePhone(u.phone || "") === cleanPhone) {
        if (u.studentId && typeof u.studentId === "string" && u.studentId.trim().length >= 6) {
          return { studentId: u.studentId.trim(), source: "Registered campus user" };
        }
        const mEmail = (u.email || "").match(/(\d{2,3}-\d{2}-\d{3,5})/);
        if (mEmail) return { studentId: mEmail[1], source: "Registered campus user" };
        const mName = (u.displayName || "").match(/(\d{2,3}-\d{2}-\d{3,5})/);
        if (mName) return { studentId: mName[1], source: "Registered campus user" };
      }
    }

    // 5. Teachers & Faculty directory
    const tSnap = await adminDb.ref("teachers").once("value");
    const teachers = tSnap.val() || {};
    for (const [dept, tMap] of Object.entries(teachers) as [string, any][]) {
      if (tMap && typeof tMap === "object") {
        for (const [init, t] of Object.entries(tMap) as [string, any][]) {
          if (t && normalizePhone(t.number || "") === cleanPhone) {
            return {
              isTeacher: true,
              source: "DIU Faculty & Teachers Directory",
              directRecord: {
                studentId: t.initial || "FACULTY",
                name: t.name || init || "Faculty Member",
                email: t.email || "",
                phone: t.number || cleanPhone,
                department: {
                  name: (t.department || dept || "").toUpperCase(),
                  code: (t.department || dept || "").toUpperCase(),
                },
                program: {
                  name: `${t.designation || "Faculty"} — Dept. of ${(t.department || dept || "").toUpperCase()}`,
                  shortName: t.initial || "",
                },
                faculty: {
                  name: "Daffodil International University",
                  shortName: "DIU",
                },
                shift: "FACULTY",
                batch: t.designation || "Faculty",
                photo: t.photoURL || null,
                address: {},
                parents: {},
              },
            };
          }
        }
      }
    }

    // 6. Blood Donors directory
    const bSnap = await adminDb.ref("blood_donors").once("value");
    const donors = bSnap.val() || {};
    for (const [, d] of Object.entries(donors) as [string, any][]) {
      if (!d) continue;
      if (normalizePhone(d.phone || "") === cleanPhone) {
        return {
          source: "DIU Blood Donors Directory",
          directRecord: {
            studentId: "DONOR",
            name: d.name || "Campus Blood Donor",
            email: "",
            phone: d.phone || cleanPhone,
            bloodGroup: d.bloodGroup || "",
            batch: d.batch || "",
            department: {
              name: (d.department || "").toUpperCase(),
              code: (d.department || "").toUpperCase(),
            },
            program: {
              name: `Blood Donor (Batch ${d.batch || "N/A"})`,
              shortName: d.department || "",
            },
            faculty: {
              name: "Daffodil International University",
              shortName: "DIU",
            },
            shift: "DAY",
            address: {},
            parents: {},
          },
        };
      }
    }
  } catch (err) {
    console.warn("Failed searching RTDB for phone:", err);
  }

  return {};
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const rawQuery = (
    searchParams.get("query") ||
    searchParams.get("studentId") ||
    searchParams.get("phone") ||
    searchParams.get("id") ||
    ""
  ).trim();

  const teacherUsername = searchParams.get("teacherUsername") || undefined;
  const teacherPassword = searchParams.get("teacherPassword") || undefined;
  const teacherToken = searchParams.get("teacherToken") || undefined;
  const portalToken =
    searchParams.get("portalToken") ||
    request.headers.get("x-diu-portal-token") ||
    process.env.DIU_STUDENT_PORTAL_TOKEN ||
    undefined;
  const docCode = searchParams.get("docCode") || undefined;

  if (!rawQuery) {
    return NextResponse.json(
      { success: false, error: "studentId or phone number query parameter is required" },
      { status: 400 }
    );
  }

  const isPhone = isPhoneNumber(rawQuery);
  let studentId: string | null = null;
  let directResult: any = null;

  if (isPhone) {
    const cleanPhone = normalizePhone(rawQuery);
    const resolved = await resolvePhoneToStudent(cleanPhone);

    if (resolved.directRecord && (resolved.isTeacher || !resolved.studentId)) {
      directResult = resolved.directRecord;
    } else if (resolved.studentId) {
      studentId = normalizeStudentId(resolved.studentId);
    } else {
      return NextResponse.json(
        {
          success: false,
          error: `No student or campus user found registered with phone number "${rawQuery}". Please verify the number or try searching by Student ID.`,
        },
        { status: 404 }
      );
    }
  } else {
    studentId = normalizeStudentId(rawQuery);
  }

  // If we already have a direct faculty or donor record that has no student ID to query
  if (directResult && !studentId) {
    return NextResponse.json({
      success: true,
      source: "DIU Campus Directory",
      teacherPortalConnected: false,
      photoStatus: directResult.photo ? "found" : "not_found",
      data: directResult,
    });
  }

  if (!studentId) {
    return NextResponse.json(
      { success: false, error: "Could not determine a valid student ID from input" },
      { status: 400 }
    );
  }

  try {
    // 1. Try DIU Teacher & Mentoring Portal first
    let activeToken = teacherToken || null;
    let teacherAuthError: string | undefined = undefined;

    if (!activeToken && (teacherUsername || process.env.DIU_TEACHER_INITIAL || process.env.DIU_TEACHER_USERNAME)) {
      const authResult = await getTeacherAccessToken(teacherUsername, teacherPassword);
      activeToken = authResult.token;
      teacherAuthError = authResult.error;
    }

    let teacherStudentData: any = null;
    let teacherPhotoBase64: string | null = null;
    let studentResultSummary: any = null;
    let studentSgpaList: any[] = [];

    if (activeToken) {
      // Try panelAccess/v3/singleStudentDetails
      try {
        const teacherRes = await fetch(
          `https://apimentoring.diu.edu.bd/panelAccess/v3/singleStudentDetails?studentId=${encodeURIComponent(
            studentId
          )}`,
          {
            headers: {
              accesstoken: activeToken,
              "Content-Type": "application/json",
              Accept: "application/json, text/plain, */*",
            },
          }
        );
        if (teacherRes.ok) {
          const tJson = await teacherRes.json();
          if (tJson && tJson.status === true && tJson.data) {
            teacherStudentData = tJson.data;
          }
        }
      } catch (err) {
        console.warn("Teacher portal panelAccess error:", err);
      }

      // If not found in panelAccess, try teacherAccess/singleStudentDetails
      if (!teacherStudentData) {
        try {
          const teacherRes2 = await fetch(
            `https://apimentoring.diu.edu.bd/teacherAccess/singleStudentDetails?studentId=${encodeURIComponent(
              studentId
            )}`,
            {
              headers: {
                accesstoken: activeToken,
                "Content-Type": "application/json",
                Accept: "application/json, text/plain, */*",
              },
            }
          );
          if (teacherRes2.ok) {
            const tJson2 = await teacherRes2.json();
            if (tJson2 && tJson2.status === true && tJson2.data) {
              teacherStudentData = tJson2.data;
            } else if (tJson2 && tJson2.studentId) {
              teacherStudentData = tJson2;
            }
          }
        } catch (err) {
          console.warn("Teacher portal teacherAccess error:", err);
        }
      }

      // Check if student photo is already embedded in teacher data
      if (teacherStudentData?.photo?.studentPhoto && typeof teacherStudentData.photo.studentPhoto === "string") {
        const p = teacherStudentData.photo.studentPhoto.trim();
        if (p !== "ZmlsZSBub3QgZm91bmQ=" && p.length > 50) {
          teacherPhotoBase64 = p;
        }
      }

      // If no photo embedded, try fetching by personId via teacherAccess/singleStudentPhotograph
      const personId =
        teacherStudentData?.photo?.personId ||
        teacherStudentData?.personId ||
        teacherStudentData?.PERSON_ID;

      if (!teacherPhotoBase64 && personId) {
        try {
          const photoRes = await fetch(
            `https://apimentoring.diu.edu.bd/teacherAccess/singleStudentPhotograph?personId=${encodeURIComponent(
              personId
            )}`,
            {
              headers: {
                accesstoken: activeToken,
                Accept: "text/plain, */*",
              },
            }
          );
          if (photoRes.ok) {
            const photoText = await photoRes.text();
            if (photoText && photoText.trim() !== "ZmlsZSBub3QgZm91bmQ=" && photoText.length > 50) {
              teacherPhotoBase64 = photoText.trim();
            }
          }
        } catch (err) {
          console.warn("Teacher portal photograph endpoint error:", err);
        }
      }

      // Fetch Academic Results & CGPA from Teacher Portal
      try {
        const resSum = await fetch(
          `https://apimentoring.diu.edu.bd/panelAccess/singleStudentResultSummery?studentId=${encodeURIComponent(
            studentId
          )}`,
          {
            headers: {
              accesstoken: activeToken,
              Accept: "application/json, text/plain, */*",
            },
          }
        );
        if (resSum.ok) {
          studentResultSummary = await resSum.json();
        }
      } catch (err) {
        console.warn("Teacher portal result summary error:", err);
      }

      try {
        const resSgpa = await fetch(
          `https://apimentoring.diu.edu.bd/panelAccess/singleStudentSgpaList?studentId=${encodeURIComponent(
            studentId
          )}`,
          {
            headers: {
              accesstoken: activeToken,
              Accept: "application/json, text/plain, */*",
            },
          }
        );
        if (resSgpa.ok) {
          const sJson = await resSgpa.json();
          if (Array.isArray(sJson)) {
            studentSgpaList = sJson;
          }
        }
      } catch (err) {
        console.warn("Teacher portal SGPA list error:", err);
      }
    }

    // 2. Direct Central Administration Gateway (Fallback if teacher portal not connected or missing record)
    let adminData: any = null;
    try {
      const adminApiUrl = `https://apicertificateverify.diu.edu.bd/convocation?studentId=${encodeURIComponent(
        studentId
      )}&userName=54ry8gLXuB0r58&password=e4y56Wu67ujGFPOhtg`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);

      const res = await fetch(adminApiUrl, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
      });

      clearTimeout(timeout);

      if (res.ok) {
        const d = await res.json();
        if (d && d.status !== false && d.firstName) {
          adminData = d;
        }
      }
    } catch (err) {
      console.warn("Central admin API fetch error:", err);
    }

    if (!teacherStudentData && !adminData) {
      const notFoundMessage = isPhone
        ? `Student ID "${studentId}" (resolved from phone "${rawQuery}") was not found in DIU central records.`
        : `No student found with ID "${studentId}" in DIU database. Please verify the ID format (e.g. 262-35-573 or 252-15-579).`;

      return NextResponse.json(
        {
          success: false,
          error: notFoundMessage,
          teacherAuthError: activeToken ? undefined : teacherAuthError,
        },
        { status: 404 }
      );
    }

    // Determine photo source:
    let photoUrl: string | null = null;
    let photoStatus: "found" | "not_found" | "missing" = "missing";

    // Tier 1: Teacher portal embedded base64 photo
    if (teacherPhotoBase64) {
      photoUrl = teacherPhotoBase64.startsWith("data:")
        ? teacherPhotoBase64
        : `data:image/jpeg;base64,${teacherPhotoBase64}`;
      photoStatus = "found";
    }

    // Tier 2: Student portal gateway7 document fetch (if portalToken provided)
    if (!photoUrl && (portalToken || process.env.DIU_STUDENT_PORTAL_TOKEN)) {
      const activePortalToken = portalToken || process.env.DIU_STUDENT_PORTAL_TOKEN;
      if (activePortalToken) {
        let codeToFetch = docCode;
        if (!codeToFetch) {
          const accInfo = await fetchStudentPortalAccount(activePortalToken);
          codeToFetch = accInfo?.docCode;
        }
        if (codeToFetch) {
          const portalRes = await fetchStudentPortalDocument(codeToFetch, activePortalToken);
          if (portalRes.photoUrl) {
            photoUrl = portalRes.photoUrl;
            photoStatus = "found";
          }
        }
      }
    }

    // Tier 3: Central administration / Convocation API
    if (!photoUrl && adminData?.photo && typeof adminData.photo === "string") {
      const raw = adminData.photo.trim();
      if (raw !== "ZmlsZSBub3QgZm91bmQ=" && raw.length > 50) {
        photoUrl = raw.startsWith("data:") ? raw : `data:image/jpeg;base64,${raw}`;
        photoStatus = "found";
      }
    }

    // Tier 4: Cached student photo from Firebase RTDB (from previous sync or verified student record)
    if (!photoUrl && studentId) {
      const cached = await getCachedStudentPhoto(studentId);
      if (cached && cached.length > 50) {
        photoUrl = cached.startsWith("data:") ? cached : `data:image/jpeg;base64,${cached}`;
        photoStatus = "found";
      }
    }

    if (!photoUrl) {
      photoStatus = "not_found";
    }

    const t = teacherStudentData || {};
    const a = adminData || {};

    // Extract Academic CGPA / Results
    const cgpa =
      studentResultSummary?.CGPA_ON_COMPLETED_CREDIT !== undefined &&
      studentResultSummary?.CGPA_ON_COMPLETED_CREDIT !== null
        ? Number(studentResultSummary.CGPA_ON_COMPLETED_CREDIT)
        : null;

    const creditsCompleted =
      studentResultSummary?.CREDIT_COMPLETED !== undefined &&
      studentResultSummary?.CREDIT_COMPLETED !== null
        ? Number(studentResultSummary.CREDIT_COMPLETED)
        : null;

    const creditsTaken =
      studentResultSummary?.CUMM_CREDIT_TAKEN !== undefined &&
      studentResultSummary?.CUMM_CREDIT_TAKEN !== null
        ? Number(studentResultSummary.CUMM_CREDIT_TAKEN)
        : null;

    const sgpaList = Array.isArray(studentSgpaList)
      ? studentSgpaList.map((s: any) => ({
          semesterId: String(s.SEMESTER_ID || ""),
          creditTaken: Number(s.SEM_CREDIT_TAKEN || 0),
          creditEarned: Number(s.SEM_CREDIT_EARNED || 0),
          sgpa: Number(s.SGPA || 0),
        }))
      : [];

    const mergedStudent = {
      studentId: a.studentId || t.STUDENT_ID || t.studentId || studentId,
      personId: a.personId || t.PERSON_ID || t.photo?.personId || "",
      name: (a.firstName || t.NAME || t.FIRST_NAME || t.studentName || "").trim(),
      email: a.email || t.EMAIL || t.studentEmail || (studentId ? `${studentId}@diu.edu.bd` : ""),
      phone: a.mobile || t.MOBILE || t.studentMobile || "",
      bloodGroup: a.bloodGroup || t.BLOOD_GROUP || "",
      birthDate: a.birthDate || t.DOB || "",
      batch: a.batchNo || t.BATCH_NO || t.batch || "",
      semesterId: a.semesterId || t.SEMESTER_ID || "",
      shift: a.shift || t.SHIFT || "DAY",
      department: {
        id: a.departmentId || t.DEPARTMENT_ID || "",
        name: a.departmentName || t.DEPARTMENT_NAME || "",
        code: a.deptShortName || t.DEPT_SHORT_NAME || "",
      },
      program: {
        id: a.programId || t.PROGRAM_ID || "",
        name: a.programName || t.PROGRAM_NAME || "",
        shortName: a.progShortName || t.PROG_SHORT_NAME || "",
      },
      faculty: {
        id: a.facultyId || t.FACULTY_ID || "",
        name: a.facultyName || t.FACULTY_NAME || "",
        shortName: a.facShortName || t.FAC_SHORT_NAME || "",
      },
      parents: {
        fatherName: a.fatherName || t.FATHER_NAME || "",
        fatherPhone: a.fatherMobile || t.FATHER_MOBILE || "",
        motherName: a.motherName || t.MOTHER_NAME || "",
        motherPhone: a.motherMobile || t.MOTHER_MOBILE || "",
      },
      guardian: {
        name: a.localGuardianName || t.GUARDIAN_NAME || "",
        phone: a.localGuardianMobile || t.GUARDIAN_MOBILE || "",
      },
      address: {
        present: a.presentHouse || t.PRESENT_ADDRESS || "",
        permanent: a.permanentHouse || t.PERMANENT_ADDRESS || "",
      },
      photo: photoUrl,
      academic: {
        cgpa,
        creditsCompleted,
        creditsTaken,
        sgpaList,
      },
    };

    // Automatically index and cache to Firebase RTDB for instant future lookups by phone or ID
    if (adminDb && mergedStudent.studentId) {
      try {
        const updates: Record<string, any> = {};
        const safeIdKey = mergedStudent.studentId.replace(/[.#$[\]]/g, "_");
        updates[`cached_students/${safeIdKey}`] = mergedStudent;
        if (photoUrl) {
          updates[`student_photos/${safeIdKey}`] = photoUrl;
        }

        const phonesToIndex = [
          mergedStudent.phone,
          mergedStudent.parents?.fatherPhone,
          mergedStudent.parents?.motherPhone,
          mergedStudent.guardian?.phone,
        ];

        for (const p of phonesToIndex) {
          const np = normalizePhone(p || "");
          if (np.length >= 10) {
            updates[`student_phone_index/${np}`] = mergedStudent.studentId;
          }
        }

        adminDb.ref().update(updates).catch((err) => {
          console.warn("Non-fatal background indexing warning:", err?.message);
        });
      } catch (cacheErr) {
        console.warn("Cache indexing skipped:", cacheErr);
      }
    }

    return NextResponse.json({
      success: true,
      source: teacherStudentData
        ? "DIU Teacher & Mentoring Portal (apimentoring.diu.edu.bd)"
        : "DIU Central Student Database",
      teacherPortalConnected: Boolean(activeToken && teacherStudentData),
      photoStatus,
      data: mergedStudent,
    });
  } catch (error: any) {
    console.error("DIU Student lookup error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to reach DIU student servers.",
      },
      { status: 502 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Check for photo update/sync action
    if (body?.action === "updatePhoto" || body?.action === "syncPhoto") {
      const rawId = body?.studentId || body?.id;
      if (!rawId) {
        return NextResponse.json(
          { success: false, error: "studentId is required for photo update" },
          { status: 400 }
        );
      }
      const studentId = normalizeStudentId(rawId);
      const safeIdKey = studentId.replace(/[.#$[\]]/g, "_");

      let newPhoto: string | null = null;

      if (body?.photo && typeof body.photo === "string" && body.photo.length > 50) {
        newPhoto = body.photo.startsWith("data:") ? body.photo : `data:image/jpeg;base64,${body.photo}`;
      } else if (body?.docCode && body?.portalToken) {
        const portalRes = await fetchStudentPortalDocument(body.docCode, body.portalToken);
        if (portalRes.photoUrl) {
          newPhoto = portalRes.photoUrl;
        } else {
          return NextResponse.json(
            { success: false, error: portalRes.error || "Failed to fetch document from student portal" },
            { status: 502 }
          );
        }
      }

      if (!newPhoto) {
        return NextResponse.json(
          { success: false, error: "Valid photo string or docCode with portalToken is required" },
          { status: 400 }
        );
      }

      if (adminDb) {
        const updates: Record<string, any> = {};
        updates[`student_photos/${safeIdKey}`] = newPhoto;
        updates[`cached_students/${safeIdKey}/photo`] = newPhoto;
        await adminDb.ref().update(updates);
      }

      return NextResponse.json({
        success: true,
        studentId,
        photoUrl: newPhoto,
        message: "Student photo updated and cached successfully",
      });
    }

    const rawQuery = body?.query || body?.studentId || body?.phone || body?.id;
    if (!rawQuery) {
      return NextResponse.json(
        { success: false, error: "query, studentId, or phone is required in request body" },
        { status: 400 }
      );
    }

    const url = new URL(request.url);
    url.searchParams.set("query", String(rawQuery));
    if (body?.teacherUsername) url.searchParams.set("teacherUsername", body.teacherUsername);
    if (body?.teacherPassword) url.searchParams.set("teacherPassword", body.teacherPassword);
    if (body?.teacherToken) url.searchParams.set("teacherToken", body.teacherToken);
    if (body?.portalToken) url.searchParams.set("portalToken", body.portalToken);
    if (body?.docCode) url.searchParams.set("docCode", body.docCode);

    return GET(new NextRequest(url));
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Invalid JSON request" },
      { status: 400 }
    );
  }
}
