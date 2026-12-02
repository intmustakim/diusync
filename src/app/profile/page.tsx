"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut, updateProfile } from "firebase/auth";
import { ref, onValue, update } from "firebase/database";
import { SiteFooter } from "@/components/SiteFooter";
import { uploadImageSafe } from "@/lib/image-upload";
import { ShieldCheck, LogIn } from "lucide-react";
import { ImageCropperModal } from "@/components/ui/ImageCropperModal";
import "./profile.css";

const DEPARTMENTS = [
  "SWE – Software Engineering",
  "CSE – Computer Science",
  "EEE – Electrical Engineering",
  "BBA – Business Administration",
  "LAW – Law",
];

function ini(n: string) {
  if (!n || !n.trim()) return "U";
  const a = n.trim().split(/\s+/);
  return (
    ((a[0] || "")[0] || "") +
    ((a.length > 1 ? a[a.length - 1][0] : "") || "")
  ).toUpperCase() || "U";
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);

  // Profile data (no hardcoded defaults)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState("Student");
  const [batch, setBatch] = useState("");
  const [section, setSection] = useState("");

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDepartment, setEditDepartment] = useState(DEPARTMENTS[0]);
  const [editBatch, setEditBatch] = useState("");
  const [editSection, setEditSection] = useState("");

  // Errors state
  const [errors, setErrors] = useState<{ n?: boolean; b?: boolean; s?: boolean }>({});

  // Sign out confirmation & toast
  const [showConfirmSignOut, setShowConfirmSignOut] = useState(false);
  const [toastText, setToastText] = useState("");
  const [toastActive, setToastActive] = useState(false);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);

  const showToast = (msg: string) => {
    setToastText(msg);
    setToastActive(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastActive(false);
    }, 2600);
  };

  useEffect(() => {
    let unsubscribeDb: (() => void) | undefined;
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (unsubscribeDb) {
        unsubscribeDb();
        unsubscribeDb = undefined;
      }
      setAuthLoading(false);
      if (currentUser) {
        setUser(currentUser);
        const resolvedName = currentUser.displayName || currentUser.email?.split("@")[0] || "User";
        setName(resolvedName);
        setEditName(resolvedName);
        setEmail(currentUser.email || "");
        setRole("Student");

        const requestsRef = ref(db, "crRequests");
        unsubscribeDb = onValue(
          requestsRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const data = snapshot.val();
              const reqs = Object.entries(data).map(([key, val]: any) => ({
                id: key,
                ...val,
              }));
              const myReq = reqs.find(
                (r) =>
                  (r.userEmail || r.email || "").toLowerCase() ===
                  (currentUser.email || "").toLowerCase()
              );
              if (myReq) {
                setProfileData(myReq);
                const resolvedCrName = myReq.userName || myReq.name;
                if (resolvedCrName) {
                  setName(resolvedCrName);
                  setEditName(resolvedCrName);
                }
                if (myReq.department) {
                  const matched = DEPARTMENTS.find((d) =>
                    d.toLowerCase().startsWith(myReq.department.toLowerCase())
                  );
                  if (matched) {
                    setDepartment(matched);
                    setEditDepartment(matched);
                  } else {
                    setDepartment(myReq.department);
                    setEditDepartment(myReq.department);
                  }
                }
                if (myReq.batch) {
                  setBatch(myReq.batch);
                  setEditBatch(myReq.batch);
                }
                if (myReq.section) {
                  setSection(myReq.section);
                  setEditSection(myReq.section);
                }
                if (myReq.status === "approved") {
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
        setDepartment("");
        setRole("");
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
    setEditDepartment(department || DEPARTMENTS[0]);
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

    const bad = {
      n: !n,
      b: !/^\d{1,3}$/.test(b),
      s: !s,
    };
    setErrors(bad);

    if (bad.n || bad.b || bad.s) {
      return;
    }

    const upperSection = s.toUpperCase();
    setName(n);
    setBatch(b);
    setSection(upperSection);
    setDepartment(editDepartment);
    setIsEditing(false);
    setErrors({});
    showToast("Profile updated");

    if (auth.currentUser) {
      try {
        await updateProfile(auth.currentUser, { displayName: n });
        if (profileData?.id) {
          const normalizedDept = (
            editDepartment.split(/[\s–-]+/)[0] || editDepartment
          )
            .trim()
            .toLowerCase();
          await update(ref(db, `crRequests/${profileData.id}`), {
            name: n,
            userName: n,
            batch: b,
            section: upperSection,
            department: normalizedDept,
            updatedAt: Date.now(),
          });
        }
      } catch (e) {
        console.error("Profile update error:", e);
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please upload a valid image");
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      showToast("Image must be under 12MB");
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
      showToast("Profile photo updated successfully!");
    } catch (err) {
      console.error(err);
      showToast("Failed to upload photo");
    } finally {
      setUploadingImage(false);
      setPendingCropFile(null);
    }
  };

  const handleConfirmSignOut = async () => {
    setShowConfirmSignOut(false);
    if (auth.currentUser) {
      try {
        await signOut(auth);
        setUser(null);
        setName("");
        setEmail("");
        setDepartment("");
        setRole("");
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

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* SVG definitions matching design-reference/profile.html */}
      <svg width="0" height="0" style={{ position: "absolute", display: "none" }}>
        <defs>
          <symbol id="home" viewBox="0 0 24 24"><path d="M3 11 12 3l9 8M5 10v10h14V10" /></symbol>
          <symbol id="cal" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></symbol>
          <symbol id="cap" viewBox="0 0 24 24"><path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5" /></symbol>
          <symbol id="door" viewBox="0 0 24 24"><path d="M4 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M2 21h20M12 12h.01" /></symbol>
          <symbol id="menu" viewBox="0 0 24 24"><path d="M4 7h16M4 17h16" /></symbol>
          <symbol id="x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></symbol>
          <symbol id="search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></symbol>
          <symbol id="arr" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></symbol>
          <symbol id="up" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9" /></symbol>
          <symbol id="plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></symbol>
          <symbol id="bell" viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0" /></symbol>
          <symbol id="moon" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></symbol>
          <symbol id="chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></symbol>
          <symbol id="chk" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></symbol>
          <symbol id="user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></symbol>
          <symbol id="camera" viewBox="0 0 24 24"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /></symbol>
          <symbol id="pencil" viewBox="0 0 24 24"><path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z" /></symbol>
          <symbol id="logout" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></symbol>
          <symbol id="back" viewBox="0 0 24 24"><path d="M19 12H5M11 18l-6-6 6-6" /></symbol>
          <symbol id="chr" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></symbol>
          <symbol id="courses" viewBox="0 0 24 24"><path d="m3 5 2 2 3-3M3 12l2 2 3-3M3 19l2 2 3-3M12 6h9M12 13h9M12 20h9" /></symbol>
          <symbol id="brief" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></symbol>
          <symbol id="alert" viewBox="0 0 24 24"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" /></symbol>
          <symbol id="toast-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></symbol>
          <symbol id="book" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM20 17v4H6.5" /></symbol>
          <symbol id="users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" /><path d="M2 21a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" /></symbol>
        </defs>
      </svg>

      <main id="top" className="profile-page flex-1 w-full pb-16">
        {/* Sub Header */}
        <div className="sub">
          <div className="w">
            <button
              type="button"
              className="bk"
              onClick={() => {
                if (typeof window !== "undefined" && window.history.length > 1) {
                  router.back();
                } else {
                  router.push("/menu");
                }
              }}
              aria-label="Go back"
            >
              <svg className="i">
                <use href="#back" />
              </svg>
            </button>
            <h1>Profile</h1>
          </div>
        </div>

        {/* Profile Main Body */}
        <div className="w">
          {authLoading ? (
            <div className="flex flex-col items-center justify-center py-28 text-[var(--muted)]">
              <div className="h-7 w-7 rounded-full border-2 border-[var(--fg)] border-t-transparent animate-spin mb-4" />
              <p className="text-sm font-medium tracking-wide">Loading profile...</p>
            </div>
          ) : !user ? (
            <div className="my-12 max-w-md mx-auto bg-[var(--card)] border border-[var(--border)] rounded-[22px] p-8 sm:p-10 flex flex-col items-center text-center shadow-lg">
              <div className="w-16 h-16 rounded-[18px] bg-[var(--sub)] border border-[var(--border)] flex items-center justify-center mb-5 text-[var(--fg)] shadow-xs">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--fg)] tracking-tight mb-2">
                Authentication Required
              </h2>
              <p className="text-sm text-[var(--muted)] leading-relaxed max-w-sm mb-7">
                You are not logged in. Please sign in with your university account or CR credentials to view and manage your profile.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 w-full">
                <Link
                  href="/crs"
                  className="btn p flex-1 h-11 text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <LogIn className="w-4 h-4" />
                  Log in
                </Link>
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="btn flex-1 h-11 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  Back to Home
                </button>
              </div>
            </div>
          ) : (
            <div className="pf" id="pf">
              {/* Identity Aside Card */}
              <aside className={`id ${isEditing ? "ed" : ""}`}>
                <div className="avw">
                  <div className="av" aria-hidden="true">
                    {user?.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={name || "User"}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      ini(name || user?.email?.split("@")[0] || "U")
                    )}
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                  />
                  <button
                    type="button"
                    className="cam"
                    aria-label="Change photo"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                  >
                    <svg className="i">
                      <use href="#camera" />
                    </svg>
                  </button>
                </div>

                <h2>{name || "User"}</h2>
                <div className="em">{email || "No email available"}</div>
                <span className="bdg">
                  {role || "Student"}{department ? ` · ${department}` : ""}
                </span>

                {!isEditing && (
                  <div>
                    <button
                      type="button"
                      className="btn"
                      id="eb"
                      onClick={handleStartEdit}
                    >
                      <svg className="i">
                        <use href="#pencil" />
                      </svg>
                      Edit profile
                    </button>
                  </div>
                )}
              </aside>

              {/* Right Group: Cards */}
              <div className="rg">
                <section className={`card ${isEditing ? "ed" : ""}`}>
                  <div className="ch">
                    <span className="ic">
                      <svg className="i">
                        <use href="#user" />
                      </svg>
                    </span>
                    <h3>Personal information</h3>
                    <div className="ac">
                      <button
                        type="button"
                        className="btn"
                        id="cn"
                        onClick={handleCancelEdit}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn p"
                        id="sv"
                        onClick={handleSaveEdit}
                      >
                        Save changes
                      </button>
                    </div>
                  </div>

                  <div className="fg2">
                    {isEditing ? (
                      <>
                        {/* Name Edit */}
                        <div className={`fd w1 ${errors.n ? "bad" : ""}`}>
                          <span>Name</span>
                          <label className="fl">
                            <svg className="i">
                              <use href="#user" />
                            </svg>
                            <input
                              id="f-n"
                              ref={nameInputRef}
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              placeholder="Enter your name"
                              autoComplete="name"
                            />
                          </label>
                          {errors.n && (
                            <div className="er">
                              <svg className="i">
                                <use href="#alert" />
                              </svg>
                              Please enter your name.
                            </div>
                          )}
                        </div>

                        {/* Department Select */}
                        <div className="fd w1">
                          <span>Department</span>
                          <div className="sl">
                            <label className="fl">
                              <svg className="i">
                                <use href="#cap" />
                              </svg>
                              <select
                                id="f-d"
                                value={editDepartment}
                                onChange={(e) => setEditDepartment(e.target.value)}
                              >
                                {DEPARTMENTS.map((x) => (
                                  <option key={x} value={x}>
                                    {x}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <svg className="i">
                              <use href="#chev" />
                            </svg>
                          </div>
                        </div>

                        {/* Role (Read Only) */}
                        <div className="fd w1 w2">
                          <span>Role</span>
                          <div className="fl ro">
                            <svg className="i">
                              <use href="#brief" />
                            </svg>
                            <span>{role || "Student"}</span>
                          </div>
                        </div>

                        {/* Batch Edit */}
                        <div className={`fd w2 ${errors.b ? "bad" : ""}`}>
                          <span>Batch</span>
                          <label className="fl">
                            <svg className="i">
                              <use href="#users" />
                            </svg>
                            <input
                              id="f-b"
                              inputMode="numeric"
                              placeholder="e.g. 58"
                              value={editBatch}
                              onChange={(e) => setEditBatch(e.target.value)}
                            />
                          </label>
                          {errors.b && (
                            <div className="er">
                              <svg className="i">
                                <use href="#alert" />
                              </svg>
                              Enter a valid batch number.
                            </div>
                          )}
                        </div>

                        {/* Section Edit */}
                        <div className={`fd w2 ${errors.s ? "bad" : ""}`}>
                          <span>Section</span>
                          <label className="fl">
                            <svg className="i">
                              <use href="#book" />
                            </svg>
                            <input
                              id="f-s"
                              maxLength={6}
                              placeholder="e.g. 61_A"
                              value={editSection}
                              onChange={(e) => setEditSection(e.target.value.toUpperCase())}
                            />
                          </label>
                          {errors.s && (
                            <div className="er">
                              <svg className="i">
                                <use href="#alert" />
                              </svg>
                              Please enter your section.
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Name View */}
                        <div className="fd w1">
                          <span>Name</span>
                          <div className="fl ro">
                            <svg className="i">
                              <use href="#user" />
                            </svg>
                            <span>{name || "—"}</span>
                          </div>
                        </div>

                        {/* Department View */}
                        <div className="fd w1">
                          <span>Department</span>
                          <div className="fl ro">
                            <svg className="i">
                              <use href="#cap" />
                            </svg>
                            <span>{department || "Not specified"}</span>
                          </div>
                        </div>

                        {/* Role View */}
                        <div className="fd w1 w2">
                          <span>Role</span>
                          <div className="fl ro">
                            <svg className="i">
                              <use href="#brief" />
                            </svg>
                            <span>{role || "Student"}</span>
                          </div>
                        </div>

                        {/* Batch View */}
                        <div className="fd w2">
                          <span>Batch</span>
                          <div className="fl ro">
                            <svg className="i">
                              <use href="#users" />
                            </svg>
                            <span>{batch || "—"}</span>
                          </div>
                        </div>

                        {/* Section View */}
                        <div className="fd w2">
                          <span>Section</span>
                          <div className="fl ro">
                            <svg className="i">
                              <use href="#book" />
                            </svg>
                            <span>{section || "—"}</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </section>

                {/* My Registered Courses Link Card */}
                <Link className="lc" href="/registered-courses">
                  <span className="ic">
                    <svg className="i">
                      <use href="#courses" />
                    </svg>
                  </span>
                  <span className="tx">
                    <b>My registered courses</b>
                    <small>View active courses in your section</small>
                  </span>
                  <span className="go">
                    <svg className="i">
                      <use href="#chr" />
                    </svg>
                  </span>
                </Link>

                {/* Sign Out Button */}
                <button
                  type="button"
                  className="so"
                  id="so"
                  style={{ display: showConfirmSignOut ? "none" : "" }}
                  onClick={() => setShowConfirmSignOut(true)}
                >
                  <svg className="i">
                    <use href="#logout" />
                  </svg>
                  Sign out
                </button>

                {/* Sign Out Confirmation Dialog */}
                <div
                  className={`cf ${showConfirmSignOut ? "on" : ""}`}
                  id="cf"
                  role="alertdialog"
                  aria-label="Confirm sign out"
                >
                  <span>Sign out of DIU Sync?</span>
                  <div className="r">
                    <button
                      type="button"
                      className="btn"
                      id="cc"
                      onClick={() => setShowConfirmSignOut(false)}
                    >
                      Stay signed in
                    </button>
                    <button
                      type="button"
                      className="btn p"
                      id="co"
                      onClick={handleConfirmSignOut}
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Toast Notification */}
        <div
          className={`toast ${toastActive ? "on" : ""}`}
          id="ts"
          role="status"
          aria-live="polite"
        >
          <svg className="i">
            <use href="#toast-check" />
          </svg>
          <span id="tt">{toastText}</span>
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

      {/* Footer */}
      <SiteFooter showVisitorStats={true} />
    </div>
  );
}
