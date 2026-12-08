import { Search, X } from "lucide-react";

export type ContributorTab = "all" | "leads" | "advisors" | "team";

interface FilterToolbarProps {
  activeTab: ContributorTab;
  onTabChange: (tab: ContributorTab) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedDept: string;
  onDeptChange: (dept: string) => void;
  departments: string[];
  counts: {
    all: number;
    leads: number;
    advisors: number;
    team: number;
  };
}

export function FilterToolbar({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  selectedDept,
  onDeptChange,
  departments,
  counts,
}: FilterToolbarProps) {
  return (
    <div id="directory" className="tl-wrap">
      <div className="tl">
        <div className="seg" role="tablist" aria-label="Filter contributors">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "all"}
            onClick={() => onTabChange("all")}
          >
            All<em>{counts.all}</em>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "leads"}
            onClick={() => onTabChange("leads")}
          >
            Leads<em>{counts.leads}</em>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "advisors"}
            onClick={() => onTabChange("advisors")}
          >
            Advisors<em>{counts.advisors}</em>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "team"}
            onClick={() => onTabChange("team")}
          >
            Contributors<em>{counts.team}</em>
          </button>
        </div>

        <label className="fl">
          <Search className="w-[17px] h-[17px] flex-none text-[var(--mut)]" />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, role, or batch…"
            aria-label="Search contributors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="text-[var(--mut)] hover:text-[var(--fg)] p-0.5"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </label>
      </div>

      {departments.length > 1 && (
        <div className="tl-depts">
          <span className="tl-dept-label">Department:</span>
          <button
            type="button"
            className="tl-dept-chip"
            aria-pressed={selectedDept === "ALL"}
            onClick={() => onDeptChange("ALL")}
          >
            All Depts
          </button>
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              className="tl-dept-chip"
              aria-pressed={selectedDept === dept}
              onClick={() => onDeptChange(dept)}
            >
              {dept}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
