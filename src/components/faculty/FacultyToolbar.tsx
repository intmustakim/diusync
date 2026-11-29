"use client";

import React, { useRef } from "react";
import { Search, X, LayoutGrid, List } from "lucide-react";

export interface DeptFilterItem {
  id: string;
  label: string;
  count: number;
  color: string;
}

export interface RankFilterItem {
  id: string;
  label: string;
  count: number;
}

interface FacultyToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  view: "g" | "l";
  onViewChange: (view: "g" | "l") => void;
  selectedDept: string;
  onDeptChange: (dept: string) => void;
  departments: DeptFilterItem[];
  totalFacultyCount: number;
  selectedRank: string;
  onRankChange: (rank: string) => void;
  ranks: RankFilterItem[];
}

export function FacultyToolbar({
  searchQuery,
  onSearchChange,
  view,
  onViewChange,
  selectedDept,
  onDeptChange,
  departments,
  totalFacultyCount,
  selectedRank,
  onRankChange,
  ranks,
}: FacultyToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onSearchChange("");
    inputRef.current?.focus();
  };

  return (
    <div className="w-full">
      {/* Search Bar & View Mode Toggle */}
      <div className="fd-bar">
        {/* Search Field */}
        <label className={`fd-sf ${searchQuery.trim() ? "has" : ""}`}>
          <Search className="i w-[18px] h-[18px]" strokeWidth={1.7} />
          <input
            ref={inputRef}
            id="q"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search faculty by name or initial"
            aria-label="Search faculty"
            autoComplete="off"
          />
          {searchQuery && (
            <button
              type="button"
              id="qc"
              onClick={handleClear}
              aria-label="Clear search"
            >
              <X className="i w-4 h-4" strokeWidth={1.7} />
            </button>
          )}
        </label>

        {/* View Switcher: Grid vs List */}
        <div className="fd-vw" role="group" aria-label="View">
          <button
            type="button"
            data-v="g"
            aria-pressed={view === "g"}
            aria-label="Grid view"
            onClick={() => onViewChange("g")}
          >
            <LayoutGrid className="i w-[18px] h-[18px]" strokeWidth={1.7} />
          </button>
          <button
            type="button"
            data-v="l"
            aria-pressed={view === "l"}
            aria-label="List view"
            onClick={() => onViewChange("l")}
          >
            <List className="i w-[18px] h-[18px]" strokeWidth={1.7} />
          </button>
        </div>
      </div>

      {/* Horizontal Department Chips */}
      <div className="fd-ch" role="group" aria-label="Department filter">
        <button
          type="button"
          data-d=""
          aria-pressed={selectedDept === "All" || selectedDept === ""}
          onClick={() => onDeptChange("All")}
        >
          All departments
          <em>{totalFacultyCount}</em>
        </button>

        {departments.map((dept) => {
          const isSelected = selectedDept.toLowerCase() === dept.id.toLowerCase();
          return (
            <button
              key={dept.id}
              type="button"
              data-d={dept.id}
              aria-pressed={isSelected}
              style={{ "--dc": dept.color } as React.CSSProperties}
              onClick={() => onDeptChange(isSelected ? "All" : dept.id)}
            >
              <span className="dt" />
              {dept.label}
              <em>{dept.count}</em>
            </button>
          );
        })}
      </div>

      {/* Horizontal Designation / Rank Chips */}
      {ranks.length > 0 && (
        <div className="fd-rk" role="group" aria-label="Designation rank filter">
          <button
            type="button"
            data-r=""
            aria-pressed={selectedRank === "All" || selectedRank === ""}
            onClick={() => onRankChange("All")}
          >
            All ranks
          </button>

          {ranks.map((r) => {
            const isSelected = selectedRank.toLowerCase() === r.id.toLowerCase();
            return (
              <button
                key={r.id}
                type="button"
                data-r={r.id}
                aria-pressed={isSelected}
                onClick={() => onRankChange(isSelected ? "All" : r.id)}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
