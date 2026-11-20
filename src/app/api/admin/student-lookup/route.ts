import { NextRequest, NextResponse } from "next/server";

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

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const rawId = searchParams.get("studentId") || searchParams.get("id");
  const teacherUsername = searchParams.get("teacherUsername") || undefined;
  const teacherPassword = searchParams.get("teacherPassword") || undefined;
  const teacherToken = searchParams.get("teacherToken") || undefined;

  if (!rawId) {
    return NextResponse.json(
      { success: false, error: "studentId query parameter is required" },
      { status: 400 }
    );
  }

  const studentId = normalizeStudentId(rawId);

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
      return NextResponse.json(
        {
          success: false,
          error:
            "No student found with this ID in DIU database. Please verify the ID format (e.g. 262-35-573 or 252-15-579).",
          teacherAuthError: activeToken ? undefined : teacherAuthError,
        },
        { status: 404 }
      );
    }

    // Determine photo source:
    let photoUrl: string | null = null;
    let photoStatus: "found" | "not_found" | "missing" = "missing";

    if (teacherPhotoBase64) {
      photoUrl = teacherPhotoBase64.startsWith("data:")
        ? teacherPhotoBase64
        : `data:image/jpeg;base64,${teacherPhotoBase64}`;
      photoStatus = "found";
    } else if (adminData?.photo && typeof adminData.photo === "string") {
      const raw = adminData.photo.trim();
      if (raw === "ZmlsZSBub3QgZm91bmQ=") {
        photoStatus = "not_found";
      } else if (raw.length > 50) {
        photoUrl = raw.startsWith("data:") ? raw : `data:image/jpeg;base64,${raw}`;
        photoStatus = "found";
      }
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
    const rawId = body?.studentId || body?.id;
    if (!rawId) {
      return NextResponse.json(
        { success: false, error: "studentId is required in request body" },
        { status: 400 }
      );
    }
    const studentId = normalizeStudentId(rawId);

    const url = new URL(request.url);
    url.searchParams.set("studentId", studentId);
    if (body?.teacherUsername) url.searchParams.set("teacherUsername", body.teacherUsername);
    if (body?.teacherPassword) url.searchParams.set("teacherPassword", body.teacherPassword);
    if (body?.teacherToken) url.searchParams.set("teacherToken", body.teacherToken);

    return GET(new NextRequest(url));
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Invalid JSON request" },
      { status: 400 }
    );
  }
}
