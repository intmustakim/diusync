export interface Department {
  id: string;
  name: string;
  shortName: string;
  order?: number;
}

/** Used when no departments have been added in the control room yet. */
export const DEFAULT_DEPARTMENT: Department = {
  id: "swe",
  name: "Software Engineering",
  shortName: "SWE",
  order: 0,
};

export function formatDeptName(dept: Department): string {
  const short = dept.shortName || dept.id.toUpperCase();
  const name = dept.name || dept.id;
  if (short.toLowerCase() === name.toLowerCase()) return name;
  if (name.toLowerCase().startsWith(`${short.toLowerCase()} - `) || 
      name.toLowerCase().startsWith(`${short.toLowerCase()} — `)) {
    return name;
  }
  return `${short} — ${name}`;
}

export function departmentSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function findDepartment(
  departments: Department[],
  id: string | null | undefined,
): Department {
  if (!id) return departments[0] ?? DEFAULT_DEPARTMENT;
  
  const searchId = id.trim().toLowerCase();
  
  // 1. Exact match
  const exact = departments.find((item) => item.id === id);
  if (exact) return exact;

  // 2. Case-insensitive ID match
  const caseInsensitive = departments.find((item) => item.id.toLowerCase() === searchId);
  if (caseInsensitive) return caseInsensitive;

  // 3. Short name or name match
  const nameMatch = departments.find(
    (item) => 
      item.shortName.toLowerCase() === searchId || 
      item.name.toLowerCase() === searchId
  );
  if (nameMatch) return nameMatch;

  return departments[0] ?? DEFAULT_DEPARTMENT;
}
