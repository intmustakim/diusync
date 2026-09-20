import { useState } from "react";
import { Plus, Trash2, Edit2, CheckCircle2, XCircle, Info, AlertTriangle } from "lucide-react";
import { useBroadcasts, dbWrite } from "@/lib/db";
import { Card, Panel } from "./ui";
import type { Broadcast } from "@/lib/types";

export function BroadcastPanel() {
  const { broadcasts, loading } = useBroadcasts();
  const [isEditing, setIsEditing] = useState<Partial<Broadcast> | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditing || !isEditing.title || !isEditing.message) return;

    try {
      await dbWrite.saveBroadcast({
        title: isEditing.title,
        message: isEditing.message,
        type: isEditing.type || "info",
        createdAt: isEditing.createdAt || Date.now(),
        active: isEditing.active ?? true,
        link: isEditing.link,
        image: isEditing.image,
        ...(isEditing.id ? { id: isEditing.id } : {}),
      });
      
      // If the broadcast is active and it's a new broadcast, trigger push notification
      if ((isEditing.active ?? true) && !isEditing.id) {
        try {
          await fetch("/api/broadcast", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: isEditing.title,
              body: isEditing.message,
              link: isEditing.link,
              image: isEditing.image,
            }),
          });
        } catch (pushErr) {
          console.error("Failed to trigger push notification:", pushErr);
          // Don't alert here, as the broadcast was saved successfully
        }
      }

      setIsEditing(null);
    } catch (err) {
      console.error("Failed to save broadcast:", err);
      alert("Failed to save broadcast");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this broadcast?")) return;
    try {
      await dbWrite.deleteBroadcast(id);
    } catch (err) {
      console.error("Failed to delete broadcast:", err);
      alert("Failed to delete broadcast");
    }
  };

  const toggleActive = async (broadcast: Broadcast) => {
    try {
      await dbWrite.saveBroadcast({
        ...broadcast,
        active: !broadcast.active,
      });
    } catch (err) {
      console.error("Failed to toggle broadcast status:", err);
      alert("Failed to toggle broadcast status");
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading broadcasts...</div>;
  }

  return (
    <Panel
      title="Broadcast Messages"
      description="Send and manage notifications to all users."
      actions={
        <button
          onClick={() => setIsEditing({ type: "info", active: true })}
          className="flex items-center gap-2 rounded-xl bg-blue-500/10 px-4 py-2 text-sm font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/20"
        >
          <Plus className="h-4 w-4" />
          New Broadcast
        </button>
      }
    >
      <div className="space-y-4">
        {isEditing && (
          <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-bold text-foreground">
              {isEditing.id ? "Edit Broadcast" : "New Broadcast"}
            </h3>
            
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Title</label>
                <input
                  required
                  type="text"
                  value={isEditing.title || ""}
                  onChange={(e) => setIsEditing({ ...isEditing, title: e.target.value })}
                  className="w-full rounded-xl border border-input bg-background px-4 py-2 text-foreground placeholder:text-muted-foreground focus:border-blue-500/50 focus:outline-none"
                  placeholder="e.g. System Maintenance"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Type</label>
                <select
                  value={isEditing.type || "info"}
                  onChange={(e) => setIsEditing({ ...isEditing, type: e.target.value as any })}
                  className="w-full rounded-xl border border-input bg-background px-4 py-2 text-foreground focus:border-blue-500/50 focus:outline-none"
                >
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Message</label>
              <textarea
                required
                value={isEditing.message || ""}
                onChange={(e) => setIsEditing({ ...isEditing, message: e.target.value })}
                rows={3}
                className="w-full rounded-xl border border-input bg-background px-4 py-2 text-foreground placeholder:text-muted-foreground focus:border-blue-500/50 focus:outline-none"
                placeholder="Message content..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Action Link (Optional)</label>
                <input
                  type="url"
                  value={isEditing.link || ""}
                  onChange={(e) => setIsEditing({ ...isEditing, link: e.target.value })}
                  className="w-full rounded-xl border border-input bg-background px-4 py-2 text-foreground placeholder:text-muted-foreground focus:border-blue-500/50 focus:outline-none"
                  placeholder="https://example.com"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Image URL (Optional)</label>
                <input
                  type="url"
                  value={isEditing.image || ""}
                  onChange={(e) => setIsEditing({ ...isEditing, image: e.target.value })}
                  className="w-full rounded-xl border border-input bg-background px-4 py-2 text-foreground placeholder:text-muted-foreground focus:border-blue-500/50 focus:outline-none"
                  placeholder="https://example.com/image.png"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="active"
                checked={isEditing.active ?? true}
                onChange={(e) => setIsEditing({ ...isEditing, active: e.target.checked })}
                className="h-4 w-4 rounded border-input bg-background text-blue-600 focus:ring-2 focus:ring-blue-500"
              />
              <label htmlFor="active" className="text-sm font-medium text-muted-foreground">
                Active (Users will see this immediately)
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setIsEditing(null)}
                className="rounded-xl px-4 py-2 text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
              >
                Save Broadcast
              </button>
            </div>
          </form>
        )}

        <div className="grid gap-4">
          {broadcasts.length === 0 ? (
            <div className="rounded-xl border border-border bg-muted/50 p-8 text-center text-sm text-muted-foreground">
              No broadcasts found. Click "New Broadcast" to create one.
            </div>
          ) : (
            broadcasts.map((b) => (
              <Card key={b.id} className={`flex items-start justify-between gap-4 p-5 ${b.active ? 'border-border' : 'border-border/50 opacity-60'}`}>
                <div className="flex items-start gap-4">
                  <div className={`mt-1 rounded-full p-2 ${
                    b.type === 'info' ? 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400' :
                    b.type === 'warning' ? 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400' :
                    'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                  }`}>
                    {b.type === 'info' ? <Info className="h-5 w-5" /> :
                     b.type === 'warning' ? <AlertTriangle className="h-5 w-5" /> :
                     <CheckCircle2 className="h-5 w-5" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground">{b.title}</h4>
                    <p className="mt-1 text-sm text-muted-foreground">{b.message}</p>
                    <div className="mt-2 flex items-center gap-3 text-[11px] font-medium text-muted-foreground/70">
                      <span>{new Date(b.createdAt).toLocaleString()}</span>
                      <span>•</span>
                      <span className={b.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                        {b.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    onClick={() => toggleActive(b)}
                    className="flex items-center gap-2 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    title={b.active ? 'Deactivate' : 'Activate'}
                  >
                    {b.active ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => setIsEditing(b)}
                    className="flex items-center gap-2 rounded-lg p-2 text-blue-600/70 hover:bg-blue-500/10 hover:text-blue-600 dark:text-blue-400/70 dark:hover:text-blue-400"
                    title="Edit"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(b.id)}
                    className="flex items-center gap-2 rounded-lg p-2 text-red-600/70 hover:bg-red-500/10 hover:text-red-600 dark:text-red-400/70 dark:hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </Panel>
  );
}
