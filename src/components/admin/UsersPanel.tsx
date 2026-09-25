"use client";

import { useState } from "react";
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
import { UserPlus, ShieldAlert, Trash2, Edit2, ShieldCheck, Mail, Calendar, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword } from "firebase/auth";
import { firebaseConfig } from "@/lib/firebase";

export default function UsersPanel() {
  const { admins, loading } = useAdminUsers();
  const { departments, loading: deptLoading } = useDepartments();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUid, setEditingUid] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [canManageAdmins, setCanManageAdmins] = useState(false);
  const [fullControl, setFullControl] = useState(false);
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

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
    } catch (error: any) {
      toast.error("Failed to remove admin: " + error.message);
    }
  };

  if (loading || deptLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading admins...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Users & Admins</h2>
          <p className="text-muted-foreground">Manage administrative access and roles across the system.</p>
        </div>
        <Button onClick={handleOpenAdd} className="shrink-0 gap-2">
          <UserPlus className="w-4 h-4" />
          Add Admin
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" />
            Active Administrators
          </CardTitle>
          <CardDescription>
            These users currently have access to the admin panel based on their assigned roles.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 sm:pt-0">
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>User / Email</TableHead>
                  <TableHead>Role & Access</TableHead>
                  <TableHead>Departments</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No admins found.
                    </TableCell>
                  </TableRow>
                ) : (
                  admins.map((admin) => (
                    <TableRow key={admin.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {(admin.email?.[0] || "?").toUpperCase()}
                          </div>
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
        </CardContent>
      </Card>

      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-md md:max-w-lg">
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
                    <div className="grid grid-cols-2 gap-2 mt-3">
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
