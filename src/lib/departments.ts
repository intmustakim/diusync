export interface Department {
  id: string;
  name: string;
  shortName: string;
  order?: number;
}

/** Used when no departments have been added in the control room yet. */
export const DEFAULT_DEPARTMENTS: Department[] = [
  { id: "swe", name: "Software Engineering", shortName: "SWE", order: 1 },
  { id: "cse", name: "Computer Science and Engineering", shortName: "CSE", order: 2 },
  { id: "eee", name: "Electrical and Electronic Engineering", shortName: "EEE", order: 3 },
  { id: "f-b", name: "Food & Beverage", shortName: "F&B", order: 4 },
  { id: "thm", name: "Tourism and Hospitality Management", shortName: "THM", order: 5 },
  { id: "bba", name: "Business Administration", shortName: "BBA", order: 6 },
  { id: "nfe", name: "Nutrition and Food Engineering", shortName: "NFE", order: 7 },
  { id: "cis", name: "Computing and Information System", shortName: "CIS", order: 8 },
  { id: "eng", name: "English", shortName: "ENG", order: 9 },
  { id: "ags", name: "Agricultural Science", shortName: "AGS", order: 10 },
  { id: "bph", name: "Public Health", shortName: "BPH", order: 11 },
  { id: "mct", name: "Multimedia & Creative Technology", shortName: "MCT", order: 12 },
  { id: "jmc", name: "Journalism, Media and Communication", shortName: "JMC", order: 13 },
];

export const DEFAULT_DEPARTMENT: Department = DEFAULT_DEPARTMENTS[0];

export function formatDeptName(dept: Department): string {
  const short = (dept.shortName || dept.id || "").trim().toUpperCase();
  let name = (dept.name || dept.id || "").trim();
  if (!short) return name;
  if (!name) return short;

  // Clean any leading department codes or duplicate prefixes like "SWE — ", "SWE - ", "SWE : ", etc.
  while (true) {
    const cleaned = name.replace(/^([A-Za-z0-9&+-]+|\([A-Za-z0-9&+-]+\))\s*[\p{Pd}:]\s*/iu, "").trim();
    if (cleaned && cleaned !== name) {
      name = cleaned;
    } else {
      break;
    }
  }

  if (!name) return short;
  if (short.toLowerCase() === name.toLowerCase()) return name;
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
