"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  useAdminUsers,
  useAppUsers,
  useDepartments,
  useBannedUsers,
  useDbValue,
  dbWrite,
  type AdminUserRecord,
  type AppUserRecord,
} from "@/lib/db";
import { auth, db, firebaseConfig } from "@/lib/firebase";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { TABS } from "./tabs";
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  Ban,
  CheckCircle2,
  Trash2,
  Edit2,
  Copy,
  ChevronDown,
  UserPlus,
  RefreshCw,
  Loader2,
  GraduationCap,
} from "lucide-react";
import StudentLookupModal from "./StudentLookupModal";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, onAuthStateChanged } from "firebase/auth";
import { ref, remove } from "firebase/database";
import "./users-panel.css";

const DEPT_COLORS: Record<string, string> = {
  SWE: "#2563eb",
  CSE: "#7c3aed",
  EEE: "#d97706",
  FNB: "#16a34a",
  THM: "#db2777",
  CE: "#0891b2",
  TE: "#0d9488",
  ARCH: "#c026d3",
  all: "#64748b",
};

const AVATAR_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#d97706",
  "#16a34a",
  "#db2777",
  "#0d9488",
  "#475569",
];

function getAvatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % 997;
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function getInitials(name: string) {
  if (!name) return "U";
  return (
    name
      .replace(/^(mr|ms|mrs|dr|md)\.?\s+/i, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0))
      .join("")
      .toUpperCase() || "U"
  );
}

const TL = {
  admins: "admin accounts",
  faculty: "faculty users",
  reps: "class reps",
  others: "other users",
};

// Group permissions by category matching reference HTML
const SECTIONS = [
  "Overview",
  "Routine Data",
  "Content & Features",
  "Community",
  "System Admin",
];

// All admin panel pages available for permissions (all 26 pages across the 5 sections)
const MANAGER_PAGES = TABS;

export default function UsersPanel() {
  const { admins, loading: adminsLoading } = useAdminUsers();
  const { departments, loading: deptLoading } = useDepartments();
  const { users: rtdbUsers, loading: rtdbLoading } = useAppUsers();
  const { bannedUsers, loading: bannedLoading } = useBannedUsers();
  const { data: liveCrData, loading: crLoading } = useDbValue<Record<string, any>>("crRequests");
  const { data: liveTeachersData } = useDbValue<Record<string, any>>("teachers");

  const [apiSyncedUsers, setApiSyncedUsers] = useState<AppUserRecord[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"admins" | "faculty" | "reps" | "others">("admins");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmBanId, setConfirmBanId] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleType, setRoleType] = useState<"super" | "manager">("manager");
  const [fullControl, setFullControl] = useState(false);
  const [canManageAdmins, setCanManageAdmins] = useState(false);
  const [deptScope, setDeptScope] = useState("all");
  const [selectedPages, setSelectedPages] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    email?: string;
    pages?: string;
  }>({});
  const [editingCreatedAt, setEditingCreatedAt] = useState<number | undefined>(undefined);

  // Automatically sync directory with Firebase Auth when panel mounts / auth is ready
  useEffect(() => {
    let triggered = false;
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser && !triggered) {
        triggered = true;
        void triggerSync(false);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Copy UID helper
  const copyUid = async (uid: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(uid);
        toast.success("UID copied");
      } else {
        const el = document.createElement("textarea");
        el.value = uid;
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
        toast.success("UID copied");
      }
    } catch {
      toast.error("Could not copy UID");
    }
  };

  // Sync directory from server (authenticated with Firebase ID Token)
  const triggerSync = async (notify = true) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        if (notify) toast.error("Admin session not ready. Try again.");
        return;
      }
      setSyncing(true);
      const token = await currentUser.getIdToken();
      const res = await fetch(`/api/users?cb=${Date.now()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || `Sync failed (${res.status})`);
      }
      const data = await res.json();
      if (data && Array.isArray(data.users)) {
        setApiSyncedUsers(data.users);
      }
      if (notify) toast.success("User directory synced");
    } catch (err: any) {
      if (notify) toast.error(err?.message || "Sync failed. Try again.");
    } finally {
      setSyncing(false);
    }
  };

  const isUserBanned = (uid: string, fallback?: { banned?: boolean; status?: string }) => {
    if (bannedUsers && bannedUsers[uid] && bannedUsers[uid].banned !== false) {
      return true;
    }
    return !!fallback?.banned || fallback?.status === "banned";
  };

  const handleBan = async (
    uid: string,
    details: { email?: string; name?: string; role?: string }
  ) => {
    try {
      await dbWrite.banUser(uid, {
        email: details.email,
        name: details.name,
        role: details.role,
        reason: "Abnormal activity detected",
      });
      setConfirmBanId(null);
      toast.success(`${details.name || "User"} account restricted`);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to restrict account."));
    }
  };

  const handleUnban = async (uid: string, userName?: string) => {
    try {
      await dbWrite.unbanUser(uid);
      setConfirmBanId(null);
      toast.success(`${userName || "User"} account unrestricted`);
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Failed to unrestrict account."));
    }
  };

  const resetForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRoleType("manager");
    setFullControl(false);
    setCanManageAdmins(false);
    setDeptScope("all");
    setSelectedPages([]);
    setFormErrors({});
    setIsEditMode(false);
    setEditingUid(null);
    setEditingCreatedAt(undefined);
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (admin: AdminUserRecord) => {
    resetForm();
    setIsEditMode(true);
    setEditingUid(admin.id);
    setName(admin.displayName || admin.name || admin.email?.split("@")[0] || "Admin User");
    setEmail(admin.email || "");
    const isSuper = !!admin.fullControl;
    const canManage = !!admin.canManageAdmins;
    setRoleType(isSuper ? "super" : "manager");
    setFullControl(isSuper);
    setCanManageAdmins(canManage);
    setDeptScope(admin.departments?.[0] || "all");
    const perms = admin.permissions || [];
    setSelectedPages(perms);
    setEditingCreatedAt(admin.createdAt);
    setIsModalOpen(true);
  };

  const togglePage = (pageKey: string) => {
    setSelectedPages((prev) => {
      const next = prev.includes(pageKey)
        ? prev.filter((k) => k !== pageKey)
        : [...prev, pageKey];
      if (pageKey === "users") {
        setCanManageAdmins(next.includes("users"));
      }
      return next;
    });
    setFormErrors((prev) => ({ ...prev, pages: undefined }));
  };

  const handleToggleFullControl = (checked: boolean) => {
    setFullControl(checked);
    setRoleType(checked ? "super" : "manager");
  };

  const handleToggleManageAdmins = (checked: boolean) => {
    setCanManageAdmins(checked);
    setSelectedPages((prev) => {
      if (checked) {
        return prev.includes("users") ? prev : [...prev, "users"];
      } else {
        return prev.filter((k) => k !== "users");
      }
    });
  };

  const handleRoleTypeChange = (newRole: "super" | "manager") => {
    setRoleType(newRole);
    setFullControl(newRole === "super");
  };

  const handleSelectAllPages = () => {
    if (selectedPages.length === MANAGER_PAGES.length) {
      setSelectedPages([]);
      setCanManageAdmins(false);
    } else {
      setSelectedPages(MANAGER_PAGES.map((t) => t.key));
      setCanManageAdmins(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const errors: { name?: string; email?: string; pages?: string } = {};

    if (!trimmedName) {
      errors.name = "Enter the admin name.";
    }

    if (!trimmedEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      errors.email = "Enter a valid email.";
    } else {
      const duplicate = admins.find(
        (a) =>
          a.email?.toLowerCase() === trimmedEmail.toLowerCase() &&
          (!isEditMode || a.id !== editingUid)
      );
      if (duplicate) {
        errors.email = "This email is already an admin.";
      }
    }

    const isSuper = roleType === "super" || fullControl;

    if (!isSuper && selectedPages.length === 0) {
      errors.pages = "Choose at least one page.";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const permissions = isSuper ? (canManageAdmins ? ["users"] : []) : selectedPages;
      const departmentsArr = deptScope === "all" ? [] : [deptScope];

      if (isEditMode && editingUid) {
        await dbWrite.saveAdmin(editingUid, {
          email: trimmedEmail,
          displayName: trimmedName,
          canManageAdmins: !!canManageAdmins,
          fullControl: isSuper,
          departments: departmentsArr,
          permissions: permissions,
          updatedAt: Date.now(),
        });
        toast.success("Admin updated");
        setIsModalOpen(false);
      } else {
        let createdUid = "";
        try {
          const secondaryAppName = `admin_creation_${Date.now()}`;
          const secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
          const secondaryAuth = getAuth(secondaryApp);
          const tempPassword = password.trim() || `Admin_${Date.now()}!`;
          const userCred = await createUserWithEmailAndPassword(
            secondaryAuth,
            trimmedEmail,
            tempPassword
          );
          createdUid = userCred.user.uid;
          await deleteApp(secondaryApp);
        } catch (authErr: any) {
          const authMsg = authErr?.message?.toLowerCase() || "";
          if (authMsg.includes("email-already-in-use")) {
            const existingUser = allUsers.find(
              (u) => u.email?.toLowerCase() === trimmedEmail.toLowerCase()
            );
            if (existingUser) {
              createdUid = existingUser.uid;
            } else {
              createdUid = `auth_${trimmedEmail.replace(/[^a-zA-Z0-9]/g, "_")}`;
            }
          } else {
            createdUid = `adm_${Date.now().toString(36)}`;
          }
        }

        await dbWrite.saveAdmin(createdUid, {
          email: trimmedEmail,
          displayName: trimmedName,
          canManageAdmins: !!canManageAdmins,
          fullControl: isSuper,
          departments: departmentsArr,
          permissions: permissions,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });

        await dbWrite.saveAppUser(createdUid, {
          email: trimmedEmail,
          displayName: trimmedName,
          role: "Admin",
          department: deptScope === "all" ? undefined : deptScope,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });

        toast.success("Admin added");
        setIsModalOpen(false);
        setActiveTab("admins");
      }
    } catch (err: any) {
      toast.error(getFriendlyErrorMessage(err, "Could not save admin. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    try {
      await dbWrite.deleteAdmin(uid);
      await dbWrite.saveAppUser(uid, {
        role: "Other",
        status: "revoked",
        updatedAt: Date.now(),
      });
      setConfirmDeleteId(null);
      toast.success("Admin deleted");
    } catch (error: any) {
      toast.error(getFriendlyErrorMessage(error, "Failed to delete admin."));
    }
  };

  // Real-time merged directory across RTDB app_users, crRequests, teachers, and admins
  const allUsers = useMemo(() => {
    const baseList = rtdbUsers.length > 0 ? rtdbUsers : apiSyncedUsers;

    const adminUidSet = new Set(admins.map((a) => a.id));
    const adminEmailSet = new Set(
      admins.map((a) => (a.email || "").toLowerCase().trim()).filter(Boolean)
    );

    const teacherByEmail = new Map<string, any>();
    if (liveTeachersData) {
      Object.entries(liveTeachersData).forEach(([id, t]) => {
        const em = (t?.email || "").toLowerCase().trim();
        if (em) teacherByEmail.set(em, { ...t, id });
      });
    }

    const approvedCrs: Array<{ crKey: string; cr: any; email: string }> = [];
    const approvedCrByEmail = new Map<string, { crKey: string; cr: any }>();
    const approvedCrByUid = new Map<string, { crKey: string; cr: any }>();
    if (liveCrData) {
      Object.entries(liveCrData).forEach(([crKey, cr]) => {
        const isApproved =
          String(cr?.status || "").trim().toLowerCase() === "approved";
        if (!isApproved) return;
        const email = (cr?.userEmail || cr?.email || "").toLowerCase().trim();
        approvedCrs.push({ crKey, cr, email });
        if (email) approvedCrByEmail.set(email, { crKey, cr });
        if (cr?.userId) approvedCrByUid.set(cr.userId, { crKey, cr });
      });
    }

    const mergedMap = new Map<
      string,
      AppUserRecord & { crRequestId?: string }
    >();
    const seenEmails = new Set<string>();

    for (const raw of baseList) {
      if (!raw?.uid) continue;
      const email = (raw.email || "").toLowerCase().trim();
      const isAdmin = adminUidSet.has(raw.uid) || (!!email && adminEmailSet.has(email));
      const teacher = email ? teacherByEmail.get(email) : null;
      const crEntry =
        (email && approvedCrByEmail.get(email)) || approvedCrByUid.get(raw.uid);

      let role: AppUserRecord["role"] = raw.role || "Other";
      if (isAdmin) {
        role = "Admin";
      } else if (teacher && raw.status !== "revoked") {
        role = "Faculty";
      } else if (crEntry) {
        role = "CR";
      } else if (raw.role === "CR" && !crLoading) {
        role = "Other";
      }

      const cr = crEntry?.cr;
      const record: AppUserRecord & { crRequestId?: string } = {
        ...raw,
        role,
        displayName:
          (cr && (cr.userName || cr.name)) ||
          (teacher && raw.status !== "revoked" && teacher.name) ||
          raw.displayName ||
          "",
        photoURL:
          (cr && (cr.userPhoto || cr.photoURL || cr.photo)) ||
          raw.photoURL ||
          "",
        department:
          (cr && cr.department) ||
          (teacher && raw.status !== "revoked" && teacher.department) ||
          raw.department ||
          "",
        designation:
          (teacher && raw.status !== "revoked" && teacher.designation) ||
          raw.designation ||
          "",
        initial:
          (teacher && raw.status !== "revoked" && teacher.initial) ||
          raw.initial ||
          "",
        batch: (cr && cr.batch) || raw.batch || "",
        section: (cr && cr.section) || raw.section || "",
        studentId: (cr && cr.studentId) || raw.studentId || "",
        phone:
          (cr && (cr.personalPhone || cr.phone)) ||
          (teacher && raw.status !== "revoked" && teacher.number) ||
          raw.phone ||
          "",
        status: cr ? "approved" : raw.status,
        crRequestId: crEntry?.crKey,
      };

      mergedMap.set(raw.uid, record);
      if (email) seenEmails.add(email);
    }

    // Inject newly approved CRs from live crRequests in real time
    for (const { crKey, cr, email } of approvedCrs) {
      const uidMatch = cr?.userId && mergedMap.has(cr.userId);
      const emailMatch = email && seenEmails.has(email);
      if (uidMatch || emailMatch) continue;

      const uid = cr?.userId || `cr_${crKey}`;
      const isAdmin = adminUidSet.has(uid) || (!!email && adminEmailSet.has(email));
      mergedMap.set(uid, {
        uid,
        email: cr?.userEmail || cr?.email || "",
        displayName: cr?.userName || cr?.name || cr?.studentName || "Class Representative",
        photoURL: cr?.userPhoto || cr?.photoURL || cr?.photo || "",
        role: isAdmin ? "Admin" : "CR",
        department: cr?.department || "",
        batch: cr?.batch || "",
        section: cr?.section || "",
        studentId: cr?.studentId || "",
        phone: cr?.personalPhone || cr?.phone || "",
        status: "approved",
        source: "database",
        crRequestId: crKey,
      });
      if (email) seenEmails.add(email);
    }

    return Array.from(mergedMap.values());
  }, [rtdbUsers, apiSyncedUsers, admins, liveTeachersData, liveCrData, crLoading]);

  const handleRevokeUser = async (uid: string) => {
    const userObj = allUsers.find((u) => u.uid === uid) as
      | (AppUserRecord & { crRequestId?: string })
      | undefined;
    try {
      // Remove any matching crRequests record so CR Manager, /cr-info, /profile, and /crs stay synced
      if (userObj?.crRequestId) {
        await remove(ref(db, `crRequests/${userObj.crRequestId}`));
      } else if (liveCrData) {
        const email = (userObj?.email || "").toLowerCase().trim();
        for (const [crKey, cr] of Object.entries(liveCrData)) {
          const crEmail = (cr?.userEmail || cr?.email || "").toLowerCase().trim();
          if ((email && crEmail === email) || (cr?.userId && cr.userId === uid)) {
            await remove(ref(db, `crRequests/${crKey}`));
          }
        }
      }

      if (uid.startsWith("cr_")) {
        await remove(ref(db, `app_users/${uid}`)).catch(() => {});
      } else {
        await dbWrite.saveAppUser(uid, {
          role: "Other",
          status: "revoked",
          updatedAt: Date.now(),
        });
      }
      setApiSyncedUsers((prev) =>
        prev.map((u) => (u.uid === uid ? { ...u, role: "Other", status: "revoked" } : u))
      );
      setConfirmDeleteId(null);
      toast.success("Access revoked");
    } catch (error: any) {
      toast.error(getFriendlyErrorMessage(error, "Could not revoke user access."));
      setConfirmDeleteId(null);
    }
  };

  // Filtered lists
  const facultyUsers = useMemo(() => {
    const list = allUsers.filter((u) => u.role === "Faculty");
    const q = searchQuery.toLowerCase().trim();
    if (!q) return list;
    return list.filter((u) => {
      const em = (u.email || "").toLowerCase();
      const nm = (u.displayName || "").toLowerCase();
      const dp = (u.department || "").toLowerCase();
      const iname = (u.initial || "").toLowerCase();
      const uid = (u.uid || "").toLowerCase();
      return em.includes(q) || nm.includes(q) || dp.includes(q) || iname.includes(q) || uid.includes(q);
    });
  }, [allUsers, searchQuery]);

  const crUsers = useMemo(() => {
    const list = allUsers.filter((u) => u.role === "CR");
    const q = searchQuery.toLowerCase().trim();
    if (!q) return list;
    return list.filter((u) => {
      const em = (u.email || "").toLowerCase();
      const nm = (u.displayName || "").toLowerCase();
      const dp = (u.department || "").toLowerCase();
      const bch = (u.batch || "").toLowerCase();
      const sec = (u.section || "").toLowerCase();
      const uid = (u.uid || "").toLowerCase();
      return em.includes(q) || nm.includes(q) || dp.includes(q) || bch.includes(q) || sec.includes(q) || uid.includes(q);
    });
  }, [allUsers, searchQuery]);

  const otherUsers = useMemo(() => {
    const list = allUsers.filter(
      (u) => u.role !== "Admin" && u.role !== "Faculty" && u.role !== "CR"
    );
    const q = searchQuery.toLowerCase().trim();
    if (!q) return list;
    return list.filter((u) => {
      const em = (u.email || "").toLowerCase();
      const nm = (u.displayName || "").toLowerCase();
      const dp = (u.department || "").toLowerCase();
      const sid = (u.studentId || "").toLowerCase();
      const uid = (u.uid || "").toLowerCase();
      return em.includes(q) || nm.includes(q) || dp.includes(q) || sid.includes(q) || uid.includes(q);
    });
  }, [allUsers, searchQuery]);

  const filteredAdmins = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return admins;
    return admins.filter((a) => {
      const em = (a.email || "").toLowerCase();
      const nm = (a.displayName || a.name || "").toLowerCase();
      const uid = (a.id || "").toLowerCase();
      const depts = (a.departments || []).join(" ").toLowerCase();
      return em.includes(q) || nm.includes(q) || uid.includes(q) || depts.includes(q);
    });
  }, [admins, searchQuery]);

  // Available department IDs
  const deptList = useMemo(() => {
    const list = departments.map((d) => d.id.toUpperCase());
    return Array.from(new Set(["SWE", "CSE", "EEE", ...list]));
  }, [departments]);

  if (adminsLoading || deptLoading || rtdbLoading || bannedLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--mut)]" />
      </div>
    );
  }

  const currentTotal =
    activeTab === "admins"
      ? admins.length
      : activeTab === "faculty"
      ? allUsers.filter((u) => u.role === "Faculty").length
      : activeTab === "reps"
      ? allUsers.filter((u) => u.role === "CR").length
      : allUsers.filter(
          (u) => u.role !== "Admin" && u.role !== "Faculty" && u.role !== "CR"
        ).length;

  const currentCount =
    activeTab === "admins"
      ? filteredAdmins.length
      : activeTab === "faculty"
      ? facultyUsers.length
      : activeTab === "reps"
      ? crUsers.length
      : otherUsers.length;

  const currentLabel = TL[activeTab];

  return (
    <div className="diu-users-wrap">
      {/* 1:1 Page Lead */}
      <h1>Users &amp; administrators</h1>
      <p className="diu-usr-lead">
        Manage administrative accounts, page permissions, department scopes, access restrictions, and view verified campus users.
      </p>

      {/* User Groups Horizontal Tabs */}
      <div className="diu-usr-utabs" role="group" aria-label="User groups">
        <button
          type="button"
          data-t="admins"
          aria-pressed={activeTab === "admins"}
          onClick={() => {
            setActiveTab("admins");
            setConfirmDeleteId(null);
            setConfirmBanId(null);
          }}
        >
          Admins <em>{admins.length}</em>
        </button>
        <button
          type="button"
          data-t="faculty"
          aria-pressed={activeTab === "faculty"}
          onClick={() => {
            setActiveTab("faculty");
            setConfirmDeleteId(null);
            setConfirmBanId(null);
          }}
        >
          Faculty <em>{facultyUsers.length}</em>
        </button>
        <button
          type="button"
          data-t="reps"
          aria-pressed={activeTab === "reps"}
          onClick={() => {
            setActiveTab("reps");
            setConfirmDeleteId(null);
            setConfirmBanId(null);
          }}
        >
          Class reps <em>{crUsers.length}</em>
        </button>
        <button
          type="button"
          data-t="others"
          aria-pressed={activeTab === "others"}
          onClick={() => {
            setActiveTab("others");
            setConfirmDeleteId(null);
            setConfirmBanId(null);
          }}
        >
          Other users <em>{otherUsers.length}</em>
        </button>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="diu-usr-lay">
        {/* Left Sticky Sidebar: Access Control */}
        <aside className="diu-usr-side">
          <div className="diu-usr-ach">
            <span className="diu-usr-ic">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2>Access control</h2>
              <small>Role-based privileges</small>
            </div>
          </div>

          {/* Quick Statistic Selector Grid */}
          <div className="diu-usr-stl">
            <button
              type="button"
              data-t="admins"
              aria-pressed={activeTab === "admins"}
              onClick={() => {
                setActiveTab("admins");
                setConfirmDeleteId(null);
                setConfirmBanId(null);
              }}
            >
              <small>Admins</small>
              <b>{admins.length}</b>
            </button>
            <button
              type="button"
              data-t="faculty"
              aria-pressed={activeTab === "faculty"}
              onClick={() => {
                setActiveTab("faculty");
                setConfirmDeleteId(null);
                setConfirmBanId(null);
              }}
            >
              <small>Faculty</small>
              <b>{facultyUsers.length}</b>
            </button>
            <button
              type="button"
              data-t="reps"
              aria-pressed={activeTab === "reps"}
              onClick={() => {
                setActiveTab("reps");
                setConfirmDeleteId(null);
                setConfirmBanId(null);
              }}
            >
              <small>Class reps</small>
              <b>{crUsers.length}</b>
            </button>
            <button
              type="button"
              data-t="others"
              aria-pressed={activeTab === "others"}
              onClick={() => {
                setActiveTab("others");
                setConfirmDeleteId(null);
                setConfirmBanId(null);
              }}
            >
              <small>Students</small>
              <b>{otherUsers.length}</b>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="diu-usr-acts">
            <button type="button" className="diu-usr-bt diu-usr-p" onClick={handleOpenAdd}>
              <UserPlus className="h-4 w-4" />
              Add new admin
            </button>
            <button
              type="button"
              className="diu-usr-bt"
              onClick={() => setIsLookupOpen(true)}
            >
              <GraduationCap className="h-4 w-4 text-blue-500" />
              DIU Student Lookup
            </button>
            <button
              type="button"
              className="diu-usr-bt"
              disabled={syncing}
              onClick={() => triggerSync(true)}
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing Directory..." : "Sync user directory"}
            </button>
          </div>
        </aside>

        {/* Right Section: Search & Rows */}
        <section className="diu-usr-main">
          {/* Search Form Input */}
          <label className="diu-usr-sf">
            <Search className="h-4 w-4 text-[var(--mut)] shrink-0" />
            <input
              id="q"
              type="search"
              placeholder="Search by name, email, department or student ID"
              aria-label="Search users"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </label>

          {/* Result Count Indicator */}
          <p className="diu-usr-cnt">
            Showing {currentCount} of {currentTotal} {currentLabel}
          </p>

          {/* Table Header (Desktop) */}
          <div className="diu-usr-uh">
            <span>User / credentials</span>
            <span>Role &amp; permissions</span>
            <span>Department scope</span>
            <span style={{ textAlign: "right" }}>Actions</span>
          </div>

          {/* User List Content */}
          <div id="list">
            {/* TAB 1: ADMINS */}
            {activeTab === "admins" && (
              <>
                {filteredAdmins.length === 0 ? (
                  <div className="diu-usr-em">
                    <b>No users found</b>
                    <p>{searchQuery ? "Try a different search query." : "No administrator accounts."}</p>
                  </div>
                ) : (
                  filteredAdmins.map((admin) => {
                    const isSuper = !!admin.fullControl;
                    const canManage = !!admin.canManageAdmins;
                    const dept = admin.departments?.[0] || "all";
                    const dc = DEPT_COLORS[dept.toUpperCase()] || "#64748b";
                    const isConfirmingDelete = confirmDeleteId === admin.id;
                    const isConfirmingBan = confirmBanId === admin.id;
                    const adminName = admin.displayName || admin.name || admin.email?.split("@")[0] || "Administrator";
                    const banned = isUserBanned(admin.id, admin);

                    return (
                      <article
                        key={admin.id}
                        className="diu-usr-ur"
                        style={{ "--dc": dc } as React.CSSProperties}
                      >
                        {/* Col 1: Identity */}
                        <div className="diu-usr-id">
                          <span
                            className="diu-usr-av"
                            style={{ background: getAvatarColor(adminName) }}
                          >
                            {getInitials(adminName)}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <b>{adminName}</b>
                            <small>{admin.email || "No email"}</small>
                            <button
                              type="button"
                              className="diu-usr-uid"
                              title="Copy UID"
                              onClick={() => copyUid(admin.id)}
                            >
                              <span>UID: {admin.id}</span>
                              <Copy className="h-3 w-3 shrink-0" />
                            </button>
                          </div>
                        </div>

                        {/* Col 2: Role & Permissions */}
                        <div>
                          <span className="diu-usr-lbl diu-usr-m">Role &amp; permissions</span>
                          <div className="diu-usr-rl">
                            {banned && (
                              <span className="diu-usr-bd diu-usr-banned">
                                <Ban className="h-3 w-3" />
                                Restricted
                              </span>
                            )}
                            {isSuper ? (
                              <span className="diu-usr-bd diu-usr-sup">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Super manager
                              </span>
                            ) : (
                              <span className="diu-usr-bd diu-usr-mgr">Manager</span>
                            )}
                            {canManage && (
                              <span className="diu-usr-bd" style={{ background: "rgba(225, 29, 72, 0.15)", color: "#f43f5e" }}>
                                <ShieldAlert className="h-3.5 w-3.5" />
                                User Admin
                              </span>
                            )}
                          </div>
                          {isSuper ? (
                            <p className="diu-usr-pm diu-usr-fc">
                              Full control of every page {canManage ? "(includes Admins & Users)" : "(except Admins & Users)"}
                            </p>
                          ) : admin.permissions && admin.permissions.length > 0 ? (
                            <details className="diu-usr-pm">
                              <summary>
                                {admin.permissions.length} page
                                {admin.permissions.length === 1 ? "" : "s"} allowed
                              </summary>
                              <div className="diu-usr-pl">
                                {admin.permissions.map((pKey) => {
                                  const tabItem = TABS.find((t) => t.key === pKey);
                                  return (
                                    <span key={pKey}>{tabItem?.label || pKey}</span>
                                  );
                                })}
                              </div>
                            </details>
                          ) : (
                            <p className="diu-usr-pm">Standard administrative access</p>
                          )}
                        </div>

                        {/* Col 3: Department Scope */}
                        <div>
                          <span className="diu-usr-lbl diu-usr-m">Department scope</span>
                          <span className="diu-usr-dp">
                            <i></i>
                            {dept === "all" ? "All departments" : dept.toUpperCase()}
                          </span>
                        </div>

                        {/* Col 4: Actions */}
                        <div className="diu-usr-ru">
                          {banned ? (
                            <button
                              type="button"
                              className="diu-usr-rb gn"
                              onClick={() => handleUnban(admin.id, adminName)}
                              title="Unrestrict admin account"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Unban
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={`diu-usr-rb bn ${isConfirmingBan ? "cf" : ""}`}
                              onClick={() => {
                                if (isConfirmingBan) {
                                  void handleBan(admin.id, {
                                    email: admin.email,
                                    name: adminName,
                                    role: "Admin",
                                  });
                                } else {
                                  setConfirmBanId(admin.id);
                                  setTimeout(() => {
                                    setConfirmBanId((prev) =>
                                      prev === admin.id ? null : prev
                                    );
                                  }, 3000);
                                }
                              }}
                              title="Restrict admin account"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              {isConfirmingBan ? "Confirm Ban?" : "Ban"}
                            </button>
                          )}
                          <button
                            type="button"
                            className="diu-usr-rb"
                            onClick={() => handleOpenEdit(admin)}
                            aria-label={`Edit ${adminName}`}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isConfirmingDelete) {
                                void handleRemoveAdmin(admin.id);
                              } else {
                                setConfirmDeleteId(admin.id);
                                setTimeout(() => {
                                  setConfirmDeleteId((prev) =>
                                    prev === admin.id ? null : prev
                                  );
                                }, 3000);
                              }
                            }}
                            className={`diu-usr-rb rd ${isConfirmingDelete ? "cf" : ""}`}
                            aria-label={`Delete ${adminName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {isConfirmingDelete ? "Confirm" : ""}
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </>
            )}

            {/* TAB 2: FACULTY */}
            {activeTab === "faculty" && (
              <>
                {facultyUsers.length === 0 ? (
                  <div className="diu-usr-em">
                    <b>No users found</b>
                    <p>{searchQuery ? "Try a different search query." : "No users found in this directory."}</p>
                  </div>
                ) : (
                  facultyUsers.map((u) => {
                    const dept = u.department || "SWE";
                    const dc = DEPT_COLORS[dept.toUpperCase()] || "#7c3aed";
                    const userName = u.displayName || "Faculty Member";
                    const isConfirmingRevoke = confirmDeleteId === u.uid;
                    const isConfirmingBan = confirmBanId === u.uid;
                    const banned = isUserBanned(u.uid, u);

                    return (
                      <article
                        key={u.uid}
                        className="diu-usr-ur"
                        style={{ "--dc": dc } as React.CSSProperties}
                      >
                        <div className="diu-usr-id">
                          <span
                            className="diu-usr-av"
                            style={{ background: getAvatarColor(userName) }}
                          >
                            {getInitials(userName)}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <b>{userName}</b>
                            <small>{u.email || "No email"}</small>
                            <button
                              type="button"
                              className="diu-usr-uid"
                              title="Copy UID"
                              onClick={() => copyUid(u.uid)}
                            >
                              <span>UID: {u.uid}</span>
                              <Copy className="h-3 w-3 shrink-0" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <span className="diu-usr-lbl diu-usr-m">Role &amp; permissions</span>
                          <div className="diu-usr-rl">
                            {banned && (
                              <span className="diu-usr-bd diu-usr-banned">
                                <Ban className="h-3 w-3" />
                                Restricted
                              </span>
                            )}
                            <span className="diu-usr-bd diu-usr-fac">Faculty</span>
                          </div>
                          {u.designation && <p className="diu-usr-pm">{u.designation}</p>}
                          {u.initial && <p className="diu-usr-pm">Initial: {u.initial}</p>}
                        </div>

                        <div>
                          <span className="diu-usr-lbl diu-usr-m">Department scope</span>
                          <span className="diu-usr-dp">
                            <i></i>
                            {dept.toUpperCase()}
                          </span>
                        </div>

                        <div className="diu-usr-ru">
                          {banned ? (
                            <button
                              type="button"
                              className="diu-usr-rb gn"
                              onClick={() => handleUnban(u.uid, userName)}
                              title="Unrestrict faculty account"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Unban
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={`diu-usr-rb bn ${isConfirmingBan ? "cf" : ""}`}
                              onClick={() => {
                                if (isConfirmingBan) {
                                  void handleBan(u.uid, {
                                    email: u.email,
                                    name: userName,
                                    role: "Faculty",
                                  });
                                } else {
                                  setConfirmBanId(u.uid);
                                  setTimeout(() => {
                                    setConfirmBanId((prev) =>
                                      prev === u.uid ? null : prev
                                    );
                                  }, 3000);
                                }
                              }}
                              title="Restrict faculty account"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              {isConfirmingBan ? "Confirm Ban?" : "Ban"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (isConfirmingRevoke) {
                                void handleRevokeUser(u.uid);
                              } else {
                                setConfirmDeleteId(u.uid);
                                setTimeout(() => {
                                  setConfirmDeleteId((prev) =>
                                    prev === u.uid ? null : prev
                                  );
                                }, 3000);
                              }
                            }}
                            className={`diu-usr-rb rd ${isConfirmingRevoke ? "cf" : ""}`}
                            aria-label={`Revoke ${userName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {isConfirmingRevoke ? "Confirm" : "Revoke"}
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </>
            )}

            {/* TAB 3: CLASS REPS */}
            {activeTab === "reps" && (
              <>
                {crUsers.length === 0 ? (
                  <div className="diu-usr-em">
                    <b>No users found</b>
                    <p>{searchQuery ? "Try a different search query." : "No users found in this directory."}</p>
                  </div>
                ) : (
                  crUsers.map((u) => {
                    const dept = u.department || "SWE";
                    const dc = DEPT_COLORS[dept.toUpperCase()] || "#16a34a";
                    const userName = u.displayName || "Class Representative";
                    const isConfirmingRevoke = confirmDeleteId === u.uid;
                    const isConfirmingBan = confirmBanId === u.uid;
                    const banned = isUserBanned(u.uid, u);

                    return (
                      <article
                        key={u.uid}
                        className="diu-usr-ur"
                        style={{ "--dc": dc } as React.CSSProperties}
                      >
                        <div className="diu-usr-id">
                          <span
                            className="diu-usr-av"
                            style={{ background: getAvatarColor(userName) }}
                          >
                            {getInitials(userName)}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <b>{userName}</b>
                            <small>{u.email || "No email"}</small>
                            <button
                              type="button"
                              className="diu-usr-uid"
                              title="Copy UID"
                              onClick={() => copyUid(u.uid)}
                            >
                              <span>UID: {u.uid}</span>
                              <Copy className="h-3 w-3 shrink-0" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <span className="diu-usr-lbl diu-usr-m">Role &amp; permissions</span>
                          <div className="diu-usr-rl">
                            {banned && (
                              <span className="diu-usr-bd diu-usr-banned">
                                <Ban className="h-3 w-3" />
                                Restricted
                              </span>
                            )}
                            <span className="diu-usr-bd diu-usr-cr">Class rep</span>
                          </div>
                          {(u.batch || u.section) && (
                            <p className="diu-usr-pm">
                              Batch {u.batch || "—"} · Section {u.section || "—"}
                            </p>
                          )}
                        </div>

                        <div>
                          <span className="diu-usr-lbl diu-usr-m">Department scope</span>
                          <span className="diu-usr-dp">
                            <i></i>
                            {dept.toUpperCase()}
                          </span>
                        </div>

                        <div className="diu-usr-ru">
                          {banned ? (
                            <button
                              type="button"
                              className="diu-usr-rb gn"
                              onClick={() => handleUnban(u.uid, userName)}
                              title="Unrestrict CR account"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Unban
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={`diu-usr-rb bn ${isConfirmingBan ? "cf" : ""}`}
                              onClick={() => {
                                if (isConfirmingBan) {
                                  void handleBan(u.uid, {
                                    email: u.email,
                                    name: userName,
                                    role: "CR",
                                  });
                                } else {
                                  setConfirmBanId(u.uid);
                                  setTimeout(() => {
                                    setConfirmBanId((prev) =>
                                      prev === u.uid ? null : prev
                                    );
                                  }, 3000);
                                }
                              }}
                              title="Restrict CR account"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              {isConfirmingBan ? "Confirm Ban?" : "Ban"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (isConfirmingRevoke) {
                                void handleRevokeUser(u.uid);
                              } else {
                                setConfirmDeleteId(u.uid);
                                setTimeout(() => {
                                  setConfirmDeleteId((prev) =>
                                    prev === u.uid ? null : prev
                                  );
                                }, 3000);
                              }
                            }}
                            className={`diu-usr-rb rd ${isConfirmingRevoke ? "cf" : ""}`}
                            aria-label={`Revoke ${userName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {isConfirmingRevoke ? "Confirm" : "Revoke"}
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </>
            )}

            {/* TAB 4: STUDENTS / OTHER */}
            {activeTab === "others" && (
              <>
                {otherUsers.length === 0 ? (
                  <div className="diu-usr-em">
                    <b>No users found</b>
                    <p>{searchQuery ? "Try a different search query." : "No users found in this directory."}</p>
                  </div>
                ) : (
                  otherUsers.map((u) => {
                    const dept = u.department || "SWE";
                    const dc = DEPT_COLORS[dept.toUpperCase()] || "#d97706";
                    const userName = u.displayName || "Campus Student";
                    const isConfirmingRevoke = confirmDeleteId === u.uid;
                    const isConfirmingBan = confirmBanId === u.uid;
                    const banned = isUserBanned(u.uid, u);

                    return (
                      <article
                        key={u.uid}
                        className="diu-usr-ur"
                        style={{ "--dc": dc } as React.CSSProperties}
                      >
                        <div className="diu-usr-id">
                          <span
                            className="diu-usr-av"
                            style={{ background: getAvatarColor(userName) }}
                          >
                            {getInitials(userName)}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <b>{userName}</b>
                            <small>{u.email || "No email"}</small>
                            <button
                              type="button"
                              className="diu-usr-uid"
                              title="Copy UID"
                              onClick={() => copyUid(u.uid)}
                            >
                              <span>UID: {u.uid}</span>
                              <Copy className="h-3 w-3 shrink-0" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <span className="diu-usr-lbl diu-usr-m">Role &amp; permissions</span>
                          <div className="diu-usr-rl">
                            {banned && (
                              <span className="diu-usr-bd diu-usr-banned">
                                <Ban className="h-3 w-3" />
                                Restricted
                              </span>
                            )}
                            <span className="diu-usr-bd diu-usr-stu">Student</span>
                          </div>
                          {u.studentId && <p className="diu-usr-pm">ID {u.studentId}</p>}
                        </div>

                        <div>
                          <span className="diu-usr-lbl diu-usr-m">Department scope</span>
                          <span className="diu-usr-dp">
                            <i></i>
                            {dept.toUpperCase()}
                          </span>
                        </div>

                        <div className="diu-usr-ru">
                          {banned ? (
                            <button
                              type="button"
                              className="diu-usr-rb gn"
                              onClick={() => handleUnban(u.uid, userName)}
                              title="Unrestrict user account"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Unban
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={`diu-usr-rb bn ${isConfirmingBan ? "cf" : ""}`}
                              onClick={() => {
                                if (isConfirmingBan) {
                                  void handleBan(u.uid, {
                                    email: u.email,
                                    name: userName,
                                    role: "Student",
                                  });
                                } else {
                                  setConfirmBanId(u.uid);
                                  setTimeout(() => {
                                    setConfirmBanId((prev) =>
                                      prev === u.uid ? null : prev
                                    );
                                  }, 3000);
                                }
                              }}
                              title="Restrict user account"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              {isConfirmingBan ? "Confirm Ban?" : "Ban"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (isConfirmingRevoke) {
                                void handleRevokeUser(u.uid);
                              } else {
                                setConfirmDeleteId(u.uid);
                                setTimeout(() => {
                                  setConfirmDeleteId((prev) =>
                                    prev === u.uid ? null : prev
                                  );
                                }, 3000);
                              }
                            }}
                            className={`diu-usr-rb rd ${isConfirmingRevoke ? "cf" : ""}`}
                            aria-label={`Revoke ${userName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {isConfirmingRevoke ? "Confirm" : "Revoke"}
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Scrim Backdrop */}
      <div
        className={`diu-usr-scrim ${isModalOpen ? "on" : ""}`}
        onClick={() => !submitting && setIsModalOpen(false)}
      />

      {/* 1:1 Admin Modal */}
      <div
        className={`diu-usr-modal ${isModalOpen ? "on" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mt"
      >
        <h2 id="mt">{isEditMode ? "Edit admin" : "Add admin"}</h2>
        <p>Choose a role, the pages this person can open, and the department they can manage.</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="diu-usr-g2">
            {/* Full Name */}
            <div className="diu-usr-fgx">
              <label className="diu-usr-t" htmlFor="mn">
                Full name
              </label>
              <input
                className="diu-usr-in"
                id="mn"
                autoComplete="off"
                placeholder="e.g. John Doe"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFormErrors((prev) => ({ ...prev, name: undefined }));
                }}
                aria-invalid={!!formErrors.name}
              />
              {formErrors.name && <p className="diu-usr-er">{formErrors.name}</p>}
            </div>

            {/* Email */}
            <div className="diu-usr-fgx">
              <label className="diu-usr-t" htmlFor="me">
                Email
              </label>
              <input
                className="diu-usr-in"
                id="me"
                type="email"
                autoComplete="off"
                placeholder="admin@diu.edu.bd"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormErrors((prev) => ({ ...prev, email: undefined }));
                }}
                aria-invalid={!!formErrors.email}
              />
              {formErrors.email && <p className="diu-usr-er">{formErrors.email}</p>}
            </div>

            {/* Password (only for new admin) */}
            {!isEditMode && (
              <div className="diu-usr-fgx diu-usr-full">
                <label className="diu-usr-t" htmlFor="mp">
                  Temporary Password
                </label>
                <input
                  className="diu-usr-in"
                  id="mp"
                  type="password"
                  placeholder="Min 6 characters..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            {/* Role Select */}
            <div className="diu-usr-fgx">
              <label className="diu-usr-t" htmlFor="mr">
                Role
              </label>
              <div className="diu-usr-swp">
                <select
                  className="diu-usr-sl"
                  id="mr"
                  value={roleType}
                  onChange={(e) => handleRoleTypeChange(e.target.value as "super" | "manager")}
                >
                  <option value="super">Super manager (full control)</option>
                  <option value="manager">Manager (selected pages)</option>
                </select>
                <ChevronDown className="h-4 w-4" />
              </div>
            </div>

            {/* Department Scope */}
            <div className="diu-usr-fgx">
              <label className="diu-usr-t" htmlFor="md">
                Department scope
              </label>
              <div className="diu-usr-swp">
                <select
                  className="diu-usr-sl"
                  id="md"
                  value={deptScope}
                  onChange={(e) => setDeptScope(e.target.value)}
                >
                  <option value="all">All departments</option>
                  {deptList.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <ChevronDown className="h-4 w-4" />
              </div>
            </div>
          </div>

          {/* Roles & Scope Toggles (from Image 3) */}
          <div className="diu-usr-roles-scope">
            <span className="diu-usr-gl2" style={{ marginTop: "12px", marginBottom: "8px", display: "block" }}>
              ROLES &amp; SCOPE
            </span>

            <div className="diu-usr-toggle-card">
              <div className="diu-usr-toggle-info">
                <div className="diu-usr-toggle-title">
                  <ShieldCheck className="h-4 w-4 text-blue-400" />
                  <span>Super Admin (Full System Control)</span>
                </div>
                <p className="diu-usr-toggle-desc">
                  Super admin can access all admin panel pages except &ldquo;Admins &amp; Users&rdquo; (which requires Manage Admins access).
                </p>
              </div>
              <Switch
                checked={fullControl || roleType === "super"}
                onCheckedChange={handleToggleFullControl}
                aria-label="Super Admin (Full System Control)"
              />
            </div>

            <div className="diu-usr-toggle-card" style={{ marginTop: "8px" }}>
              <div className="diu-usr-toggle-info">
                <div className="diu-usr-toggle-title">
                  <ShieldAlert className="h-4 w-4 text-rose-400" />
                  <span>Manage Admins &amp; Users</span>
                </div>
                <p className="diu-usr-toggle-desc">
                  Grants access to the Admins &amp; Users page and authorizes managing other administrators.
                </p>
              </div>
              <Switch
                checked={canManageAdmins}
                onCheckedChange={handleToggleManageAdmins}
                aria-label="Manage Admins & Users"
              />
            </div>
          </div>

          {/* Page Permissions Box (All 26 Pages) */}
          <div className={`diu-usr-pg ${fullControl || roleType === "super" ? "off" : ""}`} style={{ marginTop: "14px" }}>
            <div className="diu-usr-pgh">
              <span>
                {fullControl || roleType === "super"
                  ? `All ${MANAGER_PAGES.length} pages (full control)`
                  : `${selectedPages.length} of ${MANAGER_PAGES.length} pages allowed`}
              </span>
              {!fullControl && roleType !== "super" && (
                <button type="button" onClick={handleSelectAllPages}>
                  {selectedPages.length === MANAGER_PAGES.length ? "Clear all" : "Select all"}
                </button>
              )}
            </div>

            <div className="diu-usr-pgl">
              {SECTIONS.map((sec) => {
                const secTabs = MANAGER_PAGES.filter((t) => t.section === sec);
                if (secTabs.length === 0) return null;
                return (
                  <div key={sec}>
                    <div className="diu-usr-gl2">{sec}</div>
                    {secTabs.map((t) => {
                      const isChecked = selectedPages.includes(t.key);
                      return (
                        <label key={t.key}>
                          <input
                            type="checkbox"
                            className="diu-usr-cb"
                            checked={isChecked}
                            onChange={() => togglePage(t.key)}
                          />
                          <span>{t.label}</span>
                        </label>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
          {formErrors.pages && !fullControl && roleType === "manager" && (
            <p className="diu-usr-er">{formErrors.pages}</p>
          )}

          {/* Modal Buttons */}
          <div className="diu-usr-mf">
            <button
              type="button"
              className="diu-usr-bt"
              disabled={submitting}
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="diu-usr-bt diu-usr-p" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEditMode ? (
                "Update admin"
              ) : (
                "Save admin"
              )}
            </button>
          </div>
        </form>
      </div>

      {/* DIU Student Lookup Modal */}
      <StudentLookupModal
        isOpen={isLookupOpen}
        onClose={() => setIsLookupOpen(false)}
        onPrefillAdmin={(studentData) => {
          resetForm();
          setName(studentData.name);
          setEmail(studentData.email);
          setDeptScope(studentData.dept || "all");
          setIsModalOpen(true);
        }}
      />
    </div>
  );
}
