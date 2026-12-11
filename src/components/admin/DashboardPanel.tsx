"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Users, Table2, Layers, FileText, Clock } from "lucide-react";
import type { AdminRole } from "@/lib/auth";
import {
  useActiveVersionId,
  useDbValue,
  useDepartments,
  useDirectory,
  useDocuments,
  useVersionsMeta,
} from "@/lib/db";
import { findDepartment, formatDeptName } from "@/lib/departments";
import { useAnalytics, dayKey } from "@/lib/analytics";
import "./admin-dashboard.css";

export interface DashboardPanelProps {
  role: AdminRole;
}

export function DashboardPanel({ role }: DashboardPanelProps) {
  const { departments: allDepartments } = useDepartments();
  const departments = useMemo(
    () =>
      allDepartments.filter(
        (d) => role.fullControl || role.departments?.includes(d.id),
      ),
    [allDepartments, role],
  );

  const [selected, setSelected] = useState<string | null>(null);

  const initialSelected = departments.find((d) => d.id === selected)
    ? selected
    : departments[0]?.id || null;
  const department = findDepartment(departments, initialSelected);

  const { versionId } = useActiveVersionId(department.id);
  const { versions } = useVersionsMeta(department.id);
  const { directory } = useDirectory(versionId);
  const { documents } = useDocuments();
  const analytics = useAnalytics({ includeHistory: true });

  const { data: batchesNode } = useDbValue<Record<string, unknown>>(
    versionId ? `routines/versions/${versionId}/batches` : null,
  );

  let classCount = 0;
  if (batchesNode) {
    for (const batch of Object.values(batchesNode) as Record<
      string,
      unknown
    >[]) {
      const sections = (batch?.["sections"] ?? {}) as Record<
        string,
        { classes?: object }
      >;
      for (const section of Object.values(sections)) {
        classCount += Object.keys(section?.classes ?? {}).length;
      }
    }
  }

  const sectionCount = Object.values(directory).reduce(
    (total, sections) => total + sections.length,
    0,
  );
  const live = versions.find((version) => version.id === versionId);

  // Build the 7-day calendar series ending today
  const { weekDays, maxViews, totalWeekViews, busiestDay, percentVsYesterday } =
    useMemo(() => {
      const todayStr = dayKey(new Date());
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        const key = dayKey(d);
        const found = analytics.recent.find((r) => r.date === key);
        const views = found
          ? found.views
          : key === todayStr
            ? analytics.todayViews
            : 0;
        const visitors = found
          ? found.visitors
          : key === todayStr
            ? analytics.todayVisitors
            : 0;

        const label = d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        const fullDate = d.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        });

        return {
          date: key,
          label,
          fullDate,
          views,
          visitors,
          isToday: i === 6,
        };
      });

      const mx = Math.max(...days.map((d) => d.views), 1);
      const tot = days.reduce((sum, d) => sum + d.views, 0);
      const pk = days.reduce(
        (best, curr) => (curr.views > best.views ? curr : best),
        days[0],
      );

      const todayData = days[6];
      const yesterdayData = days[5];
      let pc: number | null = null;
      if (yesterdayData && yesterdayData.views > 0) {
        pc = Math.round(
          ((todayData.views - yesterdayData.views) / yesterdayData.views) * 100,
        );
      }

      return {
        weekDays: days,
        maxViews: mx,
        totalWeekViews: tot,
        busiestDay: pk,
        percentVsYesterday: pc,
      };
    }, [analytics]);

  const fmt = (n: number) => Number(n || 0).toLocaleString("en-US");

  return (
    <div className="diu-dash-wrap">
      <h1 className="diu-dash-title">Dashboard</h1>
      <p className="diu-dash-lead">Live routine and visitor activity.</p>

      {/* Department Chips */}
      {departments.length > 0 && (
        <>
          <div className="diu-dash-ch" role="group" aria-label="Department">
            {departments.map((d) => {
              const isSelected = d.id === department.id;
              const deptTitle = d.name || formatDeptName(d);
              return (
                <button
                  key={d.id}
                  type="button"
                  data-d={d.id}
                  aria-pressed={isSelected}
                  title={deptTitle}
                  onClick={() => setSelected(d.id)}
                >
                  {d.shortName || d.id.toUpperCase()}
                </button>
              );
            })}
          </div>
          <p className="diu-dash-dn">
            Showing <b>{department.shortName || department.id.toUpperCase()}</b> &mdash;{" "}
            {department.name || formatDeptName(department)}
          </p>
        </>
      )}

      {/* Top 4 Stat Cards */}
      <div className="diu-dash-g4">
        <div className="diu-dash-st">
          <div className="diu-dash-n">
            {analytics.loading ? (
              <span className="diu-dash-sk">0000</span>
            ) : (
              fmt(analytics.totalViews)
            )}
          </div>
          <div className="diu-dash-l">Total viewers</div>
        </div>

        <div className="diu-dash-st">
          <div className="diu-dash-n">
            {analytics.loading ? (
              <span className="diu-dash-sk">00</span>
            ) : (
              fmt(analytics.todayViews)
            )}
          </div>
          <div className="diu-dash-l">
            Viewers today
            {percentVsYesterday !== null && (
              <span
                className={`diu-dash-dl ${percentVsYesterday >= 0 ? "up" : "dn2"}`}
              >
                {percentVsYesterday >= 0 ? "+" : ""}
                {percentVsYesterday}% vs yesterday
              </span>
            )}
          </div>
        </div>

        <div className="diu-dash-st">
          <div className="diu-dash-n">
            {analytics.loading ? (
              <span className="diu-dash-sk">00</span>
            ) : (
              fmt(analytics.todayVisitors)
            )}
          </div>
          <div className="diu-dash-l">Unique people today</div>
        </div>

        <div className="diu-dash-st">
          <div className="diu-dash-n">
            {analytics.loading ? (
              <span className="diu-dash-sk">0</span>
            ) : (
              fmt(analytics.onlineNow)
            )}
          </div>
          <div className="diu-dash-l">Reading right now</div>
        </div>
      </div>

      {/* Last 7 Days Interactive Chart Card */}
      <section className="diu-dash-cd">
        <div className="diu-dash-cdh">
          <div>
            <h2>Last 7 days</h2>
            <p>
              {fmt(totalWeekViews)} views this week. Busiest day:{" "}
              {fmt(busiestDay.views)} views on {busiestDay.label}.
            </p>
          </div>
          <div className="diu-dash-lgd">
            <span>
              <i
                style={{
                  background: "color-mix(in srgb, var(--fg) 22%, transparent)",
                }}
              />
              Views
            </span>
            <span>
              <i style={{ background: "var(--fg)" }} />
              People
            </span>
          </div>
        </div>

        <div className="diu-dash-bars">
          {weekDays.map((day) => {
            const h = (day.views / maxViews) * 100;
            const p = day.views > 0 ? (day.visitors / day.views) * 100 : 0;
            return (
              <div
                key={day.date}
                className={`diu-dash-col ${day.isToday ? "today" : ""}`}
                tabIndex={0}
                data-tip={`${day.views} views \u00b7 ${day.visitors} people`}
                aria-label={`${day.fullDate}: ${day.views} views, ${day.visitors} people`}
              >
                <div className="diu-dash-v">{day.views}</div>
                <div
                  className="diu-dash-vw"
                  style={{
                    height: `calc((100% - 56px) * ${Math.max(h, 3) / 100})`,
                  }}
                >
                  <div className="diu-dash-pp" style={{ height: `${p}%` }} />
                </div>
                <div className="diu-dash-d">{day.label}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Second 4-Column Stat Grid (Batches, Sections, Classes, Documents) */}
      <div className="diu-dash-g4 diu-dash-sm4" style={{ marginTop: "12px" }}>
        <div className="diu-dash-st sm">
          <span className="diu-dash-ic">
            <Users className="w-5 h-5 text-current" />
          </span>
          <div>
            <div className="diu-dash-n">
              {fmt(Object.keys(directory).length)}
            </div>
            <div className="diu-dash-l">Batches</div>
          </div>
        </div>

        <div className="diu-dash-st sm">
          <span className="diu-dash-ic">
            <Table2 className="w-5 h-5 text-current" />
          </span>
          <div>
            <div className="diu-dash-n">{fmt(sectionCount)}</div>
            <div className="diu-dash-l">Sections</div>
          </div>
        </div>

        <div className="diu-dash-st sm">
          <span className="diu-dash-ic">
            <Layers className="w-5 h-5 text-current" />
          </span>
          <div>
            <div className="diu-dash-n">{fmt(classCount)}</div>
            <div className="diu-dash-l">Classes</div>
          </div>
        </div>

        <div className="diu-dash-st sm">
          <span className="diu-dash-ic">
            <FileText className="w-5 h-5 text-current" />
          </span>
          <div>
            <div className="diu-dash-n">{fmt(documents.length)}</div>
            <div className="diu-dash-l">Documents</div>
          </div>
        </div>
      </div>

      {/* Live Routine Card */}
      <section className="diu-dash-cd">
        <div className="diu-dash-lr">
          <div className="diu-dash-t">
            <span className="diu-dash-ic">
              <Clock className="w-6 h-6 text-current" />
            </span>
            <div>
              <h2>
                Live routine{" "}
                <span className="diu-dash-pill">
                  {live?.semester || live?.id || "Live"}
                </span>
              </h2>
              <p>
                {live
                  ? `Published ${new Date(live.uploadedAt).toLocaleString()} by ${live.uploadedBy}${live.hidden ? " (currently hidden from students)" : ""}`
                  : "No routine is live yet. Upload an official document to publish one."}
              </p>
            </div>
          </div>
          <div className="diu-dash-acts">
            <Link href="/main/system/versions" className="diu-dash-bt">
              Versions
            </Link>
            <Link href="/main/system/routine" className="diu-dash-bt p">
              Open routine manager
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
