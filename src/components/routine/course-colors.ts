const PALETTE = [
  "#2563eb", // blue
  "#f59e0b", // amber
  "#10b981", // emerald
  "#8b5cf6", // purple
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#f97316", // orange
  "#6366f1", // indigo
];

// Exact colors matching diu-sync-routine-view.html
const EXACT_COLORS: Record<string, string> = {
  SE212: "#2563eb",
  SE121: "#f59e0b",
  SE122: "#f97316",
  MAT101: "#10b981",
  PHY101: "#8b5cf6",
};

export function getCourseColor(courseCode: string): string {
  if (!courseCode) return "#2563eb";
  const clean = courseCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (EXACT_COLORS[clean]) {
    return EXACT_COLORS[clean];
  }
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

