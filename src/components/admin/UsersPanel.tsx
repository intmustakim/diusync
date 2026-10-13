"use client";

import { useState, useEffect, useMemo } from "react";
import {
  useAdminUsers,
  useAppUsers,
  dbWrite,
  type AdminUserRecord,
  type AppUserRecord,
} from "@/lib/db";
import { useDepartments } from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import { TABS } from "./AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  UserPlus,
  ShieldAlert,
  Trash2,
  Edit2,
  ShieldCheck,
  Mail,
  KeyRound,
  Search,
  Users as UsersIcon,
  GraduationCap,
  Clock,
  RefreshCw,
  Phone,
  CheckSquare,
  Square,
  Building,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { firebaseConfig } from "@/lib/firebase";

// Selectable tabs for permission assignment (excluding "users" which is governed by canManageAdmins)
const PERMISSION_TABS = TABS.filter((t) => t.key !== "users");

// Grouped by section for clear UI organization
const TABS_BY_SECTION = PERMISSION_TABS.reduce((acc, tab) => {
  const section = tab.section || "Other";
  if (!acc[section]) acc[section] = [];
  acc[section].push(tab);
  return acc;
}, {} as Record<string, typeof PERMISSION_TABS>);

export default function UsersPanel() {
  const { admins, loading: adminsLoading } = useAdminUsers();
  const { departments, loading: deptLoading } = useDepartments();
  const { users: rtdbUsers, loading: rtdbLoading } = useAppUsers();

  const [allUsers, setAllUsers] = useState<AppUserRecord[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editingCreatedAt, setEditingCreatedAt] = useState<number | undefined>(undefined);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [canManageAdmins, setCanManageAdmins] = useState(false);
  const [fullControl, setFullControl] = useState(false);
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Sync state between RTDB users and component state
  useEffect(() => {
    if (rtdbUsers && rtdbUsers.length > 0) {
      setAllUsers(rtdbUsers);
    } else if (!rtdbLoading && rtdbUsers.length === 0) {
      // If RTDB cache is empty on first load, trigger background sync
      triggerSync(false);
    }
  }, [rtdbUsers, rtdbLoading]);

  const triggerSync = async (notify = true) => {
    try {
      setSyncing(true);
      const res = await fetch("/api/users?sync=true");
      const data = await res.json();
      if (res.ok) {
        if (data.users && data.users.length > 0) {
          setAllUsers(data.users);
        }
        if (notify) {
          toast.success("Users synced and saved to Firebase RTDB");
        }
      } else {
        if (notify) {
          toast.error(data.error || "Failed to sync users");
        }
      }
    } catch (e: any) {
      console.error("Sync error:", e);
      if (notify) {
        toast.error(e.message || "Error syncing users");
      }
    } finally {
      setSyncing(false);
    }
  };

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setCanManageAdmins(false);
    setFullControl(false);
    setSelectedDepts([]);
    setSelectedPermissions([]);
    setIsEditMode(false);
    setEditingUid(null);
    setEditingCreatedAt(undefined);
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (admin: AdminUserRecord) => {
    resetForm();
    setIsEditMode(true);
    setEditingUid(admin.id);
    setEmail(admin.email || "");
    setCanManageAdmins(!!admin.canManageAdmins);
    setFullControl(!!admin.fullControl);
    setSelectedDepts(admin.departments || []);
    setSelectedPermissions(admin.permissions || []);
    // Preserve existing createdAt timestamp so it is never passed as undefined
    setEditingCreatedAt(admin.createdAt);
    setIsAddModalOpen(true);
  };

  const toggleDept = (deptId: string) => {
    setSelectedDepts((prev) =>
      prev.includes(deptId) ? prev.filter((d) => d !== deptId) : [...prev, deptId]
    );
  };

  const togglePermission = (tabKey: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(tabKey) ? prev.filter((k) => k !== tabKey) : [...prev, tabKey]
    );
  };

  const handleSelectAllPermissions = () => {
    setSelectedPermissions(PERMISSION_TABS.map((t) => t.key));
  };

  const handleClearPermissions = () => {
    setSelectedPermissions([]);
  };

  const handlePresetRoutine = () => {
    setSelectedPermissions(["dashboard", "routine", "versions", "documents", "faculty", "review"]);
  };

  const handlePresetContent = () => {
    setSelectedPermissions(["dashboard", "content", "menu-manager", "footer", "contact", "promotion"]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      let targetUid = editingUid;

      // If it's a new user, create authentication credentials via secondary app
      if (!isEditMode) {
        if (!email || !password) {
          toast.error("Email and password are required for new users");
          setSubmitting(false);
          return;
        }

        const tempAppName = `SecondaryApp-${Date.now()}`;
        const tempApp = initializeApp(firebaseConfig, tempAppName);
        const tempAuth = getAuth(tempApp);

        try {
          const userCredential = await createUserWithEmailAndPassword(tempAuth, email, password);
          targetUid = userCredential.user.uid;
          await tempAuth.signOut();
        } catch (error: any) {
          toast.error(error.message || "Failed to create authentication account");
          await deleteApp(tempApp).catch(() => {});
          setSubmitting(false);
          return;
        }
        await deleteApp(tempApp).catch(() => {});
      }

      if (!targetUid) {
        toast.error("User ID missing");
        setSubmitting(false);
        return;
      }

      // Safe createdAt calculation - never undefined!
      const validCreatedAt = editingCreatedAt || Date.now();

      // Save admin roles and permissions to Realtime DB
      await dbWrite.saveAdmin(targetUid, {
        email,
        canManageAdmins,
        fullControl,
        departments: fullControl ? [] : selectedDepts,
        permissions: fullControl ? [] : selectedPermissions,
        createdAt: validCreatedAt,
        updatedAt: Date.now(),
      });

      // Update cached user role in app_users
      await dbWrite.saveAppUser(targetUid, {
        uid: targetUid,
        email,
        role: "Admin",
        status: "admin",
        updatedAt: Date.now(),
      });

      toast.success(isEditMode ? "Admin updated successfully" : "Admin created successfully");
      setIsAddModalOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    if (
      !confirm(
        "Are you sure you want to revoke this user's admin access? They will no longer be able to log in to the admin panel."
      )
    )
      return;
    try {
      await dbWrite.deleteAdmin(uid);
      // Update app_users record
      await dbWrite.saveAppUser(uid, {
        role: "Other",
        status: "revoked",
        updatedAt: Date.now(),
      });
      toast.success("Admin access revoked");
    } catch (error: any) {
      toast.error("Failed to remove admin: " + error.message);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return allUsers;
    return allUsers.filter((u) => {
      const email = (u.email || "").toLowerCase();
      const name = (u.displayName || "").toLowerCase();
      const dept = (u.department || "").toLowerCase();
      const initial = (u.initial || "").toLowerCase();
      const batch = (u.batch || "").toLowerCase();
      const sec = (u.section || "").toLowerCase();
      return (
        email.includes(q) ||
        name.includes(q) ||
        dept.includes(q) ||
        initial.includes(q) ||
        batch.includes(q) ||
        sec.includes(q)
      );
    });
  }, [allUsers, searchQuery]);

  const facultyUsers = useMemo(
    () => filteredUsers.filter((u) => u.role === "Faculty"),
    [filteredUsers]
  );
  const crUsers = useMemo(
    () => filteredUsers.filter((u) => u.role === "CR"),
    [filteredUsers]
  );
  const otherUsers = useMemo(
    () => filteredUsers.filter((u) => u.role === "Other"),
    [filteredUsers]
  );

  const filteredAdmins = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return admins;
    return admins.filter((a) => (a.email || "").toLowerCase().includes(q));
  }, [admins, searchQuery]);

  if (adminsLoading || deptLoading) {
    return (
      <div className="p-8 text-center text-muted-foreground animate-pulse">
        Loading admin directory...
      </div>
    );
  }

  const UserAvatar = ({ user }: { user: any }) => {
    const [error, setError] = useState(false);
    const name = user.displayName || user.email || "U";
    const src =
      user.photoURL && !error
        ? user.photoURL
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(
            name
          )}&background=random&color=fff&size=100`;

    return (
      <img
        src={src}
        alt={name}
        className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-border"
        onError={() => setError(true)}
      />
    );
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Users & Admins</h2>
          <p className="text-sm text-muted-foreground">
            Manage administrative roles, page permissions, and view verified campus users.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => triggerSync(true)}
            disabled={syncing}
            className="gap-2 shrink-0 rounded-xl"
            title="Sync user directory with Firebase"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-primary" : ""}`} />
            <span>{syncing ? "Syncing..." : "Sync Users"}</span>
          </Button>
          <Button onClick={handleOpenAdd} className="shrink-0 gap-2 rounded-xl">
            <UserPlus className="w-4 h-4" />
            Add Admin
          </Button>
        </div>
      </div>

      {/* Quick Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="rounded-2xl border bg-card/60 backdrop-blur-sm shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Admins</p>
              <h3 className="text-2xl font-bold mt-0.5">{admins.length}</h3>
            </div>
            <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border bg-card/60 backdrop-blur-sm shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Faculty</p>
              <h3 className="text-2xl font-bold mt-0.5">
                {allUsers.filter((u) => u.role === "Faculty").length}
              </h3>
            </div>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border bg-card/60 backdrop-blur-sm shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Class Reps</p>
              <h3 className="text-2xl font-bold mt-0.5">
                {allUsers.filter((u) => u.role === "CR").length}
              </h3>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <UsersIcon className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border bg-card/60 backdrop-blur-sm shadow-xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Other Users</p>
              <h3 className="text-2xl font-bold mt-0.5">
                {allUsers.filter((u) => u.role === "Other").length}
              </h3>
            </div>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs Container */}
      <Card className="rounded-2xl border bg-card shadow-xs">
        <CardHeader className="pb-4 border-b">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-primary" />
                User Directory & Access Control
              </CardTitle>
              <CardDescription>
                Synchronized directly from Firebase Realtime Database with instant caching.
              </CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, dept..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-background rounded-xl"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-3 sm:p-6 sm:pt-4">
          <Tabs defaultValue="admins" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-4 h-auto p-1 bg-muted/60 rounded-xl">
              <TabsTrigger
                value="admins"
                className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-1 rounded-lg"
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Admins ({filteredAdmins.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="faculty"
                className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-1 rounded-lg"
              >
                <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Faculty ({facultyUsers.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="cr"
                className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-1 rounded-lg"
              >
                <UsersIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>CRs ({crUsers.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="other"
                className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-1 rounded-lg"
              >
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Other ({otherUsers.length})</span>
              </TabsTrigger>
            </TabsList>

            {/* ADMINS TAB */}
            <TabsContent value="admins" className="mt-0">
              <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
                <div className="overflow-x-auto">
                  <Table className="min-w-[660px]">
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="w-[220px]">Admin / Email</TableHead>
                        <TableHead>System Role & Permissions</TableHead>
                        <TableHead>Departments</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredAdmins.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                            No administrators found matching your search.
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredAdmins.map((admin) => {
                          const hasCustomPermissions =
                            !admin.fullControl &&
                            admin.permissions &&
                            admin.permissions.length > 0;
                          return (
                            <TableRow key={admin.id}>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  <UserAvatar
                                    user={{ email: admin.email, displayName: admin.email }}
                                  />
                                  <div>
                                    <div className="font-medium text-foreground">
                                      {admin.email || "Legacy User"}
                                    </div>
                                    <div
                                      className="text-xs text-muted-foreground font-mono truncate max-w-[130px]"
                                      title={admin.id}
                                    >
                                      {admin.id.substring(0, 10)}...
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-1.5 items-start">
                                  <div className="flex flex-wrap gap-1.5">
                                    {admin.canManageAdmins && (
                                      <Badge
                                        variant="destructive"
                                        className="bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20 text-xs"
                                      >
                                        Super Admin Manager
                                      </Badge>
                                    )}
                                    {admin.fullControl ? (
                                      <Badge
                                        variant="default"
                                        className="bg-primary/90 text-primary-foreground text-xs"
                                      >
                                        Super Admin (All Pages)
                                      </Badge>
                                    ) : hasCustomPermissions ? (
                                      <Badge
                                        variant="secondary"
                                        className="bg-blue-500/10 text-blue-500 border-blue-500/20 text-xs"
                                      >
                                        {admin.permissions?.length} Pages Allowed
                                      </Badge>
                                    ) : (
                                      <Badge variant="outline" className="text-xs">
                                        Default Access
                                      </Badge>
                                    )}
                                  </div>

                                  {/* Preview badges of specific allowed pages if customized */}
                                  {hasCustomPermissions && (
                                    <div className="flex flex-wrap gap-1 mt-0.5">
                                      {admin.permissions?.slice(0, 4).map((tabKey) => {
                                        const tabInfo = TABS.find((t) => t.key === tabKey);
                                        return (
                                          <span
                                            key={tabKey}
                                            className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                                          >
                                            {tabInfo?.label || tabKey}
                                          </span>
                                        );
                                      })}
                                      {(admin.permissions?.length || 0) > 4 && (
                                        <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                          +{(admin.permissions?.length || 0) - 4} more
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {admin.fullControl ? (
                                  <span className="text-muted-foreground text-xs">
                                    All Departments
                                  </span>
                                ) : admin.departments && admin.departments.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {admin.departments.map((d) => {
                                      const deptObj = departments.find((dept) => dept.id === d);
                                      return (
                                        <Badge key={d} variant="outline" className="text-xs">
                                          {deptObj ? formatDeptName(deptObj) : d}
                                        </Badge>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-xs italic">
                                    None
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-1.5">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleOpenEdit(admin)}
                                    className="h-8 w-8 rounded-lg hover:bg-muted"
                                    title="Edit Roles & Page Permissions"
                                  >
                                    <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleRemoveAdmin(admin.id)}
                                    className="h-8 w-8 rounded-lg hover:bg-destructive/10 text-destructive"
                                    title="Revoke Admin Access"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* FACULTY TAB */}
            <TabsContent value="faculty" className="mt-0">
              <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
                <div className="overflow-x-auto">
                  <Table className="min-w-[620px]">
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="w-[240px]">Faculty Member</TableHead>
                        <TableHead>Designation & Dept</TableHead>
                        <TableHead>Contact Info</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {facultyUsers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                            No faculty records found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        facultyUsers.map((f) => (
                          <TableRow key={f.uid}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <UserAvatar user={f} />
                                <div>
                                  <div className="font-medium text-foreground flex items-center gap-1.5">
                                    {f.displayName || "Faculty Member"}
                                    {f.initial && (
                                      <Badge
                                        variant="secondary"
                                        className="text-[10px] px-1 py-0 h-4 font-mono uppercase bg-blue-500/10 text-blue-500"
                                      >
                                        {f.initial}
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="text-xs text-muted-foreground truncate">
                                    {f.email || "No email"}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs">
                                <div className="font-medium text-foreground">
                                  {f.designation || "Faculty"}
                                </div>
                                <div className="text-muted-foreground">
                                  {f.department ? `Dept: ${f.department}` : "General Faculty"}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs space-y-0.5">
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <Mail className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{f.email || "—"}</span>
                                </div>
                                {f.phone && (
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <Phone className="w-3 h-3 shrink-0" />
                                    <span>{f.phone}</span>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge
                                variant="outline"
                                className="text-[11px] bg-blue-500/5 text-blue-500 border-blue-500/20"
                              >
                                {f.source === "auth" ? "Active Account" : "Faculty Directory"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* CR TAB */}
            <TabsContent value="cr" className="mt-0">
              <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
                <div className="overflow-x-auto">
                  <Table className="min-w-[620px]">
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="w-[220px]">Representative</TableHead>
                        <TableHead>Academic Details</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {crUsers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                            No Class Representative records found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        crUsers.map((cr) => (
                          <TableRow key={cr.uid}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <UserAvatar user={cr} />
                                <div>
                                  <div className="font-medium text-foreground">
                                    {cr.displayName || "Class Representative"}
                                  </div>
                                  <div className="text-xs text-muted-foreground truncate">
                                    {cr.email}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1 text-xs">
                                {cr.department && (
                                  <Badge variant="outline" className="text-[10px]">
                                    {cr.department}
                                  </Badge>
                                )}
                                {cr.batch && (
                                  <Badge variant="secondary" className="text-[10px]">
                                    Batch {cr.batch}
                                  </Badge>
                                )}
                                {cr.section && (
                                  <Badge variant="secondary" className="text-[10px]">
                                    Sec {cr.section}
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs space-y-0.5">
                                <div className="text-muted-foreground truncate">{cr.email}</div>
                                {cr.phone && (
                                  <div className="text-muted-foreground font-mono">{cr.phone}</div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge
                                variant="outline"
                                className="text-[11px] bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                              >
                                Approved CR
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            {/* OTHER TAB */}
            <TabsContent value="other" className="mt-0">
              <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
                <div className="overflow-x-auto">
                  <Table className="min-w-[580px]">
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="w-[240px]">User / Email</TableHead>
                        <TableHead>UID</TableHead>
                        <TableHead>Created Date</TableHead>
                        <TableHead className="text-right">Last Sign-In</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {otherUsers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                            No other users found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        otherUsers.map((u) => (
                          <TableRow key={u.uid}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2">
                                <UserAvatar user={u} />
                                <div>
                                  <div className="font-medium text-foreground">
                                    {u.displayName || "Student / User"}
                                  </div>
                                  <div className="text-xs text-muted-foreground truncate">
                                    {u.email || "No email"}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div
                                className="text-xs font-mono text-muted-foreground truncate max-w-[120px]"
                                title={u.uid}
                              >
                                {u.uid.substring(0, 12)}...
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-xs text-muted-foreground">
                                {u.creationTime
                                  ? new Date(u.creationTime).toLocaleDateString()
                                  : "Unknown"}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              <span className="text-xs text-muted-foreground">
                                {u.lastSignInTime
                                  ? new Date(u.lastSignInTime).toLocaleDateString()
                                  : "Never"}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Add / Edit Admin Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <DialogHeader>
              <DialogTitle>
                {isEditMode ? "Edit Administrator & Permissions" : "Add New Administrator"}
              </DialogTitle>
              <DialogDescription>
                {isEditMode
                  ? "Configure custom page access permissions and department scopes for this admin."
                  : "Create an administrator account and assign granular page access."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              {/* Account Credentials */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="admin@example.com"
                      className="pl-9 rounded-xl"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={isEditMode}
                      required
                    />
                  </div>
                </div>

                {!isEditMode && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Temporary Password</Label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="••••••••"
                        className="pl-9 rounded-xl"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Roles & Page Permissions */}
              <div className="border-t pt-5 space-y-5">
                <h4 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
                  Roles & Scope
                </h4>

                {/* Super Admin Switch */}
                <div className="flex items-start justify-between rounded-xl border p-4 shadow-2xs bg-card">
                  <div className="space-y-0.5 pr-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-primary" />
                      <Label className="text-base font-semibold">
                        Super Admin (Full System Control)
                      </Label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Super admin can access all admin panel pages except &ldquo;Admins & Users&rdquo; (which requires Manage Admins access).
                    </p>
                  </div>
                  <Switch checked={fullControl} onCheckedChange={setFullControl} />
                </div>

                {/* Manage Admins Switch */}
                <div className="flex items-start justify-between rounded-xl border p-4 shadow-2xs bg-card">
                  <div className="space-y-0.5 pr-4">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-destructive" />
                      <Label className="text-base font-semibold">
                        Manage Admins & Users
                      </Label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Grants access to the Admins & Users page and authorizes managing other administrators.
                    </p>
                  </div>
                  <Switch checked={canManageAdmins} onCheckedChange={setCanManageAdmins} />
                </div>

                {/* Granular Page Permissions (shown when not Full Control) */}
                {fullControl ? (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3">
                    <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <div className="text-xs text-muted-foreground leading-relaxed">
                      <strong className="text-foreground font-semibold block mb-0.5">
                        Super Admin Access Active
                      </strong>
                      This admin automatically has access to all pages (Routine Manager, Documents, AI Review, Parser, Content, SEO, Settings, etc.), except &ldquo;Admins & Users&rdquo; which is restricted to authorized admin managers.
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border p-4 bg-muted/15">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/60">
                      <div>
                        <Label className="text-sm font-semibold flex items-center gap-1.5">
                          <span>Page Permissions</span>
                          <Badge variant="secondary" className="text-[10px]">
                            {selectedPermissions.length} / {PERMISSION_TABS.length} Selected
                          </Badge>
                        </Label>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Select which admin panel pages this administrator is permitted to access.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleSelectAllPermissions}
                          className="h-7 text-xs px-2 rounded-lg"
                        >
                          Select All
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleClearPermissions}
                          className="h-7 text-xs px-2 rounded-lg"
                        >
                          Clear
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handlePresetRoutine}
                          className="h-7 text-xs px-2 text-primary"
                        >
                          Routine Staff
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handlePresetContent}
                          className="h-7 text-xs px-2 text-primary"
                        >
                          Content Staff
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-4 pt-2">
                      {Object.entries(TABS_BY_SECTION).map(([section, tabs]) => (
                        <div key={section} className="space-y-2">
                          <span className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground block">
                            {section}
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {tabs.map((tab) => {
                              const TabIcon = tab.icon;
                              const isChecked = selectedPermissions.includes(tab.key);
                              return (
                                <button
                                  type="button"
                                  key={tab.key}
                                  onClick={() => togglePermission(tab.key)}
                                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                    isChecked
                                      ? "bg-primary/10 border-primary/40 text-foreground shadow-2xs"
                                      : "bg-background hover:bg-muted/50 border-border/80 text-muted-foreground"
                                  }`}
                                >
                                  <div
                                    className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                                      isChecked
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted text-muted-foreground"
                                    }`}
                                  >
                                    <TabIcon className="w-3.5 h-3.5" />
                                  </div>
                                  <span className="text-xs font-medium truncate flex-1">
                                    {tab.label}
                                  </span>
                                  {isChecked ? (
                                    <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                                  ) : (
                                    <Square className="w-4 h-4 text-muted-foreground/40 shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Department Access (shown when not Full Control) */}
                {!fullControl && (
                  <div className="space-y-3 rounded-xl border p-4 bg-muted/15">
                    <div className="flex items-center justify-between pb-1 border-b border-border/60">
                      <div>
                        <Label className="text-sm font-semibold">Department Access Scope</Label>
                        <p className="text-xs text-muted-foreground">
                          Select which academic departments this user can view and edit routines for.
                        </p>
                      </div>
                      <Badge variant="secondary" className="text-[10px]">
                        {selectedDepts.length} / {departments.length} Depts
                      </Badge>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                      {departments.map((dept) => (
                        <div
                          key={dept.id}
                          className="flex items-center space-x-2.5 bg-background p-2.5 rounded-xl border border-border/80"
                        >
                          <Switch
                            id={`dept-${dept.id}`}
                            checked={selectedDepts.includes(dept.id)}
                            onCheckedChange={() => toggleDept(dept.id)}
                          />
                          <Label
                            htmlFor={`dept-${dept.id}`}
                            className="font-normal cursor-pointer text-xs truncate flex items-center gap-1.5"
                          >
                            <Building className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <span>{formatDeptName(dept)}</span>
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="rounded-xl">
                {submitting ? "Saving..." : isEditMode ? "Save Changes" : "Create Admin"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
