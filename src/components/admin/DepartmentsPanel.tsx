import { useState } from "react";
import { toast } from "sonner";
import { Building2, Pencil, Plus, Trash2 } from "lucide-react";
import { dbWrite, useDepartments, useVersionsMeta } from "@/lib/db";
import { departmentSlug } from "@/lib/departments";
import { AdminButton, Card, Field, Panel } from "./ui";

export function DepartmentsPanel() {
  const { departments } = useDepartments();
  const { versions } = useVersionsMeta();
  const [name, setName] = useState("");
  const [shortName, setShortName] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editShort, setEditShort] = useState("");

  const startEdit = (id: string, currentName: string, currentShort: string) => {
    setEditing(id);
    setConfirming(null);
    setEditName(currentName);
    setEditShort(currentShort);
  };

  const saveEdit = async (id: string, order?: number) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      toast.error("The department name cannot be empty.");
      return;
    }
    await dbWrite.saveDepartment(id, {
      name: trimmed,
      shortName: editShort.trim().toUpperCase() || trimmed.slice(0, 4).toUpperCase(),
      order: order ?? 0,
    });
    setEditing(null);
    toast.success("Department updated.");
  };

  const add = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Type the department name first.");
      return;
    }
    const id = departmentSlug(shortName.trim() || trimmed);
    if (!id) {
      toast.error("That name cannot be used. Try letters and numbers.");
      return;
    }
    if (departments.some((item) => item.id === id)) {
      toast.error("A department with that short name already exists.");
      return;
    }
    await dbWrite.saveDepartment(id, {
      name: trimmed,
      shortName: shortName.trim().toUpperCase() || trimmed.slice(0, 4).toUpperCase(),
      order: departments.length,
    });
    setName("");
    setShortName("");
    toast.success("Department added.");
  };

  const remove = async (id: string) => {
    await dbWrite.deleteDepartment(id);
    await dbWrite.clearActiveVersion(id);
    setConfirming(null);
    toast.success("Department removed.");
  };

  return (
    <Panel
      title="Departments"
      description="Add every department that publishes a routine. Students pick one from the search box."
    >
      <Card>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-end">
          <Field
            label="Department name"
            value={name}
            onChange={setName}
            placeholder="Computer Science and Engineering"
          />
          <Field
            label="Short name"
            value={shortName}
            onChange={setShortName}
            placeholder="CSE"
          />
          <div className="pb-0.5">
            <AdminButton onClick={() => void add()}>
              <Plus className="h-4 w-4" /> Add department
            </AdminButton>
          </div>
        </div>
      </Card>

      <Card>
        {departments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No departments yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {departments.map((item) => {
              const count = versions.filter(
                (version) => (version.department ?? "swe") === item.id,
              ).length;
              return (
                <li key={item.id} className="py-3">
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate text-sm font-semibold">
                        <Building2 className="h-4 w-4 text-primary" />
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.shortName || item.id} · {count} routine
                        {count === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-self-end">
                      <AdminButton
                        variant="ghost"
                        onClick={() =>
                          startEdit(item.id, item.name, item.shortName || "")
                        }
                      >
                        <Pencil className="h-4 w-4" /> Edit
                      </AdminButton>
                      <AdminButton
                        variant="danger"
                        onClick={() => setConfirming(item.id)}
                      >
                        <Trash2 className="h-4 w-4" /> Remove
                      </AdminButton>
                    </div>
                  </div>
                  {editing === item.id ? (
                    <div className="mt-3 rounded-lg border border-border bg-secondary/40 p-3">
                      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
                        <Field
                          label="Department name"
                          value={editName}
                          onChange={setEditName}
                          placeholder="Computer Science and Engineering"
                        />
                        <Field
                          label="Short name"
                          value={editShort}
                          onChange={setEditShort}
                          placeholder="CSE"
                        />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <AdminButton onClick={() => void saveEdit(item.id, item.order)}>
                          Save changes
                        </AdminButton>
                        <AdminButton variant="ghost" onClick={() => setEditing(null)}>
                          Cancel
                        </AdminButton>
                      </div>
                    </div>
                  ) : null}
                  {confirming === item.id ? (
                    <div className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3">
                      <p className="text-sm">
                        Remove {item.name}? Saved routines stay, but students will no
                        longer see this department.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <AdminButton
                          variant="danger"
                          onClick={() => void remove(item.id)}
                        >
                          Yes, remove
                        </AdminButton>
                        <AdminButton variant="ghost" onClick={() => setConfirming(null)}>
                          Cancel
                        </AdminButton>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </Panel>
  );
}
