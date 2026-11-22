import React from "react";
import { Search, Building2 } from "lucide-react";
import { SearchableDropdown } from "@/components/ui/SearchableDropdown";

interface DeptOption {
  id: string;
  label: string;
}

interface FacultyToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedDept: string;
  onDeptChange: (value: string) => void;
  availableDepts: DeptOption[];
}

export function FacultyToolbar({
  searchQuery,
  onSearchChange,
  selectedDept,
  onDeptChange,
  availableDepts,
}: FacultyToolbarProps) {
  return (
    <div className="tb2">
      {/* Search Input Field */}
      <label className="fl q cursor-text">
        <Search className="i" strokeWidth={1.7} />
        <span className="sr-only">Search faculty</span>
        <input
          id="q"
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search faculty by name or initial…"
          aria-label="Search faculty"
        />
      </label>

      {/* Department Select Field with questionbank dropdown UI */}
      <div className="dp min-w-[210px]">
        <SearchableDropdown
          id="dp"
          value={selectedDept}
          onChange={onDeptChange}
          options={[
            { value: "All", label: "All departments" },
            ...availableDepts.map((d) => ({ value: d.id, label: d.label })),
          ]}
          icon={<Building2 className="w-4 h-4 text-[var(--mut)]" strokeWidth={1.7} />}
          placeholder="All departments"
          searchPlaceholder="Search departments..."
          triggerClassName="h-[52px] sm:h-[58px] rounded-[16px] sm:rounded-[18px] bg-[var(--sub)] border-2 border-transparent text-[var(--fg)] font-semibold text-[15px]"
        />
      </div>
    </div>
  );
}
