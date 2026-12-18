"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Sparkles,
  RotateCcw,
  Target,
  CheckCircle2,
  Plus,
  X,
  ChevronDown,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { useTrackVisit } from "@/lib/analytics";
import "./grade-predictor.css";

type CourseKind = "theory" | "lab";
type TabMode = "f" | "r";

const SCALE: [string, number, number][] = [
  ["A+", 4, 80],
  ["A", 3.75, 75],
  ["A-", 3.5, 70],
  ["B+", 3.25, 65],
  ["B", 3, 60],
  ["B-", 2.75, 55],
  ["C+", 2.5, 50],
  ["C", 2.25, 45],
  ["D", 2, 40],
  ["F", 0, 0],
];

const COMP: Record<CourseKind, [string, number][]> = {
  theory: [
    ["Attendance", 7],
    ["Quiz average", 15],
    ["Assignment & presentation", 13],
    ["Midterm exam", 25],
  ],
  lab: [
    ["Attendance", 10],
    ["Lab reports", 20],
    ["Lab performance & viva", 30],
  ],
};

const FINAL = 40;
const STORAGE_KEY = "diusync-marks";

interface RetakeItem {
  n: string;
  cr: number;
  o: string;
  nw: string;
}

interface StoredMarksState {
  kind: CourseKind;
  theory: number[];
  lab: number[];
  cg: string;
  cc: string;
  rt: RetakeItem[];
}

const DEFAULT_MARKS: StoredMarksState = {
  kind: "theory",
  theory: [6, 12, 10, 18],
  lab: [0, 0, 0],
  cg: "3.25",
  cc: "60",
  rt: [{ n: "", cr: 3, o: "C", nw: "B+" }],
};

function fx(n: number): string {
  const r = Math.round(n * 10) / 10;
  return r % 1 === 0 ? r.toFixed(1) : String(r);
}

function dec(v: string): string {
  const normalized = v.replace(",", ".");
  let out = "";
  let dot = false;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charAt(i);
    if (c >= "0" && c <= "9") out += c;
    else if (c === "." && !dot) {
      dot = true;
      out += c;
    }
  }
  return out;
}

function gp(letter: string): number {
  const found = SCALE.find((g) => g[0] === letter);
  return found ? found[1] : 0;
}

export default function GradePredictorPage() {
  useTrackVisit();

  const [tab, setTab] = useState<TabMode>("f");
  const [st, setSt] = useState<StoredMarksState>(DEFAULT_MARKS);
  const [hydrated, setHydrated] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastOn(false), 2000);
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const sv = JSON.parse(raw);
        if (sv && sv.theory) {
          setSt((prev) => ({
            ...prev,
            ...sv,
            rt: Array.isArray(sv.rt) && sv.rt.length > 0 ? sv.rt : prev.rt,
          }));
        }
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch {
      // ignore storage errors
    }
  }, [st, hydrated]);

  const compList = COMP[st.kind];
  const compValues = st[st.kind];

  const preTotal = useMemo(
    () => compValues.reduce((acc, v) => acc + (Number(v) || 0), 0),
    [compValues]
  );

  const maxPre = useMemo(
    () => compList.reduce((acc, c) => acc + c[1], 0),
    [compList]
  );

  const bestGrade = useMemo(() => {
    for (const g of SCALE) {
      if (g[2] === 0) continue;
      if (preTotal + FINAL >= g[2]) return g;
    }
    return null;
  }, [preTotal]);

  const securedGrade = useMemo(() => {
    for (const g of SCALE) {
      if (g[2] === 0) continue;
      if (preTotal >= g[2]) return g;
    }
    return null;
  }, [preTotal]);

  const handleMarkChange = (idx: number, raw: string) => {
    const mx = compList[idx][1];
    let v = dec(raw);
    let n = parseFloat(v);
    if (n > mx) {
      n = mx;
      v = String(mx);
      showToast(`${compList[idx][0]} max is ${mx}`);
    }
    const nextVal = v === "" ? 0 : n || 0;
    setSt((prev) => {
      const nextArr = [...prev[prev.kind]];
      while (nextArr.length < compList.length) nextArr.push(0);
      nextArr[idx] = nextVal;
      return { ...prev, [prev.kind]: nextArr };
    });
  };

  const handleResetMarks = () => {
    setSt((prev) => ({
      ...prev,
      [prev.kind]: COMP[prev.kind].map(() => 0),
    }));
    showToast("Marks cleared");
  };

  // Retake calculations
  const retakeResult = useMemo(() => {
    const cg = parseFloat(st.cg);
    const cc = parseFloat(st.cc) || 0;
    if (Number.isNaN(cg) || cg > 4 || cc <= 0) {
      return {
        valid: false,
        projected: "—",
        current: "—",
        gain: "—",
        retakeCr: "—",
        countedCr: cc ? String(cc) : "—",
        diff: 0,
        badgeClass: "mt-dl eq",
        badgeText: "Enter your CGPA and credits",
      };
    }

    const pts = cg * cc;
    let gain = 0;
    let rc = 0;
    st.rt.forEach((r) => {
      gain += (gp(r.nw) - gp(r.o)) * r.cr;
      rc += Number(r.cr) || 0;
    });
    let nw = (pts + gain) / cc;
    if (nw > 4) nw = 4;
    const diff = nw - cg;

    let badgeClass = "mt-dl eq";
    let badgeText = "No change";
    if (Math.abs(diff) >= 0.005) {
      badgeClass = diff < 0 ? "mt-dl dn" : "mt-dl";
      badgeText = `${diff > 0 ? "+" : ""}${diff.toFixed(2)} CGPA`;
    }

    return {
      valid: true,
      projected: nw.toFixed(2),
      current: cg.toFixed(2),
      gain: `${gain >= 0 ? "+" : ""}${gain.toFixed(2)}`,
      retakeCr: String(rc),
      countedCr: String(cc),
      diff,
      badgeClass,
      badgeText,
    };
  }, [st.cg, st.cc, st.rt]);

  const handleResetRetakes = () => {
    setSt((prev) => ({
      ...prev,
      cg: "",
      cc: "",
      rt: [{ n: "", cr: 3, o: "C", nw: "B+" }],
    }));
    showToast("Cleared");
  };

  return (
    <div className="mt-page w-full min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <main id="top">
        <div className="w">
          {/* Header */}
          <div className="mt-h">
            <div>
              <span className="mt-ey">
                <Sparkles className="i" />
                DIU 100-mark grading &amp; retake tool
              </span>
              <h1>
                Marks target &amp; <mark>retake simulator</mark>
              </h1>
              <p className="mt-ld">
                Know exactly how many marks you need out of 40 in your DIU final exam to hit your
                target grade, or test how retaking a course impacts your CGPA.
              </p>
            </div>
            <div className="mt-tb" id="tb" role="group" aria-label="Tool">
              <button
                type="button"
                aria-pressed={tab === "f"}
                onClick={() => setTab("f")}
              >
                Final marks target
              </button>
              <button
                type="button"
                aria-pressed={tab === "r"}
                onClick={() => setTab("r")}
              >
                Retake CGPA simulator
              </button>
            </div>
          </div>

          {/* Final Marks Target Tab */}
          <div className="mt-lay mt-p" id="pf" hidden={tab !== "f"}>
            <section className="mt-c">
              <div className="mt-ch">
                <h2>Pre-final marks (out of 60)</h2>
                <button type="button" className="mt-rs" onClick={handleResetMarks}>
                  <RotateCcw className="i" />
                  Reset
                </button>
              </div>

              <div className="mt-ty" id="ty" role="group" aria-label="Course type">
                <button
                  type="button"
                  aria-pressed={st.kind === "theory"}
                  onClick={() => setSt((prev) => ({ ...prev, kind: "theory" }))}
                >
                  Theory course
                </button>
                <button
                  type="button"
                  aria-pressed={st.kind === "lab"}
                  onClick={() => setSt((prev) => ({ ...prev, kind: "lab" }))}
                >
                  Lab course
                </button>
              </div>

              <div id="fi">
                {compList.map((c, i) => {
                  const val = compValues[i] ?? 0;
                  const pct = Math.min(100, ((Number(val) || 0) / c[1]) * 100);
                  return (
                    <div key={`${st.kind}-${c[0]}`} className="mt-q">
                      <label htmlFor={`in${i}`}>
                        {c[0]} <span>Max {c[1]}</span>
                      </label>
                      <input
                        className="mt-in"
                        id={`in${i}`}
                        inputMode="decimal"
                        autoComplete="off"
                        value={val}
                        onChange={(e) => handleMarkChange(i, e.target.value)}
                        onFocus={(e) => e.target.select()}
                      />
                      <div className="mt-pb">
                        <i style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-tt">
                <small>Your pre-final total</small>
                <b>
                  {fx(preTotal)}
                  <span>/ {maxPre}</span>
                </b>
              </div>
            </section>

            <section className="mt-c">
              <div className="mt-ch">
                <div>
                  <h2>
                    <Target className="i" />
                    Required marks in final exam (out of 40)
                  </h2>
                  <p className="mt-sub">Based on the official DIU 100-mark grading scale</p>
                </div>
              </div>

              <div className="mt-bn">
                <div className="bx">
                  <div>
                    <small>Best possible (40/40 in final)</small>
                    <b>
                      {fx(preTotal + FINAL)} ·{" "}
                      {bestGrade ? `${bestGrade[0]} (${bestGrade[1].toFixed(2)})` : "F"}
                    </b>
                  </div>
                  <div>
                    <small>Already secured</small>
                    <b>
                      {securedGrade
                        ? `${securedGrade[0]} (${securedGrade[1].toFixed(2)})`
                        : "None yet"}
                    </b>
                  </div>
                </div>
              </div>

              <div className="mt-gr">
                {SCALE.filter((g) => g[2] > 0).map((g) => {
                  const need = g[2] - preTotal;
                  const tag = `${g[1].toFixed(2)} GP · ${g[2]}+`;
                  if (need <= 0) {
                    return (
                      <div key={g[0]} className="mt-g ok">
                        <div className="mt-gt">
                          <b>{g[0]}</b>
                          <span>{tag}</span>
                        </div>
                        <div className="mt-nd">
                          <CheckCircle2 className="i" />
                          Already secured!
                        </div>
                      </div>
                    );
                  }
                  if (need > FINAL) {
                    return (
                      <div key={g[0]} className="mt-g no">
                        <div className="mt-gt">
                          <b>{g[0]}</b>
                          <span>{tag}</span>
                        </div>
                        <div className="mt-nd">
                          <b>Not reachable</b>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={g[0]} className="mt-g">
                      <div className="mt-gt">
                        <b>{g[0]}</b>
                        <span>{tag}</span>
                      </div>
                      <div className="mt-nd">
                        Need <b>{fx(need)}</b> / {FINAL}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-nt">
                <CheckCircle2 className="i" />
                <span>
                  Final exam marks are out of 40. Your grade is decided by the 100-mark total
                  (pre-final 60 + final 40) against the scale above.
                </span>
              </div>
            </section>
          </div>

          {/* Retake CGPA Simulator Tab */}
          <div className="mt-lay mt-p" id="pc" hidden={tab !== "r"}>
            <section className="mt-c">
              <div className="mt-ch">
                <h2>Current standing &amp; retakes</h2>
                <button type="button" className="mt-rs" onClick={handleResetRetakes}>
                  <RotateCcw className="i" />
                  Reset
                </button>
              </div>

              <div className="mt-q">
                <label htmlFor="cg">
                  Current CGPA <span>0.00 – 4.00</span>
                </label>
                <input
                  className="mt-in"
                  id="cg"
                  inputMode="decimal"
                  autoComplete="off"
                  value={st.cg}
                  onChange={(e) => {
                    let v = dec(e.target.value);
                    if (parseFloat(v) > 4) v = "4.00";
                    setSt((prev) => ({ ...prev, cg: v }));
                  }}
                />
              </div>

              <div className="mt-q">
                <label htmlFor="cc">
                  Credits counted in CGPA <span>total</span>
                </label>
                <input
                  className="mt-in"
                  id="cc"
                  inputMode="numeric"
                  autoComplete="off"
                  value={st.cc}
                  onChange={(e) => {
                    const v = dec(e.target.value).split(".")[0].slice(0, 3);
                    setSt((prev) => ({ ...prev, cc: v }));
                  }}
                />
              </div>

              <div className="mt-q">
                <label style={{ marginBottom: 0 }}>Courses to retake</label>
              </div>

              <div id="rl">
                {st.rt.map((r, i) => (
                  <div key={i} className="mt-rw">
                    <div className="mt-rh">RETAKE {i + 1}</div>
                    {st.rt.length > 1 && (
                      <button
                        type="button"
                        className="mt-rm"
                        aria-label="Remove retake"
                        onClick={() =>
                          setSt((prev) => ({
                            ...prev,
                            rt: prev.rt.filter((_, idx) => idx !== i),
                          }))
                        }
                      >
                        <X className="i" />
                      </button>
                    )}
                    <div className="full">
                      <label>Course (optional)</label>
                      <input
                        className="mt-in nm"
                        placeholder="e.g. Structured Programming"
                        autoComplete="off"
                        value={r.n}
                        onChange={(e) =>
                          setSt((prev) => ({
                            ...prev,
                            rt: prev.rt.map((item, idx) =>
                              idx === i ? { ...item, n: e.target.value } : item
                            ),
                          }))
                        }
                      />
                    </div>
                    <div className="g3">
                      <div>
                        <label>Credits</label>
                        <div className="mt-sw">
                          <select
                            className="mt-sl"
                            value={r.cr}
                            onChange={(e) =>
                              setSt((prev) => ({
                                ...prev,
                                rt: prev.rt.map((item, idx) =>
                                  idx === i ? { ...item, cr: Number(e.target.value) } : item
                                ),
                              }))
                            }
                          >
                            {[1, 1.5, 2, 3, 4].map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="i" />
                        </div>
                      </div>
                      <div>
                        <label>Old grade</label>
                        <div className="mt-sw">
                          <select
                            className="mt-sl"
                            value={r.o}
                            onChange={(e) =>
                              setSt((prev) => ({
                                ...prev,
                                rt: prev.rt.map((item, idx) =>
                                  idx === i ? { ...item, o: e.target.value } : item
                                ),
                              }))
                            }
                          >
                            {SCALE.map((g) => (
                              <option key={g[0]} value={g[0]}>
                                {g[0]}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="i" />
                        </div>
                      </div>
                      <div>
                        <label>Expected new grade</label>
                        <div className="mt-sw">
                          <select
                            className="mt-sl"
                            value={r.nw}
                            onChange={(e) =>
                              setSt((prev) => ({
                                ...prev,
                                rt: prev.rt.map((item, idx) =>
                                  idx === i ? { ...item, nw: e.target.value } : item
                                ),
                              }))
                            }
                          >
                            {SCALE.map((g) => (
                              <option key={g[0]} value={g[0]}>
                                {g[0]}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="i" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="mt-ad"
                disabled={st.rt.length >= 6}
                onClick={() => {
                  if (st.rt.length < 6) {
                    setSt((prev) => ({
                      ...prev,
                      rt: [...prev.rt, { n: "", cr: 3, o: "C", nw: "B+" }],
                    }));
                  }
                }}
              >
                <Plus className="i" />
                Add a retake course
              </button>

              <div className="mt-nt">
                <CheckCircle2 className="i" />
                <span>
                  This simulator assumes the new grade <b>replaces</b> the old grade in your CGPA
                  and your total credits stay the same. Check DIU’s current retake rule for your
                  batch before relying on the result.
                </span>
              </div>
            </section>

            <section className="mt-c">
              <div className="mt-ch">
                <h2>
                  <Target className="i" />
                  Projected result
                </h2>
              </div>

              <div className="mt-res" style={{ marginTop: 18 }}>
                <div className="mt-big">
                  <small>Projected CGPA</small>
                  <b>{retakeResult.projected}</b>
                  <span className={retakeResult.badgeClass}>
                    {retakeResult.valid && Math.abs(retakeResult.diff) >= 0.005 ? (
                      retakeResult.diff < 0 ? (
                        <ArrowDownLeft className="i" />
                      ) : (
                        <ArrowUpRight className="i" />
                      )
                    ) : null}
                    {retakeResult.badgeText}
                  </span>
                </div>

                <div className="mt-cp">
                  <div>
                    <small>Current CGPA</small>
                    <b>{retakeResult.current}</b>
                  </div>
                  <div>
                    <small>Grade points gained</small>
                    <b>{retakeResult.gain}</b>
                  </div>
                </div>

                <div className="mt-cp">
                  <div>
                    <small>Retake credits</small>
                    <b>{retakeResult.retakeCr}</b>
                  </div>
                  <div>
                    <small>Credits counted</small>
                    <b>{retakeResult.countedCr}</b>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Toast */}
      <div className={`mt-ts ${toastOn ? "on" : ""}`} role="status" aria-live="polite">
        {toastMsg}
      </div>

      <SiteFooter />
    </div>
  );
}
