"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Search,
  Building2,
  Compass,
  Layers,
  Bus,
  ArrowRight,
  DoorOpen,
  Sparkles,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { useTrackVisit } from "@/lib/analytics";

type FacilityCategory = "All" | "Academic" | "Labs" | "Services" | "Campus Life";

interface CampusBuilding {
  id: string;
  code: string;
  name: string;
  category: Exclude<FacilityCategory, "All">;
  floors: string;
  highlights: string;
  fromGate: string;
  fromBus: string;
}

const BUILDINGS: CampusBuilding[] = [
  {
    id: "kt",
    code: "KT",
    name: "Knowledge Tower",
    category: "Academic",
    floors: "Ground + 10+ Floors",
    highlights: "Central Library, FSIT / SWE / CSE classrooms, Computer Labs, Registrar & Accounts counters.",
    fromGate: "Walk straight 180m past the Main Plaza fountain — the tall glass-and-brick tower on the right.",
    fromBus: "2 min walk north from DSC Bus Stand along the central walkway.",
  },
  {
    id: "ab1",
    code: "AB1",
    name: "Academic Building 1",
    category: "Academic",
    floors: "Ground + 6 Floors",
    highlights: "Core undergraduate lecture halls, BBA / General Education rooms, faculty offices.",
    fromGate: "Enter Main Gate and turn left past the Green Garden; first academic block.",
    fromBus: "3 min walk west from Bus Terminal toward the inner academic quad.",
  },
  {
    id: "ab2",
    code: "AB2",
    name: "Academic Building 2",
    category: "Academic",
    floors: "Ground + 6 Floors",
    highlights: "Lecture classrooms, English & Humanities rooms, seminar halls.",
    fromGate: "Behind AB1 along the academic corridor; 3–4 min walk from Main Gate.",
    fromBus: "4 min walk via the covered walkway behind Knowledge Tower.",
  },
  {
    id: "ab3",
    code: "AB3",
    name: "Academic Building 3",
    category: "Academic",
    floors: "Ground + 6 Floors",
    highlights: "Engineering & Science classrooms, EEE / TE / CE labs and lecture rooms.",
    fromGate: "Continue past AB2 toward the eastern academic wing (approx. 5 min walk).",
    fromBus: "4 min walk straight along the eastern road past the Food Court.",
  },
  {
    id: "ab4",
    code: "AB4",
    name: "Academic Building 4",
    category: "Academic",
    floors: "Ground + 8 Floors",
    highlights: "New academic block with smart classrooms, CSE/SWE/MCT labs, exam halls, and faculty rooms.",
    fromGate: "Walk past Knowledge Tower and turn right toward the newer academic zone (5–6 min).",
    fromBus: "3 min walk east from the DSC Transport Stand.",
  },
  {
    id: "labs",
    code: "LAB / G1",
    name: "Innovation, Computer Labs & Galleries",
    category: "Labs",
    floors: "Multiple Wings (KT / AB4 / G-Block)",
    highlights: "Software Engineering Labs, Robotics & IoT Lab, Multimedia Studio, Gallery Lecture Halls (G1/G2).",
    fromGate: "Check building prefix (e.g. KT-LAB vs AB4-LAB). Gallery rooms are on Ground/1st floor.",
    fromBus: "2–4 min walk depending on KT or AB4 wing.",
  },
  {
    id: "ssk",
    code: "SSK",
    name: "Shadhinota Sommelon Kendro (Auditorium)",
    category: "Services",
    floors: "Grand Hall",
    highlights: "Convocation, orientation, tech fests, large seminars, and cultural programs.",
    fromGate: "Prominent circular/dome hall visible near the central campus lawn (3 min walk).",
    fromBus: "3 min walk northwest from Bus Terminal.",
  },
  {
    id: "transport",
    code: "BUS",
    name: "DSC Transport Stand & Bus Terminal",
    category: "Services",
    floors: "Ground Terminal",
    highlights: "All Dhaka, Mirpur, Uttara, Dhanmondi, Narayanganj, and Savar shuttle buses depart here.",
    fromGate: "Located near the southern/side transport entry gate.",
    fromBus: "You are already at the Bus Terminal!",
  },
  {
    id: "medical",
    code: "MED",
    name: "DIU Medical Center",
    category: "Services",
    floors: "Ground Floor",
    highlights: "First aid, doctor consultation, emergency ambulance access for students.",
    fromGate: "Near the administrative & student welfare wing (3 min walk).",
    fromBus: "3 min walk toward the central plaza.",
  },
  {
    id: "food",
    code: "FOOD",
    name: "Central Food Court & Cafeteria",
    category: "Campus Life",
    floors: "Ground + Seating Deck",
    highlights: "Affordable student meals, tea stalls, snacks, and group hangout tables.",
    fromGate: "Central campus area between Knowledge Tower and the academic blocks.",
    fromBus: "2 min walk from the Bus Terminal.",
  },
  {
    id: "mosque",
    code: "MOSQUE",
    name: "Central Mosque & Prayer Hall",
    category: "Campus Life",
    floors: "Main Prayer Hall",
    highlights: "Daily prayers and Jummah congregation; separate ablution area.",
    fromGate: "Quiet zone near the campus lake/garden side (4 min walk).",
    fromBus: "4 min walk toward the garden perimeter.",
  },
  {
    id: "sports",
    code: "FIELD",
    name: "Central Playgrounds & Sports Complex",
    category: "Campus Life",
    floors: "Outdoor & Indoor",
    highlights: "Cricket & football field, basketball court, gymnasium, and indoor games.",
    fromGate: "Open green sports zone visible along the southern/western campus edge.",
    fromBus: "2–3 min walk alongside the terminal road.",
  },
];

const SAMPLE_CODES = ["KT-508", "AB4-302", "AB1-206", "AB2-401", "G1-104", "LAB-305"];

interface DecodedRoom {
  raw: string;
  buildingCode: string;
  buildingName: string;
  floorLabel: string;
  roomNum: string;
  fromGate: string;
  fromBus: string;
  matchedBuildingId?: string;
}

function getFloorOrdinal(digit: string): string {
  switch (digit) {
    case "0":
    case "G":
      return "Ground Floor";
    case "1":
      return "1st Floor";
    case "2":
      return "2nd Floor";
    case "3":
      return "3rd Floor";
    default: {
      const n = Number(digit);
      if (Number.isFinite(n) && n >= 4 && n <= 15) return `${n}th Floor`;
      return "Check Building Directory";
    }
  }
}

function decodeRoomCode(input: string): DecodedRoom | null {
  const clean = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!clean) return null;

  // Match patterns like KT-508, AB4-302, AB1206, G1-104, LAB-305, 508KT
  const match = clean.match(/^([A-Z]+\d?)[-_]?(\d{2,4}[A-Z]?)$/);
  if (!match) {
    return {
      raw: clean,
      buildingCode: "DSC",
      buildingName: "Daffodil Smart City Room",
      floorLabel: "Unknown format (try e.g. KT-508 or AB4-302)",
      roomNum: clean,
      fromGate: "Check the building prefix on your routine or admit card (KT, AB1, AB2, AB3, AB4, G1).",
      fromBus: "Ask the security desk at Knowledge Tower or AB1 entrance.",
    };
  }

  const prefix = match[1];
  const numPart = match[2];
  const floorDigit = numPart.length >= 3 ? numPart[0] : "0";
  const floorLabel = getFloorOrdinal(floorDigit);

  const mapPrefix: Record<
    string,
    { id: string; name: string; fromGate: string; fromBus: string }
  > = {
    KT: {
      id: "kt",
      name: "Knowledge Tower (KT)",
      fromGate: "Walk straight 180m from Main Gate to Knowledge Tower, then take the lift/stairs.",
      fromBus: "2 min walk north from Bus Terminal.",
    },
    AB1: {
      id: "ab1",
      name: "Academic Building 1 (AB1)",
      fromGate: "Enter Main Gate and turn left past the Green Garden to AB1.",
      fromBus: "3 min walk west from Bus Terminal.",
    },
    B1: {
      id: "ab1",
      name: "Academic Building 1 (AB1)",
      fromGate: "Enter Main Gate and turn left past the Green Garden to AB1.",
      fromBus: "3 min walk west from Bus Terminal.",
    },
    AB2: {
      id: "ab2",
      name: "Academic Building 2 (AB2)",
      fromGate: "Walk behind AB1 along the academic corridor to AB2.",
      fromBus: "4 min walk via covered walkway behind Knowledge Tower.",
    },
    B2: {
      id: "ab2",
      name: "Academic Building 2 (AB2)",
      fromGate: "Walk behind AB1 along the academic corridor to AB2.",
      fromBus: "4 min walk via covered walkway behind Knowledge Tower.",
    },
    AB3: {
      id: "ab3",
      name: "Academic Building 3 (AB3)",
      fromGate: "Continue past AB2 toward the eastern academic wing (AB3).",
      fromBus: "4 min walk east past the Food Court.",
    },
    B3: {
      id: "ab3",
      name: "Academic Building 3 (AB3)",
      fromGate: "Continue past AB2 toward the eastern academic wing (AB3).",
      fromBus: "4 min walk east past the Food Court.",
    },
    AB4: {
      id: "ab4",
      name: "Academic Building 4 (AB4)",
      fromGate: "Walk past Knowledge Tower and turn right toward Academic Building 4.",
      fromBus: "3 min walk east from the DSC Transport Stand.",
    },
    B4: {
      id: "ab4",
      name: "Academic Building 4 (AB4)",
      fromGate: "Walk past Knowledge Tower and turn right toward Academic Building 4.",
      fromBus: "3 min walk east from the DSC Transport Stand.",
    },
    G1: {
      id: "labs",
      name: "Gallery / Lecture Hall G1",
      fromGate: "Located in the Ground/1st floor gallery wing near Knowledge Tower.",
      fromBus: "2 min walk from Bus Terminal.",
    },
    G2: {
      id: "labs",
      name: "Gallery / Lecture Hall G2",
      fromGate: "Located in the gallery wing near Knowledge Tower.",
      fromBus: "2 min walk from Bus Terminal.",
    },
    LAB: {
      id: "labs",
      name: "Computer / Engineering Lab Wing",
      fromGate: "Check your department floor inside Knowledge Tower or AB4.",
      fromBus: "2–3 min walk from Bus Terminal.",
    },
  };

  const info = mapPrefix[prefix];
  if (!info) {
    return {
      raw: clean,
      buildingCode: prefix,
      buildingName: `Building ${prefix}`,
      floorLabel,
      roomNum: numPart,
      fromGate: `Follow campus signboards for ${prefix} from the Main Plaza.`,
      fromBus: "Ask at the central campus help desk near Knowledge Tower.",
    };
  }

  return {
    raw: clean,
    buildingCode: prefix,
    buildingName: info.name,
    floorLabel,
    roomNum: numPart,
    fromGate: info.fromGate,
    fromBus: info.fromBus,
    matchedBuildingId: info.id,
  };
}

export default function CampusMapPage() {
  useTrackVisit();

  const [roomInput, setRoomInput] = useState("KT-508");
  const [category, setCategory] = useState<FacilityCategory>("All");
  const [dirSearch, setDirSearch] = useState("");

  const decoded = useMemo(() => decodeRoomCode(roomInput), [roomInput]);

  const filteredBuildings = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return BUILDINGS.filter((b) => {
      if (category !== "All" && b.category !== category) return false;
      if (!q) return true;
      return (
        b.code.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.highlights.toLowerCase().includes(q)
      );
    });
  }, [category, dirSearch]);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-[#070707] dark:text-neutral-100">
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-400">
              <MapPin className="h-3.5 w-3.5" />
              Daffodil Smart City (DSC), Ashulia
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              DSC Room Decoder &amp; Campus Map
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
              Instantly decode any DIU classroom or exam hall code (like KT-508 or AB4-302) to see
              which building, floor, and direction to walk from Main Gate or Bus Terminal.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/empty-rooms"
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
            >
              <DoorOpen className="h-3.5 w-3.5 text-emerald-500" />
              Empty Rooms
            </Link>
            <Link
              href="/transport"
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
            >
              <Bus className="h-3.5 w-3.5 text-sky-500" />
              Bus Schedule
            </Link>
          </div>
        </div>

        {/* Interactive Room Decoder */}
        <section className="mb-8 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-[#111]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Enter Room / Exam Hall Code
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  placeholder="e.g. KT-508, AB4-302, AB1-206, G1-104"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-3 pl-10 pr-4 text-base font-semibold uppercase tracking-wide outline-none focus:border-sky-500 dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-neutral-500">Try:</span>
                {SAMPLE_CODES.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setRoomInput(code)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      roomInput.trim().toUpperCase() === code
                        ? "border-sky-500 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                        : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {/* Decoded Output Card */}
            {decoded && (
              <div className="flex-1 rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-50 to-white p-5 dark:from-sky-950/30 dark:to-neutral-950">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-bold text-white">
                      {decoded.buildingCode}
                    </span>
                    <span className="text-lg font-bold">{decoded.buildingName}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-sky-700 shadow-sm dark:bg-neutral-900 dark:text-sky-300">
                    <Layers className="h-3.5 w-3.5" />
                    {decoded.floorLabel}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-xs text-neutral-700 dark:text-neutral-300">
                  <p className="flex items-start gap-2">
                    <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />
                    <span>
                      <strong>From Main Gate:</strong> {decoded.fromGate}
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Bus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>
                      <strong>From Bus Stand:</strong> {decoded.fromBus}
                    </span>
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Campus Directory Filter */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {(["All", "Academic", "Labs", "Services", "Campus Life"] as FacilityCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    category === cat
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#111] dark:text-neutral-300"
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={dirSearch}
              onChange={(e) => setDirSearch(e.target.value)}
              placeholder="Filter buildings or facilities..."
              className="w-full rounded-xl border border-neutral-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-sky-500 dark:border-neutral-800 dark:bg-[#111]"
            />
          </div>
        </div>

        {/* Building Cards Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBuildings.map((b) => {
            const isHighlighted = decoded?.matchedBuildingId === b.id;
            return (
              <div
                key={b.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                  isHighlighted
                    ? "border-sky-500 bg-sky-50/50 shadow-sm dark:bg-sky-950/20"
                    : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#111]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 px-2.5 py-1 text-xs font-bold text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
                      <Building2 className="h-3.5 w-3.5 text-sky-500" />
                      {b.code}
                    </span>
                    <span className="text-[11px] font-medium text-neutral-500">{b.category}</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold">{b.name}</h2>
                  <p className="mt-1 text-xs font-medium text-sky-600 dark:text-sky-400">
                    {b.floors}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {b.highlights}
                  </p>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-neutral-100 pt-3 text-[11px] text-neutral-500 dark:border-neutral-800/80 dark:text-neutral-400">
                  <p>
                    <strong className="text-neutral-700 dark:text-neutral-300">Main Gate:</strong>{" "}
                    {b.fromGate}
                  </p>
                  <p>
                    <strong className="text-neutral-700 dark:text-neutral-300">Bus Stand:</strong>{" "}
                    {b.fromBus}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Helpful Cross-Links */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Link
            href="/exams"
            className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-sky-500/40 dark:border-neutral-800 dark:bg-[#111]"
          >
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400">
                <Sparkles className="h-3.5 w-3.5" /> Exam Seat &amp; Room Finder
              </span>
              <p className="mt-1 text-sm font-bold">Check Your Exam Routine &amp; 3D Seat Map</p>
            </div>
            <ArrowRight className="h-4 w-4 text-neutral-400" />
          </Link>
          <Link
            href="/grade-predictor"
            className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-indigo-500/40 dark:border-neutral-800 dark:bg-[#111]"
          >
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <Sparkles className="h-3.5 w-3.5" /> Academic Planner
              </span>
              <p className="mt-1 text-sm font-bold">Marks Target &amp; Retake CGPA Simulator</p>
            </div>
            <ArrowRight className="h-4 w-4 text-neutral-400" />
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
