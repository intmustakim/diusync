import React from "react";
import { Map } from "lucide-react";

interface Schedule {
  id: number;
  time: string;
  order: number;
  direction: "from_home" | "from_campus";
  schedule_type: string;
  off_day: string[];
}

interface Stop {
  id: number;
  name: string;
  order: number;
}

export interface Route {
  id: number;
  name: string;
  start_stop: string;
  end_stop: string;
  order: number;
  map_url: string;
  tag: string;
  day_off: string[];
  message: string;
  service_name: string;
  service_code: string;
  stops: Stop[];
  schedules: {
    from_home: Schedule[];
    from_campus: Schedule[];
  };
}

interface RouteDetailsProps {
  route: Route;
  formatTime: (timeStr: string) => string;
}

export function RouteDetails({ route, formatTime }: RouteDetailsProps) {
  // Determine stops list from real data or derived from route name
  const stopNames =
    route.stops && route.stops.length > 0
      ? route.stops.map((s) => s.name)
      : route.name
          .split(/\s*(?:<>|>)\s*/)
          .map((s) => s.trim())
          .filter(Boolean);

  const toCampusTimes = route.schedules?.from_home || [];
  const fromCampusTimes = route.schedules?.from_campus || [];
  const hasTimes = toCampusTimes.length > 0 || fromCampusTimes.length > 0;
  const hasMap = route.map_url && route.map_url !== "#";

  return (
    <div className="rp">
      {hasMap && (
        <div className="col-span-full mb-1">
          <a
            href={route.map_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg)] bg-[var(--sub)] hover:border-[var(--mut)] border border-[var(--bd)] px-3 py-1.5 rounded-[8px] transition-colors"
          >
            <Map className="w-3.5 h-3.5 text-[var(--mut)]" /> View route on map
          </a>
        </div>
      )}

      {/* Left column: Stops timeline */}
      <div>
        <h4>Stops</h4>
        <ul className="stp">
          {stopNames.map((stopName, idx) => (
            <li key={idx}>{stopName}</li>
          ))}
        </ul>
      </div>

      {/* Right column: Departure times */}
      {hasTimes && (
        <div className="tg2">
          {toCampusTimes.length > 0 && (
            <div>
              <h4>To campus</h4>
              <div className="tm">
                {toCampusTimes.map((sch) => (
                  <span key={sch.id}>{formatTime(sch.time)}</span>
                ))}
              </div>
            </div>
          )}

          {fromCampusTimes.length > 0 && (
            <div>
              <h4>From campus</h4>
              <div className="tm">
                {fromCampusTimes.map((sch) => (
                  <span key={sch.id}>{formatTime(sch.time)}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
