"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Map, Loader2, Bus } from "lucide-react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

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

interface Route {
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

interface TransportData {
  status: boolean;
  title: string;
  semester: string;
  message: string;
  data: {
    regular_road: Route[];
    shuttle_road: Route[];
    friday_road: Route[];
  };
}

export default function TransportPage() {
  const [data, setData] = useState<TransportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/transport")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load transport schedule");
        return res.json();
      })
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const formatTime = (timeStr: string) => {
    // timeStr is like "07:00:00"
    const [hourStr, minuteStr] = timeStr.split(":");
    let hour = parseInt(hourStr, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12;
    if (hour === 0) hour = 12;
    return `${hour.toString().padStart(2, "0")}:${minuteStr} ${ampm}`;
  };

  const RouteCard = ({ route, index }: { route: Route; index: number }) => {
    const routePrefix = route.tag === "regular_road" ? "R" : route.tag === "shuttle_road" ? "S" : "F";
    const shortName = `${routePrefix}${index + 1}`;

    return (
      <Card className="bg-card shadow-sm border-border overflow-hidden flex flex-col hover:border-primary/50 transition-colors">
        <CardContent className="p-5 flex-1 flex flex-col">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                {shortName}
              </div>
              <h3 className="font-semibold text-base leading-tight">
                {route.name}
              </h3>
            </div>
            {route.map_url && route.map_url !== "#" && (
              <a
                href={route.map_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-primary transition-colors p-2 shrink-0 bg-secondary/50 rounded-full"
                title="View on Map"
              >
                <Map className="w-5 h-5" />
              </a>
            )}
          </div>

          <div className="space-y-4 flex-1">
            {route.schedules.from_home && route.schedules.from_home.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  Start Time (To DSC)
                </p>
                <div className="flex flex-wrap gap-2">
                  {route.schedules.from_home.map((sch) => (
                    <Badge
                      key={sch.id}
                      variant="secondary"
                      className="text-xs px-3 py-1 font-medium bg-secondary/60 hover:bg-secondary/80"
                    >
                      {formatTime(sch.time)}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {route.schedules.from_campus && route.schedules.from_campus.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  Departure Time (From DSC)
                </p>
                <div className="flex flex-wrap gap-2">
                  {route.schedules.from_campus.map((sch) => (
                    <Badge
                      key={sch.id}
                      variant="secondary"
                      className="text-xs px-3 py-1 font-medium bg-secondary/60 hover:bg-secondary/80"
                    >
                      {formatTime(sch.time)}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-border/50">
            <p className="text-xs text-muted-foreground leading-relaxed">
              {route.stops.map((s) => s.name).join(" <> ")}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link href="/" className="p-2 -ml-2 rounded-full hover:bg-secondary transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Bus className="w-5 h-5 text-primary" /> Transport Schedule
          </h1>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 pt-6 pb-32">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-4" />
            <p>Loading transport schedule...</p>
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-destructive mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try Again
            </button>
          </div>
        ) : data && data.data ? (
          <div className="space-y-6">
            {/* 
            {data.message ? (
              <div className="bg-card p-5 rounded-[20px] border border-border shadow-sm">
                <h2 className="font-bold text-lg text-foreground leading-tight">
                  {data.title}
                </h2>
                <p className="text-sm text-muted-foreground mt-2">
                  Semester : {data.semester} | {data.organization || "Daffodil International University"}
                </p>
              </div>
            ) : null}
            */}

            <Tabs defaultValue="regular" className="w-full">
              <TabsList className="grid w-full grid-cols-3 max-w-md mx-auto mb-6">
                <TabsTrigger value="regular">Regular</TabsTrigger>
                <TabsTrigger value="shuttle">Shuttle</TabsTrigger>
                <TabsTrigger value="friday">Friday</TabsTrigger>
              </TabsList>

              <TabsContent value="regular" className="mt-0">
                <div className="grid gap-4 md:grid-cols-2">
                  {data.data.regular_road.map((route, i) => (
                    <RouteCard key={route.id} route={route} index={i} />
                  ))}
                  {data.data.regular_road.length === 0 && (
                    <p className="text-center col-span-full py-10 text-muted-foreground">No regular routes available.</p>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="shuttle" className="mt-0">
                <div className="grid gap-4 md:grid-cols-2">
                  {data.data.shuttle_road.map((route, i) => (
                    <RouteCard key={route.id} route={route} index={i} />
                  ))}
                  {data.data.shuttle_road.length === 0 && (
                    <p className="text-center col-span-full py-10 text-muted-foreground">No shuttle routes available.</p>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="friday" className="mt-0">
                <div className="grid gap-4 md:grid-cols-2">
                  {data.data.friday_road.map((route, i) => (
                    <RouteCard key={route.id} route={route} index={i} />
                  ))}
                  {data.data.friday_road.length === 0 && (
                    <p className="text-center col-span-full py-10 text-muted-foreground">No friday routes available.</p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        ) : null}
      </main>
    </div>
  );
}
