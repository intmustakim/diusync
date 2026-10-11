"use client";

import { useState, useEffect } from "react";
import { useAdminUsers, dbWrite, type AdminUserRecord } from "@/lib/db";
import { useDepartments } from "@/lib/db";
import { formatDeptName } from "@/lib/departments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserPlus, ShieldAlert, Trash2, Edit2, ShieldCheck, Mail, Calendar, KeyRound, Search, Users as UsersIcon, GraduationCap, Clock } from "lucide-react";
import { toast } from "sonner";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { firebaseConfig } from "@/lib/firebase";

export default function UsersPanel() {
  const { admins, loading: adminsLoading } = useAdminUsers();
  const { departments, loading: deptLoading } = useDepartments();

  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUid, setEditingUid] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [canManageAdmins, setCanManageAdmins] = useState(false);
  const [fullControl, setFullControl] = useState(false);
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const res = await fetch("/api/users");
      const text = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(text);
      } catch (e) {
        toast.error("Not JSON (Status " + res.status + "): " + text.substring(0, 100));
        return;
      }
      
      if (res.ok) {
        setAllUsers(data.users || []);
      } else {
        toast.error(data.error || "Failed to fetch users (status: " + res.status + ")");
      }
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Error fetching users");
    } finally {
      setUsersLoading(false);
    }
  };

  const resetForm = () => {
    setEmail("");
    setPassword("");
    setCanManageAdmins(false);
    setFullControl(false);
    setSelectedDepts([]);
    setIsEditMode(false);
    setEditingUid(null);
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
    setIsAddModalOpen(true);
  };

  const toggleDept = (deptId: string) => {
    setSelectedDepts(prev => 
      prev.includes(deptId) ? prev.filter(d => d !== deptId) : [...prev, deptId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      let targetUid = editingUid;

      // If it's a new user, create them in Firebase Auth via a secondary app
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

      // Save admin roles to Realtime DB
      await dbWrite.saveAdmin(targetUid, {
        email,
        canManageAdmins,
        fullControl,
        departments: fullControl ? [] : selectedDepts,
        createdAt: isEditMode ? undefined : Date.now(),
      });

      toast.success(isEditMode ? "Admin updated successfully" : "Admin created successfully");
      setIsAddModalOpen(false);
      resetForm();
      fetchUsers(); // Refresh the users list
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    if (!confirm("Are you sure you want to revoke this user's admin access? They will no longer be able to log in to the admin panel.")) return;
    try {
      await dbWrite.deleteAdmin(uid);
      toast.success("Admin access revoked");
      fetchUsers();
    } catch (error: any) {
      toast.error("Failed to remove admin: " + error.message);
    }
  };

  const filteredUsers = allUsers.filter(u => 
    (u.email || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
    (u.displayName || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getFilteredByRole = (roleStr: string) => {
    return filteredUsers.filter(u => u.role === roleStr);
  };

  const facultyUsers = getFilteredByRole("Faculty");
  const crUsers = getFilteredByRole("CR");
  const otherUsers = getFilteredByRole("Other");

  if (adminsLoading || deptLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading admins...</div>;
  }

const UserAvatar = ({ user }: { user: any }) => {
  const [error, setError] = useState(false);
  const name = user.displayName || user.email || "U";
  const src = user.photoURL && !error 
    ? user.photoURL 
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff&size=100`;

  return (
    <img 
      src={src} 
      alt={name} 
      className="w-8 h-8 rounded-full object-cover shrink-0" 
      onError={() => setError(true)} 
    />
  );
};

  const renderUsersTable = (users: any[], roleName: string) => (
    <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
      <div className="overflow-x-auto">
        <Table className="min-w-[580px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[220px]">User / Email</TableHead>
              <TableHead>UID</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead>Last Sign-In</TableHead>
            </TableRow>
          </TableHeader>
        <TableBody>
          {users.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                No {roleName} users found.
              </TableCell>
            </TableRow>
          ) : (
            users.map((u) => (
              <TableRow key={u.uid}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <UserAvatar user={u} />
                    <div>
                      <div className="font-medium">{u.displayName || "Unknown User"}</div>
                      <div className="text-xs text-muted-foreground truncate">{u.email || "No email"}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-xs font-mono text-muted-foreground" title={u.uid}>
                    {u.uid.substring(0, 10)}...
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-xs text-muted-foreground">
                    {u.creationTime ? new Date(u.creationTime).toLocaleDateString() : "Unknown"}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-xs text-muted-foreground">
                    {u.lastSignInTime ? new Date(u.lastSignInTime).toLocaleDateString() : "Unknown"}
                  </span>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Users & Admins</h2>
          <p className="text-muted-foreground">Manage administrative access and view user roles.</p>
        </div>
        <Button onClick={handleOpenAdd} className="shrink-0 gap-2">
          <UserPlus className="w-4 h-4" />
          Add Admin
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4 border-b">
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-primary" />
                User Management
              </CardTitle>
              <CardDescription>
                View all registered users and manage system administrators.
              </CardDescription>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
              <Input 
                placeholder="Search by email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-background"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 sm:pt-4">
          <Tabs defaultValue="admins" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-4 h-auto p-1 bg-muted/60">
              <TabsTrigger value="admins" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-1">
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Admins</span>
              </TabsTrigger>
              <TabsTrigger value="faculty" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-1">
                <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Faculty</span>
              </TabsTrigger>
              <TabsTrigger value="cr" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-1">
                <UsersIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>CRs</span>
              </TabsTrigger>
              <TabsTrigger value="other" className="gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-1">
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Other</span>
              </TabsTrigger>
            </TabsList>

            {/* ADMINS TAB */}
            <TabsContent value="admins" className="mt-0">
              <div className="rounded-xl border border-border/80 overflow-hidden bg-card">
                <div className="overflow-x-auto">
                  <Table className="min-w-[620px]">
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="w-[220px]">User / Email</TableHead>
                        <TableHead>Role & Access</TableHead>
                        <TableHead>Departments</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                  <TableBody>
                    {admins.filter(a => (a.email || "").toLowerCase().includes(searchQuery.toLowerCase())).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                          No admins found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      admins
                        .filter(a => (a.email || "").toLowerCase().includes(searchQuery.toLowerCase()))
                        .map((admin) => (
                        <TableRow key={admin.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <UserAvatar user={{ email: admin.email, displayName: admin.email }} />
                              <div>
                                <div>{admin.email || "Legacy User"}</div>
                                <div className="text-xs text-muted-foreground font-mono truncate max-w-[120px]" title={admin.id}>
                                  {admin.id.substring(0, 8)}...
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-2">
                              {admin.canManageAdmins && (
                                <Badge variant="destructive" className="bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20">Super Admin</Badge>
                              )}
                              {admin.fullControl ? (
                                <Badge variant="default">Full Control</Badge>
                              ) : (
                                <Badge variant="secondary">Dept Access</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {admin.fullControl ? (
                              <span className="text-muted-foreground text-sm">All Departments</span>
                            ) : admin.departments && admin.departments.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {admin.departments.map(d => {
                                  const deptObj = departments.find(dept => dept.id === d);
                                  return (
                                    <Badge key={d} variant="outline" className="text-xs">
                                      {deptObj ? formatDeptName(deptObj) : d}
                                    </Badge>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm italic">None</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(admin)} title="Edit Roles">
                                <Edit2 className="w-4 h-4 text-muted-foreground" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleRemoveAdmin(admin.id)} title="Revoke Access">
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </div>
              </div>
            </TabsContent>

            {/* FACULTY TAB */}
            <TabsContent value="faculty" className="mt-0">
              {usersLoading ? (
                <div className="py-8 text-center text-muted-foreground animate-pulse">Loading faculty...</div>
              ) : renderUsersTable(facultyUsers, "Faculty")}
            </TabsContent>

            {/* CR TAB */}
            <TabsContent value="cr" className="mt-0">
              {usersLoading ? (
                <div className="py-8 text-center text-muted-foreground animate-pulse">Loading CRs...</div>
              ) : renderUsersTable(crUsers, "CR")}
            </TabsContent>

            {/* OTHER TAB */}
            <TabsContent value="other" className="mt-0">
              {usersLoading ? (
                <div className="py-8 text-center text-muted-foreground animate-pulse">Loading users...</div>
              ) : renderUsersTable(otherUsers, "Other")}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Add / Edit Admin Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="w-[95vw] max-w-lg max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-2xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{isEditMode ? "Edit Administrator" : "Add New Administrator"}</DialogTitle>
              <DialogDescription>
                {isEditMode 
                  ? "Update this user's roles and permissions." 
                  : "Create a new admin account. They will be able to log in with these credentials."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="admin@example.com" 
                      className="pl-9"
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
                        className="pl-9"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required 
                        minLength={6}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t pt-4 space-y-5">
                <h4 className="text-sm font-semibold">Access & Permissions</h4>
                
                <div className="flex items-center justify-between rounded-lg border p-4 shadow-sm">
                  <div className="space-y-0.5">
                    <Label className="text-base">Super Admin Access</Label>
                    <p className="text-sm text-muted-foreground max-w-[250px]">
                      Allow this user to manage other admins and access this page.
                    </p>
                  </div>
                  <Switch checked={canManageAdmins} onCheckedChange={setCanManageAdmins} />
                </div>

                <div className="flex items-center justify-between rounded-lg border p-4 shadow-sm">
                  <div className="space-y-0.5">
                    <Label className="text-base">Full System Control</Label>
                    <p className="text-sm text-muted-foreground max-w-[250px]">
                      Grant access to all departments and global site settings.
                    </p>
                  </div>
                  <Switch checked={fullControl} onCheckedChange={setFullControl} />
                </div>

                {!fullControl && (
                  <div className="space-y-3 rounded-lg border p-4 bg-muted/20">
                    <Label className="text-base">Department Access</Label>
                    <p className="text-sm text-muted-foreground">
                      Select which departments this user can manage routines for.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                      {departments.map((dept) => (
                        <div key={dept.id} className="flex items-center space-x-2 bg-background p-2 rounded border">
                          <Switch 
                            id={`dept-${dept.id}`}
                            checked={selectedDepts.includes(dept.id)}
                            onCheckedChange={() => toggleDept(dept.id)}
                          />
                          <Label htmlFor={`dept-${dept.id}`} className="font-normal cursor-pointer text-sm">
                            {formatDeptName(dept)}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : isEditMode ? "Save Changes" : "Create Admin"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
