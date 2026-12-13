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
  const stopNames =
    route.stops && route.stops.length > 0
      ? route.stops.map((s) => s.name)
      : route.name
          .split(/\s*(?:<>|>)\s*/)
          .map((s) => s.trim())
          .filter(Boolean);

  const toCampusTimes = route.schedules?.from_home || [];
  const fromCampusTimes = route.schedules?.from_campus || [];
  const hasMap = route.map_url && route.map_url !== "#";

  return (
    <div className="tr-bd">
      {hasMap && (
        <a
          href={route.map_url}
          target="_blank"
          rel="noopener noreferrer"
          className="tr-mp"
        >
          <Map className="i" />
          View route on map
        </a>
      )}

      <div className="tr-cols">
        <div>
          <h4>Stops</h4>
          <ul className="tr-sp">
            {stopNames.map((stopName, idx) => (
              <li key={idx}>{stopName}</li>
            ))}
          </ul>
        </div>

        <div>
          <div className="tr-tw">
            <h4>To campus</h4>
            {toCampusTimes.length > 0 ? (
              <div className="tr-tm">
                {toCampusTimes.map((sch) => (
                  <span key={sch.id}>{formatTime(sch.time)}</span>
                ))}
              </div>
            ) : (
              <p className="tr-no">No service</p>
            )}
          </div>

          <div className="tr-tw">
            <h4>From campus</h4>
            {fromCampusTimes.length > 0 ? (
              <div className="tr-tm">
                {fromCampusTimes.map((sch) => (
                  <span key={sch.id}>{formatTime(sch.time)}</span>
                ))}
              </div>
            ) : (
              <p className="tr-no">No service</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
