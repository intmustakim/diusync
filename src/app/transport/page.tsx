"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Map, Loader2, Bus, Clock, MapPin, AlertCircle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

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

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export default function TransportPage() {
  const [data, setData] = useState<TransportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = () => {
    setLoading(true);
    setError(null);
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
  };

  const formatTime = (timeStr: string) => {
    if (!timeStr) return "";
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
    
    // Determine colors based on route type for a unique feel
    const gradientColors = 
      route.tag === "regular_road" ? "from-blue-500/10 via-blue-500/5 to-transparent border-blue-500/20" :
      route.tag === "shuttle_road" ? "from-purple-500/10 via-purple-500/5 to-transparent border-purple-500/20" :
      "from-emerald-500/10 via-emerald-500/5 to-transparent border-emerald-500/20";
      
    const iconColor = 
      route.tag === "regular_road" ? "text-blue-500 bg-blue-500/10" :
      route.tag === "shuttle_road" ? "text-purple-500 bg-purple-500/10" :
      "text-emerald-500 bg-emerald-500/10";

    return (
      <motion.div variants={itemVariants} layout className="h-full">
        <div className={`relative h-full bg-card/60 backdrop-blur-xl border rounded-[24px] overflow-hidden flex flex-col hover:shadow-lg transition-all duration-300 hover:-translate-y-1 ${gradientColors}`}>
          {/* Decorative background gradient */}
          <div className={`absolute top-0 left-0 w-full h-32 bg-gradient-to-b ${gradientColors} opacity-50 pointer-events-none`} />
          
          <div className="p-6 flex-1 flex flex-col relative z-10">
            <div className="flex items-start justify-between mb-5">
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl shrink-0 shadow-sm ${iconColor}`}>
                  {shortName}
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight text-foreground/90">
                    {route.name}
                  </h3>
                  {route.service_name && (
                    <span className="text-xs font-medium text-muted-foreground mt-1 inline-block">
                      {route.service_name}
                    </span>
                  )}
                </div>
              </div>
              {route.map_url && route.map_url !== "#" && (
                <motion.a
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                  href={route.map_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground/70 hover:text-primary transition-colors p-3 bg-background/80 shadow-sm backdrop-blur-md rounded-full border border-border/50"
                  title="View on Map"
                >
                  <Map className="w-5 h-5" />
                </motion.a>
              )}
            </div>

            <div className="space-y-5 flex-1 mt-2">
              {route.schedules.from_home && route.schedules.from_home.length > 0 && (
                <div className="bg-background/40 p-4 rounded-[16px] border border-border/30">
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="w-4 h-4 text-primary" />
                    <p className="text-sm font-semibold text-foreground/80">
                      To Campus (DSC)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {route.schedules.from_home.map((sch) => (
                      <Badge
                        key={sch.id}
                        variant="outline"
                        className="text-xs px-3 py-1.5 font-medium bg-background hover:bg-secondary/80 border-border/60 transition-colors shadow-sm"
                      >
                        {formatTime(sch.time)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {route.schedules.from_campus && route.schedules.from_campus.length > 0 && (
                <div className="bg-background/40 p-4 rounded-[16px] border border-border/30">
                  <div className="flex items-center gap-2 mb-3">
                    <Bus className="w-4 h-4 text-primary" />
                    <p className="text-sm font-semibold text-foreground/80">
                      From Campus (DSC)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {route.schedules.from_campus.map((sch) => (
                      <Badge
                        key={sch.id}
                        variant="outline"
                        className="text-xs px-3 py-1.5 font-medium bg-background hover:bg-secondary/80 border-border/60 transition-colors shadow-sm"
                      >
                        {formatTime(sch.time)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-5 border-t border-border/40">
              <div className="flex gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground leading-relaxed font-medium">
                  {route.stops.map((s) => s.name).join(" • ")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-background selection:bg-primary/20">
      {/* Decorative background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/5 blur-[120px]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-20 bg-background/70 backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="container max-w-5xl mx-auto px-4 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 -ml-2 rounded-full bg-secondary/50 hover:bg-secondary transition-colors group">
            <ArrowLeft className="w-5 h-5 text-foreground/70 group-hover:text-foreground transition-colors" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Bus className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground leading-none">Transport</h1>
              <p className="text-xs text-muted-foreground mt-1">University Bus Schedule</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 pt-2 pb-32">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-32 text-muted-foreground"
            >
              <div className="relative w-16 h-16 mb-6">
                <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
                <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                <Bus className="absolute inset-0 m-auto w-6 h-6 text-primary animate-pulse" />
              </div>
              <p className="text-lg font-medium animate-pulse">Loading schedules...</p>
            </motion.div>
          ) : error ? (
            <motion.div 
              key="error"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-32 max-w-md mx-auto text-center"
            >
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-6">
                <AlertCircle className="w-8 h-8 text-destructive" />
              </div>
              <h2 className="text-xl font-bold mb-2">Oops! Something went wrong</h2>
              <p className="text-muted-foreground mb-8">{error}</p>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={fetchData}
                className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-full font-medium shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-shadow"
              >
                <RefreshCw className="w-4 h-4" /> Try Again
              </motion.button>
            </motion.div>
          ) : data && data.data ? (
            <motion.div 
              key="content"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-8"
            >
              <Tabs defaultValue="regular" className="w-full">
                <div className="mb-6">
                  <TabsList className="grid w-full grid-cols-3 max-w-md mx-auto bg-secondary/50 p-1.5 rounded-xl">
                    <TabsTrigger value="regular" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-blue-500 font-medium transition-all">Regular</TabsTrigger>
                    <TabsTrigger value="shuttle" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-purple-500 font-medium transition-all">Shuttle</TabsTrigger>
                    <TabsTrigger value="friday" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-emerald-500 font-medium transition-all">Friday</TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="regular" className="mt-0 outline-none">
                  <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2 lg:gap-8">
                    {data.data.regular_road.map((route, i) => (
                      <RouteCard key={route.id} route={route} index={i} />
                    ))}
                    {data.data.regular_road.length === 0 && (
                      <div className="col-span-full py-20 text-center text-muted-foreground bg-secondary/30 rounded-3xl border border-border/50 border-dashed">
                        <Bus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p className="font-medium text-lg">No regular routes available today.</p>
                      </div>
                    )}
                  </motion.div>
                </TabsContent>

                <TabsContent value="shuttle" className="mt-0 outline-none">
                  <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2 lg:gap-8">
                    {data.data.shuttle_road.map((route, i) => (
                      <RouteCard key={route.id} route={route} index={i} />
                    ))}
                    {data.data.shuttle_road.length === 0 && (
                      <div className="col-span-full py-20 text-center text-muted-foreground bg-secondary/30 rounded-3xl border border-border/50 border-dashed">
                        <Bus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p className="font-medium text-lg">No shuttle routes available today.</p>
                      </div>
                    )}
                  </motion.div>
                </TabsContent>

                <TabsContent value="friday" className="mt-0 outline-none">
                  <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2 lg:gap-8">
                    {data.data.friday_road.map((route, i) => (
                      <RouteCard key={route.id} route={route} index={i} />
                    ))}
                    {data.data.friday_road.length === 0 && (
                      <div className="col-span-full py-20 text-center text-muted-foreground bg-secondary/30 rounded-3xl border border-border/50 border-dashed">
                        <Bus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p className="font-medium text-lg">No friday routes available today.</p>
                      </div>
                    )}
                  </motion.div>
                </TabsContent>
              </Tabs>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </main>
    </div>
  );
}
