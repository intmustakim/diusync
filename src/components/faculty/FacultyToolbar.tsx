"use client";

import React, { useState, useRef, useEffect } from "react";
import { Search, X, LayoutGrid, List, ChevronDown, Check, Building2, Award } from "lucide-react";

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
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Dropdown states
  const [deptOpen, setDeptOpen] = useState(false);
  const [rankOpen, setRankOpen] = useState(false);
  const [deptSearch, setDeptSearch] = useState("");

  const deptRef = useRef<HTMLDivElement>(null);
  const rankRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (deptRef.current && !deptRef.current.contains(e.target as Node)) {
        setDeptOpen(false);
        setDeptSearch("");
      }
      if (rankRef.current && !rankRef.current.contains(e.target as Node)) {
        setRankOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDeptOpen(false);
        setRankOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleClear = () => {
    onSearchChange("");
    searchInputRef.current?.focus();
  };

  // Find active department item
  const currentDept = departments.find(
    (d) => d.id.toLowerCase() === selectedDept.toLowerCase()
  );
  const currentRank = ranks.find(
    (r) => r.id.toLowerCase() === selectedRank.toLowerCase()
  );

  // Filtered department options
  const filteredDepts = departments.filter((d) =>
    d.label.toLowerCase().includes(deptSearch.toLowerCase().trim())
  );

  return (
    <div className="w-full">
      {/* 1. Search Bar & View Mode Toggle (Same row on both PC & Mobile) */}
      <div className="fd-bar">
        {/* Search Field */}
        <label className={`fd-sf ${searchQuery.trim() ? "has" : ""}`}>
          <Search className="i w-[18px] h-[18px]" strokeWidth={1.7} />
          <input
            ref={searchInputRef}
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

      {/* 2. Department & Rank Dropdowns (Same row on both PC & Mobile) */}
      <div className="fd-dd-row">
        {/* Left: Department Dropdown */}
        <div className="fd-dd-wrapper" ref={deptRef}>
          <button
            type="button"
            className="fd-dd-btn"
            aria-expanded={deptOpen}
            aria-label="Select department"
            onClick={() => {
              setDeptOpen((prev) => !prev);
              setRankOpen(false);
              setDeptSearch("");
            }}
          >
            <span className="val">
              {currentDept ? (
                <>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: currentDept.color }}
                  />
                  <span>{currentDept.label}</span>
                  <em>({currentDept.count})</em>
                </>
              ) : (
                <>
                  <Building2 className="w-4 h-4 text-[var(--mut)] shrink-0" strokeWidth={1.7} />
                  <span>All departments</span>
                  <em>({totalFacultyCount})</em>
                </>
              )}
            </span>
            <ChevronDown className="chv" />
          </button>

          {/* Department Popover Menu */}
          {deptOpen && (
            <div className="fd-dd-menu left animate-in fade-in-0 zoom-in-95 duration-150">
              {/* Optional Search Filter if departments >= 6 */}
              {departments.length >= 6 && (
                <div className="fd-dd-search">
                  <input
                    type="text"
                    value={deptSearch}
                    onChange={(e) => setDeptSearch(e.target.value)}
                    placeholder="Search departments..."
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              )}

              {/* All departments option */}
              <button
                type="button"
                className="fd-dd-opt"
                aria-selected={selectedDept === "All" || selectedDept === ""}
                onClick={() => {
                  onDeptChange("All");
                  setDeptOpen(false);
                }}
              >
                <div className="opt-l">
                  <Building2 className="w-3.5 h-3.5 text-[var(--mut)] shrink-0" strokeWidth={1.7} />
                  <span>All departments</span>
                </div>
                <em>{totalFacultyCount}</em>
                {(selectedDept === "All" || selectedDept === "") && (
                  <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                )}
              </button>

              {/* Individual departments */}
              {filteredDepts.map((d) => {
                const isSelected = selectedDept.toLowerCase() === d.id.toLowerCase();
                return (
                  <button
                    key={d.id}
                    type="button"
                    className="fd-dd-opt"
                    aria-selected={isSelected}
                    onClick={() => {
                      onDeptChange(d.id);
                      setDeptOpen(false);
                    }}
                  >
                    <div className="opt-l">
                      <span className="dt" style={{ backgroundColor: d.color }} />
                      <span>{d.label}</span>
                    </div>
                    <em>{d.count}</em>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Designation / Rank Dropdown */}
        <div className="fd-dd-wrapper" ref={rankRef}>
          <button
            type="button"
            className="fd-dd-btn"
            aria-expanded={rankOpen}
            aria-label="Select rank"
            onClick={() => {
              setRankOpen((prev) => !prev);
              setDeptOpen(false);
            }}
          >
            <span className="val">
              <Award className="w-4 h-4 text-[var(--mut)] shrink-0" strokeWidth={1.7} />
              <span>{currentRank ? currentRank.label : "All ranks"}</span>
              {currentRank && <em>({currentRank.count})</em>}
            </span>
            <ChevronDown className="chv" />
          </button>

          {/* Rank Popover Menu */}
          {rankOpen && (
            <div className="fd-dd-menu right animate-in fade-in-0 zoom-in-95 duration-150">
              {/* All ranks option */}
              <button
                type="button"
                className="fd-dd-opt"
                aria-selected={selectedRank === "All" || selectedRank === ""}
                onClick={() => {
                  onRankChange("All");
                  setRankOpen(false);
                }}
              >
                <div className="opt-l">
                  <Award className="w-3.5 h-3.5 text-[var(--mut)] shrink-0" strokeWidth={1.7} />
                  <span>All ranks</span>
                </div>
                <em>{totalFacultyCount}</em>
                {(selectedRank === "All" || selectedRank === "") && (
                  <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                )}
              </button>

              {/* Individual ranks */}
              {ranks.map((r) => {
                const isSelected = selectedRank.toLowerCase() === r.id.toLowerCase();
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="fd-dd-opt"
                    aria-selected={isSelected}
                    onClick={() => {
                      onRankChange(r.id);
                      setRankOpen(false);
                    }}
                  >
                    <div className="opt-l">
                      <span>{r.label}</span>
                    </div>
                    <em>{r.count}</em>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
