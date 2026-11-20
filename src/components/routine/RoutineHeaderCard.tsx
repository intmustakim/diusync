import React from "react";
import Image from "next/image";
import "./routine-view.css";

interface RoutineHeaderCardProps {
  university?: string;
  department: string;
  semester?: string;
  batch?: string;
  section?: string;
  lastUpdated?: string;
  motto?: string;
  title?: string;
  pillLabel?: string;
}

export function RoutineHeaderCard({
  university = "Daffodil International University",
  department,
  semester = "Fall",
  batch,
  section,
  lastUpdated,
  motto = "Learn · Build · Grow",
  title,
  pillLabel,
}: RoutineHeaderCardProps) {
  const formattedMotto = motto
    ? motto
        .split(/[\s|•·]+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" · ")
    : "Learn · Build · Grow";

  const resolvedPill =
    pillLabel ||
    (batch && section ? `Batch ${batch} · Section ${section}` : batch || section || "");

  const displayDept = department.startsWith("Department of")
    ? department
    : `Department of ${department}`;

  // If a custom title is passed (like Exam Routine), handle it; otherwise Class Routine,<br /><em>{semester}</em>
  let titleNode: React.ReactNode;
  if (title) {
    if (title.includes(",")) {
      const [main, rest] = title.split(/,(.+)/);
      titleNode = (
        <>
          {main},<br />
          <em>{rest.trim()}</em>
        </>
      );
    } else {
      titleNode = title;
    }
  } else {
    titleNode = (
      <>
        Class Routine,
        <br />
        <em>{semester}</em>
      </>
    );
  }

  return (
    <div className="rt-hd">
      <div className="full rt-br">
        <Image
          src="/icon-192x192.png"
          alt="DIU Sync Logo"
          width={44}
          height={44}
          unoptimized
          priority
          className="w-11 h-11 object-contain shrink-0"
        />
        <div>
          <b>{university}</b>
          <small>{displayDept}</small>
        </div>
      </div>

      <h1>{titleNode}</h1>

      <div className="rt-meta">
        {resolvedPill && <span className="rt-c k">{resolvedPill}</span>}
        <span className="rt-c">{formattedMotto}</span>
        {lastUpdated && <span className="rt-c">Last updated {lastUpdated}</span>}
      </div>
    </div>
  );
}
