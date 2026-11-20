import React, { useState, useMemo, useEffect } from "react";
import type { ClassEntry } from "@/lib/types";
import { timeToMinutes } from "@/lib/normalize";
import { DayCard } from "./DayCard";
import { WeeklyGrid } from "./WeeklyGrid";
import "./routine-view.css";

const DAY_ORDER = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

interface RoutineListTabsProps {
  classes: ClassEntry[];
  section: string;
  isTeacherView?: boolean;
}

export function RoutineListTabs({
  classes,
  section,
  isTeacherView = false,
}: RoutineListTabsProps) {
  const [view, setView] = useState<"today" | "list" | "grid">("grid");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setView(window.innerWidth >= 900 ? "grid" : "list");
    }
  }, []);

  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

  const dayGroups = useMemo(() => {
    return DAY_ORDER.map((day) => {
      const dayClasses = classes
        .filter((c) => String(c.day).toLowerCase() === day.toLowerCase())
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
      return {
        dayName: day,
        isToday: day.toLowerCase() === todayName.toLowerCase(),
        classes: dayClasses,
      };
    });
  }, [classes, todayName]);

  const todayGroup = useMemo(() => {
    return dayGroups.find((g) => g.isToday);
  }, [dayGroups]);

  const activeWeeklyGroups = useMemo(() => {
    return dayGroups.filter((g) => g.classes.length > 0);
  }, [dayGroups]);

  return (
    <div className="w-full">
      {/* 3-way view switcher matching diu-sync-routine-view.html */}
      <div className="rt-vw" role="group" aria-label="View">
        <button
          type="button"
          aria-pressed={view === "today"}
          onClick={() => setView("today")}
        >
          Today
        </button>
        <button
          type="button"
          aria-pressed={view === "list"}
          onClick={() => setView("list")}
        >
          Week list
        </button>
        <button
          type="button"
          aria-pressed={view === "grid"}
          onClick={() => setView("grid")}
        >
          Week grid
        </button>
      </div>

      {/* Active View Output */}
      {view === "grid" ? (
        <WeeklyGrid classes={classes} isTeacherView={isTeacherView} />
      ) : view === "list" ? (
        <div className="rt-ls">
          {activeWeeklyGroups.length > 0 ? (
            activeWeeklyGroups.map((group) => (
              <DayCard
                key={group.dayName}
                dayName={group.dayName}
                isToday={group.isToday}
                entries={group.classes}
                section={section}
                isTeacherView={isTeacherView}
              />
            ))
          ) : (
            <div className="rt-em" style={{ marginTop: 14 }}>
              <b>No classes found</b>
              <span>No classes are scheduled for this routine.</span>
            </div>
          )}
        </div>
      ) : (
        /* view === "today" */
        todayGroup && todayGroup.classes.length > 0 ? (
          <div className="rt-ls">
            <DayCard
              dayName={todayGroup.dayName}
              isToday={true}
              entries={todayGroup.classes}
              section={section}
              isTeacherView={isTeacherView}
            />
          </div>
        ) : (
          <div className="rt-em" style={{ marginTop: 14 }}>
            <b>No classes today</b>
            <span>Enjoy your {todayName}. Your next class is shown above.</span>
          </div>
        )
      )}
    </div>
  );
}
