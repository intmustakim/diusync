"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Map, Loader2, Bus, Clock, MapPin, AlertCircle, RefreshCw, ShieldCheck, Compass, Info, PhoneCall } from "lucide-react";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { motion, AnimatePresence } from "framer-motion";
import { ref, get } from "firebase/database";
import { db } from "@/lib/firebase";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";
import { SiteFooter } from "@/components/SiteFooter";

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
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const dbRef = ref(db, "transportData/transport");
      const snapshot = await get(dbRef);
      if (snapshot.exists()) {
        setData(snapshot.val());
      } else {
        throw new Error("Transport schedule is currently being updated. Please check back shortly.");
      }
    } catch (err: any) {
      console.error(err);
      setError(getFriendlyErrorMessage(err, "Unable to load transport schedule at this moment."));
    } finally {
      setLoading(false);
    }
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
      <AccordionItem 
        value={route.id.toString()} 
        className={`bg-card/60 backdrop-blur-xl border rounded-[16px] mb-4 overflow-hidden shadow-sm transition-all duration-300 hover:shadow-md ${gradientColors}`}
      >
        <AccordionTrigger className="px-5 py-4 hover:no-underline flex gap-4">
          <div className="flex items-center gap-4 flex-1 text-left">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg shrink-0 shadow-sm ${iconColor}`}>
              {shortName}
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight text-foreground/90 pr-2">
                {route.name}
              </h3>
              {route.service_name && (
                <span className="text-xs font-medium text-muted-foreground mt-0.5 inline-block">
                  {route.service_name}
                </span>
              )}
            </div>
          </div>
        </AccordionTrigger>
        
        <AccordionContent className="px-5 pb-5">
          <div className="pt-2 border-t border-border/40">
            {route.map_url && route.map_url !== "#" && (
              <div className="mb-4">
                <a
                  href={route.map_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-medium text-primary bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-full transition-colors"
                >
                  <Map className="w-3.5 h-3.5" /> View Route on Map
                </a>
              </div>
            )}

            <div className="space-y-4">
              {route.schedules.from_home && route.schedules.from_home.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-3.5 h-3.5 text-primary" />
                    <p className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">
                      To Campus (DSC)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {route.schedules.from_home.map((sch) => (
                      <Badge
                        key={sch.id}
                        variant="secondary"
                        className="text-[11px] px-2.5 py-0.5 font-medium bg-secondary/60 hover:bg-secondary border-border/50"
                      >
                        {formatTime(sch.time)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {route.schedules.from_campus && route.schedules.from_campus.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Bus className="w-3.5 h-3.5 text-primary" />
                    <p className="text-xs font-semibold text-foreground/80 uppercase tracking-wider">
                      From Campus (DSC)
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {route.schedules.from_campus.map((sch) => (
                      <Badge
                        key={sch.id}
                        variant="secondary"
                        className="text-[11px] px-2.5 py-0.5 font-medium bg-secondary/60 hover:bg-secondary border-border/50"
                      >
                        {formatTime(sch.time)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-border/40">
              <div className="flex gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                  {route.stops.map((s) => s.name).join(" • ")}
                </p>
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    );
  };

  return (
    <div className="min-h-screen bg-background selection:bg-primary/20">
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-500/5 blur-[120px]" />
      </div>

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
              className="space-y-6 max-w-2xl mx-auto"
            >
              <Tabs defaultValue="regular" className="w-full">
                <div className="mb-6">
                  <TabsList className="grid w-full grid-cols-3 bg-secondary/50 p-1.5 rounded-xl">
                    <TabsTrigger value="regular" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-blue-500 font-medium transition-all">Regular</TabsTrigger>
                    <TabsTrigger value="shuttle" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-purple-500 font-medium transition-all">Shuttle</TabsTrigger>
                    <TabsTrigger value="friday" className="rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-emerald-500 font-medium transition-all">Friday</TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="regular" className="mt-0 outline-none">
                  <Accordion type="single" collapsible className="w-full">
                    {data.data.regular_road.map((route, i) => (
                      <RouteCard key={route.id} route={route} index={i} />
                    ))}
                  </Accordion>
                  {data.data.regular_road.length === 0 && (
                    <div className="py-20 text-center text-muted-foreground bg-secondary/30 rounded-3xl border border-border/50 border-dashed">
                      <Bus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p className="font-medium text-lg">No regular routes available today.</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="shuttle" className="mt-0 outline-none">
                  <Accordion type="single" collapsible className="w-full">
                    {data.data.shuttle_road.map((route, i) => (
                      <RouteCard key={route.id} route={route} index={i} />
                    ))}
                  </Accordion>
                  {data.data.shuttle_road.length === 0 && (
                    <div className="py-20 text-center text-muted-foreground bg-secondary/30 rounded-3xl border border-border/50 border-dashed">
                      <Bus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p className="font-medium text-lg">No shuttle routes available today.</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="friday" className="mt-0 outline-none">
                  <Accordion type="single" collapsible className="w-full">
                    {data.data.friday_road.map((route, i) => (
                      <RouteCard key={route.id} route={route} index={i} />
                    ))}
                  </Accordion>
                  {data.data.friday_road.length === 0 && (
                    <div className="py-20 text-center text-muted-foreground bg-secondary/30 rounded-3xl border border-border/50 border-dashed">
                      <Bus className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p className="font-medium text-lg">No friday routes available today.</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Informative DIU Campus Transit & Commuting Manual */}
        <section className="mt-16 sm:mt-24 pt-12 border-t border-border/60">
          <div className="space-y-10">
            {/* Header */}
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider border border-primary/20">
                <Compass className="h-3.5 w-3.5" />
                <span>Campus Commuter Guide</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Daffodil International University (DIU) Transport & Shuttle System
              </h2>
              <p className="text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                A complete operational guide for students, faculty, and administrative staff traveling to and from DIU Smart City Campus, Ashulia.
              </p>
            </div>

            {/* Grid of Key Transport Pillars */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20">
                  <Bus className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-foreground">Extensive Route Coverage</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  More than 50 university buses operate daily, connecting Uttara, Mirpur, Dhanmondi, Farmgate, Motijheel, and Gazipur directly to the permanent campus gates.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
                <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center border border-blue-500/20">
                  <Clock className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-foreground">Timed Slot Departures</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Morning buses depart between 6:40 AM and 7:45 AM from designated city hubs to arrive ahead of 8:30 AM classes. Return trips run continuously from 1:30 PM to 5:45 PM.
                </p>
              </div>

              <div className="p-5 rounded-2xl border border-border/70 bg-card/60 space-y-2.5">
                <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-foreground">Safety & Etiquette</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Students must carry their valid university Student ID and RFID Transport Pass. Priority seating is reserved for female students, faculty members, and senior staff.
                </p>
              </div>
            </div>

            {/* In-Depth Transit Rules & Commuter Advice */}
            <div className="rounded-3xl border border-border/80 bg-card/70 p-6 sm:p-8 space-y-6 text-sm text-muted-foreground leading-relaxed">
              <h3 className="text-lg font-bold text-foreground">
                Key Guidelines for Daily Bus Commuters
              </h3>
              <ul className="list-disc list-inside space-y-2 ml-1 text-xs sm:text-sm">
                <li>
                  <strong className="text-foreground">Be at Stoppages 10 Minutes Early:</strong> Traffic fluctuations along the Mirpur-Beribadh and Abdullahpur-Ashulia highways mean departure timings are strictly maintained.
                </li>
                <li>
                  <strong className="text-foreground">Friday & Holiday Schedules Differ:</strong> Friday schedules are tailored specifically for evening and executive programs, with distinct departure windows compared to regular weekdays (Saturday to Thursday).
                </li>
                <li>
                  <strong className="text-foreground">Campus Shuttle Service:</strong> For students residing near Ashulia, Savar, or local student residences, high-frequency shuttle loops connect local bus stops directly to the Academic Building and Knowledge Tower.
                </li>
                <li>
                  <strong className="text-foreground">Lost & Found on Buses:</strong> If you accidentally leave personal belongings, notebooks, or student ID cards on a bus, report it immediately to the DIU Central Transport Office located near the Main Gate.
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
