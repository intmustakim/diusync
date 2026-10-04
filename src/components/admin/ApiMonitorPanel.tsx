import { useState, useEffect } from "react";
import { Card } from "./ui";
import { useDbValue } from "@/lib/db";
import { ShieldAlert, Trash2 } from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, remove } from "firebase/database";

type ApiHit = {
  apiName: string;
  origin: string;
  referer: string;
  ip: string;
  userAgent: string;
  timestamp: number;
};

export function ApiMonitorPanel() {
  const { data: hitsNode } = useDbValue<Record<string, ApiHit>>("admin/api_hits");
  const hits = hitsNode ? Object.entries(hitsNode).map(([id, val]) => ({ id, ...val })) : [];
  
  // Sort by newest first
  hits.sort((a, b) => b.timestamp - a.timestamp);

  const clearHits = async () => {
    if (confirm("Are you sure you want to clear all API hit logs?")) {
      await remove(ref(db, "admin/api_hits"));
    }
  };

  return (
    <Card className="mt-4 border-destructive/20 bg-destructive/5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold flex items-center gap-2 text-destructive">
          <ShieldAlert className="w-4 h-4" />
          Unauthorized API Hits Monitor
        </h2>
        {hits.length > 0 && (
          <button 
            onClick={clearHits}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors"
          >
            <Trash2 className="w-3 h-3" /> Clear
          </button>
        )}
      </div>
      
      <p className="text-xs text-muted-foreground mb-4">
        This section monitors requests to your proxy APIs (ImgBB, Telegram, DIU Notices) that were blocked due to invalid origin or missing credentials.
      </p>

      {hits.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">No unauthorized hits recorded yet.</p>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
          {hits.map((hit) => (
            <div key={hit.id} className="border border-border/50 bg-card rounded p-3 text-xs space-y-1 relative">
              <div className="flex justify-between items-start">
                <span className="font-semibold text-destructive">{hit.apiName}</span>
                <span className="text-muted-foreground">{new Date(hit.timestamp).toLocaleString()}</span>
              </div>
              <div className="grid grid-cols-[80px_1fr] gap-x-2 text-muted-foreground mt-2">
                <span className="font-medium">Origin:</span> <span className="break-all">{hit.origin}</span>
                <span className="font-medium">Referer:</span> <span className="break-all">{hit.referer}</span>
                <span className="font-medium">IP:</span> <span>{hit.ip}</span>
                <span className="font-medium">User Agent:</span> <span className="break-all">{hit.userAgent}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
