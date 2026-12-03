"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut, updateProfile } from "firebase/auth";
import { ref, onValue, update } from "firebase/database";
import { SiteFooter } from "@/components/SiteFooter";
import { uploadImageSafe } from "@/lib/image-upload";
import { ShieldCheck, LogIn } from "lucide-react";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";
import { usePersonalization } from "@/hooks/use-personalization";
import { useLiveVersionId, useClasses } from "@/lib/db";
import "./profile.css";

const DEPARTMENTS = [
  "SWE – Software Engineering",
  "CSE – Computer Science and Engineering",
  "EEE – Electrical and Electronic Engineering",
  "FNB – Finance and Banking",
  "THM – Tourism & Hospitality Management",
];

const PREFS_KEY = "diusync-profile-prefs";

function ini(n: string): string {
  if (!n || !n.trim()) return "U";
  const a = n.trim().split(/\s+/);
  return (
    a
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w.charAt(0))
      .join("")
      .toUpperCase() || "U"
  );
}

function resolveDeptOptionIndex(rawDept: string | undefined): number {
  if (!rawDept) return 0;
  const clean = rawDept.trim().toLowerCase();
  if (clean === "f-b" || clean === "fnb" || clean.includes("finance")) return 3;
  const idx = DEPARTMENTS.findIndex((d) => {
    const code = d.split(" \u2013 ")[0].toLowerCase();
    return clean === code || d.toLowerCase().includes(clean);
  });
  return idx >= 0 ? idx : 0;
}

function deptOptionToId(opt: string): string {
  const short = (opt.split(/[\s\u2013-]+/)[0] || "swe").trim().toLowerCase();
  return short === "fnb" ? "f-b" : short;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);

  // Profile fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [deptIndex, setDeptIndex] = useState(0);
  const [role, setRole] = useState("Student");
  const [batch, setBatch] = useState("");
  const [section, setSection] = useState("");

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDeptIndex, setEditDeptIndex] = useState(0);
  const [editBatch, setEditBatch] = useState("");
  const [editSection, setEditSection] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{
    pfn?: string;
    pfb?: string;
    pfs?: string;
  }>({});

  // Preferences state
  const [prefs, setPrefs] = useState<{ remind: boolean; notice: boolean }>({
    remind: true,
    notice: true,
  });

  // Upload & crop state
  const [uploadingImage, setUploadingImage] = useState(false);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);

  // Toast state
  const [toastText, setToastText] = useState("");
  const [toastActive, setToastActive] = useState(false);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live course count & routine links
  const { savedRoutine, savedTeacher } = usePersonalization();
  const activeDeptId =
    savedRoutine?.department || deptOptionToId(DEPARTMENTS[deptIndex]);
  const activeBatch = savedRoutine?.batch || batch;
  const activeSection = savedRoutine?.section || section;
  const { versionId } = useLiveVersionId(activeDeptId);
  const { classes } = useClasses(
    versionId,
    activeBatch || null,
    activeSection || null
  );

  const courseCount = useMemo(() => {
    if (!classes || classes.length === 0) return 0;
    const codes = new Set<string>();
    classes.forEach((c) => {
      if (c.courseCode) codes.add(c.courseCode);
    });
    return codes.size;
  }, [classes]);

  const showToast = (msg: string) => {
    setToastText(msg);
    setToastActive(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastActive(false);
    }, 2400);
  };

  useEffect(() => {
    try {
      const savedPrefs = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      if (savedPrefs && typeof savedPrefs === "object") {
        setPrefs((prev) => ({ ...prev, ...savedPrefs }));
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  useEffect(() => {
    let unsubscribeDb: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setAuthLoading(false);
      if (unsubscribeDb) {
        unsubscribeDb();
        unsubscribeDb = undefined;
      }

      if (currentUser) {
        setUser(currentUser);
        const fallbackName =
          currentUser.displayName ||
          currentUser.email?.split("@")[0] ||
          "DIU Student";
        setName(fallbackName);
        setEditName(fallbackName);
        setEmail(currentUser.email || "");

        const requestsRef = ref(db, "crRequests");
        unsubscribeDb = onValue(
          requestsRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const data = snapshot.val();
              const reqEntry = Object.entries(data).find(
                ([, val]: any) =>
                  (val?.userEmail || val?.email || "").toLowerCase() ===
                  (currentUser.email || "").toLowerCase()
              );

              if (reqEntry) {
                const [id, val] = reqEntry;
                const myReq = val as any;
                setProfileData({ id, ...myReq });
                const resolvedCrName = myReq.userName || myReq.name;
                if (resolvedCrName) {
                  setName(resolvedCrName);
                  setEditName(resolvedCrName);
                }
                if (myReq.department) {
                  const matchedIdx = resolveDeptOptionIndex(myReq.department);
                  setDeptIndex(matchedIdx);
                  setEditDeptIndex(matchedIdx);
                }
                if (myReq.batch) {
                  setBatch(myReq.batch);
                  setEditBatch(myReq.batch);
                }
                if (myReq.section) {
                  setSection(myReq.section);
                  setEditSection(myReq.section);
                }
                if (String(myReq.status || "").toLowerCase() === "approved") {
                  setRole("Class Representative");
                } else {
                  setRole("Student");
                }
              } else {
                setProfileData(null);
                setRole("Student");
              }
            } else {
              setProfileData(null);
              setRole("Student");
            }
          },
          (err) => {
            console.warn("Profile crRequests listener error:", err);
          }
        );
      } else {
        setUser(null);
        setProfileData(null);
        setName("");
        setEmail("");
        setDeptIndex(0);
        setRole("Student");
        setBatch("");
        setSection("");
        setIsEditing(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDb) unsubscribeDb();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleStartEdit = () => {
    setEditName(name);
    setEditDeptIndex(deptIndex);
    setEditBatch(batch);
    setEditSection(section);
    setErrors({});
    setIsEditing(true);
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 50);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setErrors({});
  };

  const handleSaveEdit = async () => {
    const n = editName.trim();
    const b = editBatch.trim();
    const s = editSection.trim();
    const digitsOnly = b
      .split("")
      .filter((c) => c >= "0" && c <= "9")
      .join("");

    const nextErr: { pfn?: string; pfb?: string; pfs?: string } = {};
    if (n.split(" ").filter(Boolean).length < 2) {
      nextErr.pfn = "Enter your full name.";
    }
    if (digitsOnly.length < 1 || digitsOnly.length > 3 || digitsOnly !== b) {
      nextErr.pfb = "Enter a batch number, e.g. 48.";
    }
    if (!s || s.length > 6) {
      nextErr.pfs = "Enter your section, e.g. K or ST-A.";
    }

    setErrors(nextErr);
    const firstErrId = nextErr.pfn
      ? "pfn"
      : nextErr.pfb
        ? "pfb"
        : nextErr.pfs
          ? "pfs"
          : null;
    if (firstErrId) {
      document.getElementById(firstErrId)?.focus();
      return;
    }

    const upperSection = s.toUpperCase();
    setSaving(true);
    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: n });
        if (profileData?.id) {
          const normalizedDept = deptOptionToId(DEPARTMENTS[editDeptIndex]);
          await update(ref(db, `crRequests/${profileData.id}`), {
            name: n,
            userName: n,
            batch: b,
            section: upperSection,
            department: normalizedDept,
            updatedAt: Date.now(),
          });
        }
      }
      setName(n);
      setDeptIndex(editDeptIndex);
      setBatch(b);
      setSection(upperSection);
      setIsEditing(false);
      setErrors({});
      showToast("Profile updated");
    } catch (e) {
      console.error("Profile update error:", e);
      showToast("Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      showToast("Use a PNG, JPG or WebP image");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1048576) {
      showToast("Photo must be under 2 MB");
      e.target.value = "";
      return;
    }

    setPendingCropFile(file);
    setCropperOpen(true);
    e.target.value = "";
  };

  const handleCropComplete = async (croppedFile: File) => {
    setUploadingImage(true);
    try {
      const res = await uploadImageSafe(croppedFile);
      if (!res.success || !res.url) {
        throw new Error(res.error || "Failed to upload image");
      }
      const publicUrl = res.url;
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { photoURL: publicUrl });
        if (profileData?.id) {
          await update(ref(db, `crRequests/${profileData.id}`), {
            photoURL: publicUrl,
            userPhoto: publicUrl,
            updatedAt: Date.now(),
          });
        }
        setUser({ ...auth.currentUser, photoURL: publicUrl });
      }
      showToast("Profile photo updated");
    } catch (err) {
      console.error(err);
      showToast("Failed to upload photo");
    } finally {
      setUploadingImage(false);
      setPendingCropFile(null);
    }
  };

  const handleSignOut = async () => {
    if (auth.currentUser) {
      try {
        await signOut(auth);
        setUser(null);
        setName("");
        setEmail("");
        setDeptIndex(0);
        setRole("Student");
        setBatch("");
        setSection("");
        setIsEditing(false);
        showToast("Signed out");
      } catch (err) {
        console.error(err);
        showToast("Sign out failed");
      }
    } else {
      showToast("Signed out");
    }
  };

  const handleTogglePref = (key: "remind" | "notice", checked: boolean) => {
    const next = { ...prefs, [key]: checked };
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failure
    }
    showToast(checked ? "Turned on" : "Turned off");
  };

  const displayName = isEditing ? editName : name;
  const displayDeptIdx = isEditing ? editDeptIndex : deptIndex;
  const displayDeptLabel = DEPARTMENTS[displayDeptIdx] || DEPARTMENTS[0];
  const displayDeptShort = displayDeptLabel.split(" \u2013 ")[0];
  const displayBatch = (isEditing ? editBatch : batch) || "\u2014";
  const displaySection = ((isEditing ? editSection : section) || "\u2014").toUpperCase();
  const isCR = role.toLowerCase().includes("representative");
  const photoSrc = profileData?.userPhoto || profileData?.photoURL || user?.photoURL || "";

  const myRoutineHref = savedRoutine
    ? "/routine/my-routine"
    : savedTeacher
      ? `/teacher/${encodeURIComponent(savedTeacher.department || "all")}/${encodeURIComponent(savedTeacher.initials)}`
      : batch && section
        ? `/routine/${deptOptionToId(DEPARTMENTS[deptIndex])}/${encodeURIComponent(batch)}/${encodeURIComponent(section)}`
        : "/routine";

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* SVG Icon Sprite matching diu-sync-profile.html */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <symbol id="cal" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></symbol>
          <symbol id="cap" viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5" /></symbol>
          <symbol id="arr" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></symbol>
          <symbol id="chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></symbol>
          <symbol id="clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></symbol>
          <symbol id="megaphone" viewBox="0 0 24 24"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" /></symbol>
          <symbol id="user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></symbol>
          <symbol id="back" viewBox="0 0 24 24"><path d="M19 12H5M11 18l-6-6 6-6" /></symbol>
          <symbol id="book" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM20 17v4H6.5" /></symbol>
          <symbol id="users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" /><path d="M2 21a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" /></symbol>
          <symbol id="ck0" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></symbol>
          <symbol id="cm0" viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" /><circle cx="12" cy="13" r="3.5" /></symbol>
          <symbol id="pe0" viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></symbol>
          <symbol id="lo0" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></symbol>
          <symbol id="bg0" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></symbol>
          <symbol id="ls0" viewBox="0 0 24 24"><path d="M10 6h11M10 12h11M10 18h11M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" /></symbol>
          <symbol id="bm0" viewBox="0 0 24 24"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></symbol>
          <symbol id="lk0" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></symbol>
          <symbol id="vf0" viewBox="0 0 24 24"><path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4" /></symbol>
        </defs>
      </svg>

      <main id="top" className="profile-page flex-1 w-full pb-16">
        <div className="w">
          {/* Header Row */}
          <div className="pf-top">
            <button
              type="button"
              className="pf-bk"
              aria-label="Back"
              onClick={() => {
                if (typeof window !== "undefined" && window.history.length > 1) {
                  router.back();
                } else {
                  router.push("/");
                }
              }}
            >
              <svg className="i">
                <use href="#back" />
              </svg>
            </button>
            <h1>Profile</h1>
          </div>

          {authLoading ? (
            <div className="flex flex-col items-center justify-center py-28 text-[var(--muted)]">
              <div className="h-7 w-7 rounded-full border-2 border-[var(--fg)] border-t-transparent animate-spin mb-4" />
              <p className="text-sm font-medium tracking-wide">Loading profile...</p>
            </div>
          ) : !user ? (
            <div className="my-12 max-w-md mx-auto pf-card flex flex-col items-center text-center shadow-lg">
              <div className="w-16 h-16 rounded-[18px] bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-center mb-5 text-[var(--fg)]">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-['Bricolage_Grotesque',sans-serif] tracking-tight mb-2">
                Authentication Required
              </h2>
              <p className="text-sm text-[var(--mut)] leading-relaxed max-w-sm mb-7">
                You are not logged in. Please sign in with your university account or CR credentials to view and manage your profile.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <Link
                  href="/crs"
                  className="btn p flex-1 h-11 text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  Log in
                </Link>
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="btn flex-1 h-11 text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  Back to Home
                </button>
              </div>
            </div>
          ) : (
            <div className="pf-lay">
              {/* Left Identity Card */}
              <aside className="pf-card pf-me" id="me">
                <div className={`pf-avw ${isEditing ? "pf-ed" : ""}`}>
                  <div className="pf-av">
                    {ini(displayName || user?.email?.split("@")[0] || "U")}
                    {photoSrc ? (
                      <img
                        src={photoSrc}
                        alt={displayName || "User"}
                        referrerPolicy="no-referrer"
                      />
                    ) : null}
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                  />
                  <button
                    type="button"
                    className="pf-cm"
                    aria-label="Change photo"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                  >
                    <svg className="i">
                      <use href="#cm0" />
                    </svg>
                  </button>
                </div>

                <h2>{displayName || " "}</h2>
                <p className="pf-em">{email || "No email available"}</p>

                <div className="pf-bd">
                  <span className={`pf-b ${isCR ? "v" : ""}`}>
                    <svg className="i">
                      <use href="#vf0" />
                    </svg>
                    {role || "Student"}
                  </span>
                  <span className="pf-b">{displayDeptShort}</span>
                </div>

                <div className="pf-ts">
                  <div>
                    <small>Batch</small>
                    <b>{displayBatch}</b>
                  </div>
                  <div>
                    <small>Section</small>
                    <b>{displaySection}</b>
                  </div>
                </div>

                {isEditing ? (
                  <div className="pf-r2">
                    <button
                      type="button"
                      className="pf-bt"
                      id="cn"
                      onClick={handleCancelEdit}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="pf-bt p"
                      id="sv"
                      onClick={handleSaveEdit}
                      disabled={saving}
                    >
                      <svg className="i">
                        <use href="#ck0" />
                      </svg>
                      {saving ? "Saving..." : "Save"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="pf-bt p"
                    id="eb"
                    onClick={handleStartEdit}
                  >
                    <svg className="i">
                      <use href="#pe0" />
                    </svg>
                    Edit profile
                  </button>
                )}

                <button
                  type="button"
                  className="pf-bt lo"
                  id="so"
                  onClick={handleSignOut}
                >
                  <svg className="i">
                    <use href="#lo0" />
                  </svg>
                  Sign out
                </button>
              </aside>

              {/* Right Content Column */}
              <div id="rt">
                <section className="pf-card">
                  <div className="pf-h">
                    <span className="ic">
                      <svg className="i">
                        <use href="#user" />
                      </svg>
                    </span>
                    <h2>Personal information</h2>
                  </div>

                  {isEditing ? (
                    <div className="pf-g">
                      <div className="pf-f">
                        <label htmlFor="pfn">Name</label>
                        <input
                          className="pf-in"
                          id="pfn"
                          ref={nameInputRef}
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value);
                            if (errors.pfn) setErrors((p) => ({ ...p, pfn: undefined }));
                          }}
                          autoComplete="name"
                          aria-invalid={errors.pfn ? "true" : undefined}
                        />
                        <p className="pf-er" id="e-pfn" hidden={!errors.pfn}>
                          {errors.pfn}
                        </p>
                      </div>

                      <div className="pf-f">
                        <label htmlFor="pfd">Department</label>
                        <div className="pf-sw">
                          <select
                            className="pf-in"
                            id="pfd"
                            value={editDeptIndex}
                            onChange={(e) => setEditDeptIndex(Number(e.target.value))}
                          >
                            {DEPARTMENTS.map((d, i) => (
                              <option key={d} value={i}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <svg className="i">
                            <use href="#chev" />
                          </svg>
                        </div>
                      </div>

                      <div className="pf-f">
                        <label>Role</label>
                        <div className="pf-v lk">
                          <svg className="i">
                            <use href="#bg0" />
                          </svg>
                          <span>{role || "Student"}</span>
                          <svg className="i lk0">
                            <use href="#lk0" />
                          </svg>
                        </div>
                      </div>

                      <div className="pf-f">
                        <label htmlFor="pfb">Batch</label>
                        <input
                          className="pf-in"
                          id="pfb"
                          value={editBatch}
                          inputMode="numeric"
                          onChange={(e) => {
                            setEditBatch(e.target.value);
                            if (errors.pfb) setErrors((p) => ({ ...p, pfb: undefined }));
                          }}
                          aria-invalid={errors.pfb ? "true" : undefined}
                        />
                        <p className="pf-er" id="e-pfb" hidden={!errors.pfb}>
                          {errors.pfb}
                        </p>
                      </div>

                      <div className="pf-f">
                        <label htmlFor="pfs">Section</label>
                        <input
                          className="pf-in"
                          id="pfs"
                          value={editSection}
                          style={{ textTransform: "uppercase" }}
                          onChange={(e) => {
                            setEditSection(e.target.value);
                            if (errors.pfs) setErrors((p) => ({ ...p, pfs: undefined }));
                          }}
                          aria-invalid={errors.pfs ? "true" : undefined}
                        />
                        <p className="pf-er" id="e-pfs" hidden={!errors.pfs}>
                          {errors.pfs}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="pf-g">
                      <div className="pf-f">
                        <label>Name</label>
                        <div className="pf-v">
                          <svg className="i">
                            <use href="#user" />
                          </svg>
                          <span>{name || "\u2014"}</span>
                        </div>
                      </div>

                      <div className="pf-f">
                        <label>Department</label>
                        <div className="pf-v">
                          <svg className="i">
                            <use href="#cap" />
                          </svg>
                          <span>{displayDeptLabel}</span>
                        </div>
                      </div>

                      <div className="pf-f">
                        <label>Role</label>
                        <div className="pf-v lk">
                          <svg className="i">
                            <use href="#bg0" />
                          </svg>
                          <span>{role || "Student"}</span>
                          <svg className="i lk0">
                            <use href="#lk0" />
                          </svg>
                        </div>
                      </div>

                      <div className="pf-f">
                        <label>Batch</label>
                        <div className="pf-v">
                          <svg className="i">
                            <use href="#users" />
                          </svg>
                          <span>{batch || "\u2014"}</span>
                        </div>
                      </div>

                      <div className="pf-f">
                        <label>Section</label>
                        <div className="pf-v">
                          <svg className="i">
                            <use href="#book" />
                          </svg>
                          <span>{(section || "\u2014").toUpperCase()}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Quick Navigation Links */}
                <div className="pf-ls">
                  <Link className="pf-l" href="/registered-courses">
                    <span className="ic">
                      <svg className="i">
                        <use href="#ls0" />
                      </svg>
                    </span>
                    <div>
                      <b>My registered courses</b>
                      <small>View active courses in your section</small>
                    </div>
                    {courseCount > 0 && <span className="ct">{courseCount}</span>}
                    <span className="go">
                      <svg className="i">
                        <use href="#chev" />
                      </svg>
                    </span>
                  </Link>

                  <Link className="pf-l" href={myRoutineHref}>
                    <span className="ic">
                      <svg className="i">
                        <use href="#cal" />
                      </svg>
                    </span>
                    <div>
                      <b>My routine</b>
                      <small>Your personalised weekly schedule</small>
                    </div>
                    <span className="go">
                      <svg className="i">
                        <use href="#arr" />
                      </svg>
                    </span>
                  </Link>

                  <Link className="pf-l" href="/my-routine">
                    <span className="ic">
                      <svg className="i">
                        <use href="#bm0" />
                      </svg>
                    </span>
                    <div>
                      <b>Saved routines</b>
                      <small>Sections and teachers you follow</small>
                    </div>
                    <span className="go">
                      <svg className="i">
                        <use href="#arr" />
                      </svg>
                    </span>
                  </Link>
                </div>

                {/* CR Tools */}
                {isCR && (
                  <>
                    <div className="pf-sec">CR tools</div>
                    <div className="pf-ls">
                      <Link className="pf-l" href="/academic">
                        <span className="ic">
                          <svg className="i">
                            <use href="#clock" />
                          </svg>
                        </span>
                        <div>
                          <b>Add exam or deadline</b>
                          <small>Post quizzes, labs and submission dates</small>
                        </div>
                        <span className="go">
                          <svg className="i">
                            <use href="#arr" />
                          </svg>
                        </span>
                      </Link>

                      <Link className="pf-l" href="/academic">
                        <span className="ic">
                          <svg className="i">
                            <use href="#megaphone" />
                          </svg>
                        </span>
                        <div>
                          <b>Send announcement</b>
                          <small>
                            Notify everyone in Section{" "}
                            {(section || "\u2014").toUpperCase()}
                          </small>
                        </div>
                        <span className="go">
                          <svg className="i">
                            <use href="#arr" />
                          </svg>
                        </span>
                      </Link>
                    </div>
                  </>
                )}

                {/* Notifications */}
                <div className="pf-sec">Notifications</div>
                <div className="pf-card pf-pf" style={{ padding: "8px 26px" }}>
                  <label className="pf-tg">
                    <div>
                      <b>Class reminders</b>
                      <small>A nudge before each class starts</small>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.remind}
                      onChange={(e) => handleTogglePref("remind", e.target.checked)}
                    />
                    <i />
                  </label>

                  <label className="pf-tg">
                    <div>
                      <b>Section announcements</b>
                      <small>CR notices, exams and deadlines</small>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.notice}
                      onChange={(e) => handleTogglePref("notice", e.target.checked)}
                    />
                    <i />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Toast Notification */}
        <div
          className={`pf-ts2 ${toastActive ? "on" : ""}`}
          id="ts"
          role="status"
          aria-live="polite"
        >
          {toastText}
        </div>
      </main>

      {/* 1:1 Avatar Cropper Modal */}
      <ImageCropperModal
        isOpen={cropperOpen}
        onClose={() => {
          setCropperOpen(false);
          setPendingCropFile(null);
        }}
        imageFile={pendingCropFile}
        onCropComplete={handleCropComplete}
        circularMaskDefault={true}
        title="Crop Profile Photo (1:1 Ratio)"
      />

      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
