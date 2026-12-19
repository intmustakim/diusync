"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  DoorOpen,
  Bus,
  Search,
  X,
  Compass,
  Layers,
  Building2,
  Copy,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { useTrackVisit } from "@/lib/analytics";
import "./campus-map.css";

interface BuildingInfo {
  id: string;
  cat: string;
  name: string;
  fl: string;
  codes: string[];
  ds: string;
  gate: string;
  bus: string;
  short?: string;
  shortBus?: string;
}

const BUILDINGS: BuildingInfo[] = [
  {
    id: "KT",
    cat: "Academic",
    name: "Knowledge Tower",
    fl: "Ground + 10+ Floors",
    codes: ["KT"],
    ds: "Central Library, FSIT / SWE / CSE classrooms, Computer Labs, Registrar & Accounts counters.",
    gate: "Walk straight 180m past the Main Plaza fountain — the tall glass-and-brick tower on the right.",
    bus: "2 min walk north from DSC Bus Stand along the central walkway.",
    short: "Walk straight 180m from Main Gate to Knowledge Tower, then take the lift/stairs.",
    shortBus: "2 min walk north from Bus Terminal.",
  },
  {
    id: "AB1",
    cat: "Academic",
    name: "Academic Building 1",
    fl: "Ground + 6 Floors",
    codes: ["AB1"],
    ds: "Core undergraduate lecture halls, BBA / General Education rooms, faculty offices.",
    gate: "Enter Main Gate and turn left past the Green Garden; first academic block.",
    bus: "3 min walk west from Bus Terminal toward the inner academic quad.",
  },
  {
    id: "AB2",
    cat: "Academic",
    name: "Academic Building 2",
    fl: "Ground + 6 Floors",
    codes: ["AB2"],
    ds: "Lecture classrooms, English & Humanities rooms, seminar halls.",
    gate: "Behind AB1 along the academic corridor; 3–4 min walk from Main Gate.",
    bus: "4 min walk via the covered walkway behind Knowledge Tower.",
  },
  {
    id: "AB3",
    cat: "Academic",
    name: "Academic Building 3",
    fl: "Ground + 6 Floors",
    codes: ["AB3"],
    ds: "Engineering & Science classrooms, EEE / TE / CE labs and lecture halls.",
    gate: "Continue past AB2 toward the eastern academic wing (approx. 5 min walk).",
    bus: "4 min walk straight along the eastern road past the Food Court.",
  },
  {
    id: "AB4",
    cat: "Academic",
    name: "Academic Building 4",
    fl: "Ground + 8 Floors",
    codes: ["AB4"],
    ds: "New academic block with smart classrooms, CSE/SWE/MCT labs, exam halls, and faculty rooms.",
    gate: "Walk past Knowledge Tower and turn right toward the newer academic zone (5–6 min).",
    bus: "3 min walk east from the DSC Transport Stand.",
  },
  {
    id: "LAB / G1",
    cat: "Labs",
    name: "Innovation, Computer Labs & Galleries",
    fl: "Multiple Wings (KT / AB4 / G-Block)",
    codes: ["LAB", "G1", "G2", "G"],
    ds: "Software Engineering Labs, Robotics & IoT Lab, Multimedia Studio, Gallery Lecture Halls (G1/G2).",
    gate: "Check building prefix (e.g. KT-LAB vs AB4-LAB). Gallery rooms are on Ground/1st floor.",
    bus: "2–4 min walk depending on KT or AB4 wing.",
  },
  {
    id: "SSK",
    cat: "Services",
    name: "Shadhinota Sommelon Kendro (Auditorium)",
    fl: "Grand Hall",
    codes: ["SSK"],
    ds: "Convocation, orientation, tech fests, large seminars, and cultural programs.",
    gate: "Prominent circular/dome hall visible near the central campus lawn (3 min walk).",
    bus: "3 min walk northwest from Bus Terminal.",
  },
  {
    id: "BUS",
    cat: "Services",
    name: "DSC Transport Stand & Bus Terminal",
    fl: "Ground Terminal",
    codes: ["BUS"],
    ds: "All Dhaka, Mirpur, Uttara, Dhanmondi, Narayanganj, and Savar shuttle buses depart here.",
    gate: "Located near the southern/side transport entry gate.",
    bus: "You are already at the Bus Terminal!",
  },
  {
    id: "MED",
    cat: "Services",
    name: "DIU Medical Center",
    fl: "Ground Floor",
    codes: ["MED"],
    ds: "First aid, doctor consultation, emergency ambulance access for students.",
    gate: "Near the administrative & student welfare wing (3 min walk).",
    bus: "3 min walk toward the central plaza.",
  },
  {
    id: "FOOD",
    cat: "Campus Life",
    name: "Central Food Court & Cafeteria",
    fl: "Ground + Seating Deck",
    codes: ["FOOD"],
    ds: "Affordable student meals, tea stalls, snacks, and group hangout tables.",
    gate: "Central campus area between Knowledge Tower and the academic blocks.",
    bus: "2 min walk from the Bus Terminal.",
  },
  {
    id: "MOSQUE",
    cat: "Campus Life",
    name: "Central Mosque & Prayer Hall",
    fl: "Main Prayer Hall",
    codes: ["MOSQUE"],
    ds: "Daily prayers and Jummah congregation; separate ablution area.",
    gate: "Quiet zone near the campus lake/garden side (4 min walk).",
    bus: "4 min walk toward the garden perimeter.",
  },
  {
    id: "FIELD",
    cat: "Campus Life",
    name: "Central Playgrounds & Sports Complex",
    fl: "Outdoor & Indoor",
    codes: ["FIELD"],
    ds: "Cricket & football field, basketball court, gymnasium, and indoor games.",
    gate: "Open green sports zone visible along the southern/western campus edge.",
    bus: "2–3 min walk alongside the terminal road.",
  },
];

const TRY_CODES = ["KT-508", "AB4-302", "AB1-206", "AB2-401", "G1-104", "LAB-305"];

function isDigit(c: string): boolean {
  return c >= "0" && c <= "9";
}

function ordinal(n: number): string {
  const m = n % 100;
  const s = ["th", "st", "nd", "rd"];
  return n + (s[(m - 20) % 10] || s[m] || s[0]);
}

function floorTxt(f: number | null): string {
  if (f === null) return "";
  return f === 0 ? "Ground floor" : `${ordinal(f)} floor`;
}

type DecodedResult =
  | null
  | { err: string }
  | { b: BuildingInfo; floor: number | null; room: string; raw: string };

function decodeRoom(v: string): DecodedResult {
  const raw = v.trim().toUpperCase().split(" ").join("-").split("_").join("-");
  if (!raw) return null;

  const tk = raw.split("-").filter(Boolean);
  const pre: string[] = [];
  let num = "";

  tk.forEach((t) => {
    let l = 0;
    while (l < t.length && !isDigit(t.charAt(l))) l++;
    const rest = t.slice(l);
    if (
      l > 0 &&
      rest &&
      l <= 4 &&
      rest.split("").every(isDigit) &&
      rest.length >= 3 &&
      t.slice(0, l) !== "AB" &&
      t.slice(0, l) !== "G"
    ) {
      pre.push(t.slice(0, l));
      num = rest;
    } else if (!isDigit(t.charAt(0)) || t === "G1" || t === "G2" || /^AB[1-9]$/.test(t)) {
      pre.push(t);
    } else if (t.split("").every(isDigit)) {
      num = t;
    }
  });

  let b: BuildingInfo | null = null;
  for (let i = 0; i < pre.length && !b; i++) {
    for (const x of BUILDINGS) {
      if (x.codes.includes(pre[i])) {
        b = x;
        break;
      }
    }
  }

  if (!b) {
    return {
      err: `We could not match “${raw}” to a building. Try a code like KT-508, AB4-302 or G1-104.`,
    };
  }

  let fl: number | null = null;
  if (num) {
    const n = parseInt(num, 10);
    fl = num.length >= 3 ? Math.floor(n / 100) : 0;
  }

  return { b, floor: fl, room: num, raw };
}

export default function CampusMapPage() {
  useTrackVisit();

  const [query, setQuery] = useState("KT-508");
  const [cat, setCat] = useState("All");
  const [filterText, setFilterText] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastOn(false), 2200);
  };

  const decoded = useMemo(() => decodeRoom(query), [query]);
  const hitId = decoded && "b" in decoded ? decoded.b.id : null;

  const categories = useMemo(() => {
    const cs = ["All"];
    const counts: Record<string, number> = { All: BUILDINGS.length };
    BUILDINGS.forEach((b) => {
      if (!cs.includes(b.cat)) cs.push(b.cat);
      counts[b.cat] = (counts[b.cat] || 0) + 1;
    });
    return cs.map((c) => ({ name: c, count: counts[c] }));
  }, []);

  const filteredBuildings = useMemo(() => {
    const s = filterText.trim().toLowerCase();
    return BUILDINGS.filter(
      (b) =>
        (cat === "All" || b.cat === cat) &&
        (!s || `${b.id} ${b.name} ${b.ds} ${b.fl}`.toLowerCase().includes(s))
    );
  }, [cat, filterText]);

  const handleCopyDirections = () => {
    if (!decoded || !("b" in decoded)) return;
    const b = decoded.b;
    const gate = b.short || b.gate;
    const bus = b.shortBus || b.bus;
    const text =
      `${decoded.raw} → ${b.name}${decoded.floor !== null ? `, ${floorTxt(decoded.floor)}` : ""}\n` +
      `From Main Gate: ${gate}\n` +
      `From Bus Stand: ${bus}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast("Directions copied"))
        .catch(() => showToast("Could not copy"));
    } else {
      showToast("Could not copy");
    }
  };

  const handleShowBuilding = () => {
    if (!hitId) return;
    setCat("All");
    setFilterText("");
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`.cm-c[data-id="${hitId}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 30);
  };

  return (
    <div className="cm-page w-full min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <main id="top">
        <div className="w">
          {/* Header */}
          <div className="cm-h">
            <div>
              <span className="cm-pl">
                <MapPin className="i" />
                Daffodil Smart City (DSC), Ashulia
              </span>
              <h1>
                DSC room decoder &amp; <mark>campus map</mark>
              </h1>
              <p className="cm-ld">
                Instantly decode any DIU classroom or exam hall code (like KT-508 or AB4-302) to
                see which building, floor, and direction to walk from Main Gate or Bus Terminal.
              </p>
            </div>
            <div className="cm-ln">
              <Link href="/empty-rooms">
                <DoorOpen className="i" />
                Empty rooms
              </Link>
              <Link href="/transport">
                <Bus className="i" />
                Bus schedule
              </Link>
            </div>
          </div>

          {/* Room Decoder Card */}
          <div className="cm-dc">
            <div className="cm-in">
              <label className="l" htmlFor="cmq">
                Enter room / exam hall code
              </label>
              <label className={`cm-sf ${query ? "has" : ""}`} id="sf">
                <Search className="i" />
                <input
                  ref={inputRef}
                  id="cmq"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="e.g. KT-508"
                  aria-label="Room code"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button
                  type="button"
                  id="cx"
                  aria-label="Clear"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                >
                  <X className="i" />
                </button>
              </label>

              <div className="cm-try">
                <span>Try:</span>
                {TRY_CODES.map((code) => (
                  <button
                    key={code}
                    type="button"
                    className={query.trim().toUpperCase() === code ? "on" : ""}
                    onClick={() => setQuery(code)}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {/* Decoded Output */}
            <div
              className={`cm-rs ${decoded && "b" in decoded ? "ok" : ""}`}
              aria-live="polite"
            >
              {!decoded ? (
                <div className="cm-em">
                  <span className="ic">
                    <Compass className="i" />
                  </span>
                  <div>
                    <b>Where is that room?</b>
                    <p>
                      Type a room or exam hall code and we will show the building, floor and the
                      walking direction.
                    </p>
                  </div>
                </div>
              ) : "err" in decoded ? (
                <div className="cm-em cm-er">
                  <span className="ic">
                    <X className="i" />
                  </span>
                  <div>
                    <b>No match found</b>
                    <p>{decoded.err}</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="cm-rt">
                    <span className="cm-bc">{decoded.b.id.split(" ")[0]}</span>
                    <h2>
                      {decoded.b.name}
                      {decoded.b.codes[0] && decoded.b.id.length <= 4
                        ? ` (${decoded.b.id})`
                        : ""}
                    </h2>
                    {decoded.floor !== null && (
                      <span className="cm-fl">
                        <Layers className="i" />
                        {floorTxt(decoded.floor)}
                      </span>
                    )}
                  </div>

                  <div className="cm-dr">
                    <div>
                      <Compass className="i" />
                      <span>
                        <b>From Main Gate:</b> {decoded.b.short || decoded.b.gate}
                      </span>
                    </div>
                    <div>
                      <Bus className="i" />
                      <span>
                        <b>From Bus Stand:</b> {decoded.b.shortBus || decoded.b.bus}
                      </span>
                    </div>
                  </div>

                  <div className="cm-ra">
                    <button type="button" onClick={handleShowBuilding}>
                      <Building2 className="i" />
                      Show building
                    </button>
                    <button type="button" onClick={handleCopyDirections}>
                      <Copy className="i" />
                      Copy directions
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Category Filter + Search */}
          <div className="cm-ft">
            <div className="cm-cat" role="group" aria-label="Category">
              {categories.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  aria-pressed={cat === c.name}
                  onClick={() => setCat(c.name)}
                >
                  {c.name}
                  <em>{c.count}</em>
                </button>
              ))}
            </div>

            <label className="cm-fs">
              <Search className="i" />
              <input
                autoComplete="off"
                placeholder="Filter buildings or facilities"
                aria-label="Filter buildings"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
              />
            </label>
          </div>

          {/* Building Cards Grid */}
          <div className="cm-gr">
            {filteredBuildings.length > 0 ? (
              filteredBuildings.map((b) => (
                <article
                  key={b.id}
                  className={`cm-c ${b.id === hitId ? "hit" : ""}`}
                  data-id={b.id}
                >
                  <div className="t">
                    <span className="code">
                      <Building2 className="i" />
                      {b.id}
                    </span>
                    <span>{b.cat}</span>
                  </div>
                  <h3>{b.name}</h3>
                  <p className="fl">{b.fl}</p>
                  <p className="ds">{b.ds}</p>
                  <div className="wy">
                    <p>
                      <b>Main Gate:</b> {b.gate}
                    </p>
                    <p>
                      <b>Bus Stand:</b> {b.bus}
                    </p>
                  </div>
                </article>
              ))
            ) : (
              <div className="cm-ne">
                <b>No buildings found</b>
                Try a different word or category.
              </div>
            )}
          </div>

          {/* Bottom Cross-Links */}
          <div className="cm-lk">
            <Link href="/exams">
              <b>
                <Sparkles className="i" />
                Exam seat &amp; room finder
                <ArrowRight className="i ar" />
              </b>
              <p>Find your exam room and seat layout for upcoming exams.</p>
            </Link>
            <Link href="/grade-predictor">
              <b>
                <Sparkles className="i" />
                Academic planner
                <ArrowRight className="i ar" />
              </b>
              <p>Plan your courses, credits and exam dates for the semester.</p>
            </Link>
          </div>
        </div>
      </main>

      {/* Toast */}
      <div className={`cm-ts ${toastOn ? "on" : ""}`} role="status" aria-live="polite">
        {toastMsg}
      </div>

      <SiteFooter />
    </div>
  );
}
