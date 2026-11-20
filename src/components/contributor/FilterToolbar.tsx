import { Search } from "lucide-react";

export type ContributorTab = "all" | "leads" | "advisors" | "team";

interface FilterToolbarProps {
  activeTab: ContributorTab;
  onTabChange: (tab: ContributorTab) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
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
  counts,
}: FilterToolbarProps) {
  return (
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
        <Search className="w-[18px] h-[18px] flex-none text-muted-foreground" />
        <input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search contributors…"
          aria-label="Search contributors"
        />
      </label>
    </div>
  );
}
