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
  return (
    departments.find((item) => item.id === id) ??
    departments[0] ??
    DEFAULT_DEPARTMENT
  );
}
