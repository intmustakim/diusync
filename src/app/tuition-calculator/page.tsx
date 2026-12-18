"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  RotateCcw,
  Calculator,
  ChevronDown,
  Percent,
  CheckCircle2,
  Info,
  Wallet,
  Copy,
  ArrowRight,
  ChevronUp,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { useTrackVisit } from "@/lib/analytics";
import "./tuition-calculator.css";

interface DeptOption {
  code: string;
  name: string;
  perCredit: number;
  semesterFee: number;
}

const DEPTS: DeptOption[] = [
  { code: "SWE", name: "Software Engineering", perCredit: 5000, semesterFee: 16500 },
  { code: "CSE", name: "Computer Science and Engineering", perCredit: 5000, semesterFee: 16500 },
  { code: "EEE", name: "Electrical and Electronic Engineering", perCredit: 4500, semesterFee: 16500 },
  { code: "BBA", name: "Business Administration", perCredit: 4000, semesterFee: 14500 },
  { code: "THM", name: "Tourism & Hospitality Management", perCredit: 4000, semesterFee: 14500 },
  { code: "NFE", name: "Nutrition & Food Engineering", perCredit: 4200, semesterFee: 15500 },
  { code: "ENG", name: "English", perCredit: 3800, semesterFee: 14500 },
  { code: "CIS", name: "Computing & Information System", perCredit: 4700, semesterFee: 15500 },
  { code: "MCT", name: "Multimedia & Creative Technology", perCredit: 4800, semesterFee: 16500 },
  { code: "PHR", name: "Pharmacy", perCredit: 5300, semesterFee: 17500 },
  { code: "LLB", name: "Law", perCredit: 4200, semesterFee: 15000 },
  { code: "CE", name: "Civil Engineering", perCredit: 4500, semesterFee: 16500 },
  { code: "TE", name: "Textile Engineering", perCredit: 4300, semesterFee: 16500 },
  { code: "Custom", name: "Enter your own rates", perCredit: 5000, semesterFee: 16500 },
];

const WAIVERS: { pct: number; label: string; note: string; minSgpa: number }[] = [
  { pct: 0, label: "No waiver", note: "Standard tuition", minSgpa: 0 },
  { pct: 10, label: "10%", note: "Sibling / Special", minSgpa: 0 },
  { pct: 25, label: "25%", note: "Min SGPA ~3.25", minSgpa: 3.25 },
  { pct: 50, label: "50%", note: "Min SGPA ~3.50", minSgpa: 3.5 },
  { pct: 75, label: "75%", note: "Min SGPA ~3.75", minSgpa: 3.75 },
  { pct: 100, label: "100%", note: "Golden / Full merit", minSgpa: 4.0 },
];

const SPLIT: [string, number][] = [
  ["Reg", 40],
  ["Mid", 30],
  ["Final", 30],
];

const STORAGE_KEY = "diusync-tuition";

interface StoredState {
  dept: number;
  pc: number;
  rc: number;
  rk: number;
  sf: number;
  ex: number;
  w: number;
}

const DEFAULT_STATE: StoredState = {
  dept: 0,
  pc: DEPTS[0].perCredit,
  rc: 15,
  rk: 0,
  sf: DEPTS[0].semesterFee,
  ex: 0,
  w: 0,
};

function parseDigits(val: string): number {
  const digits = val.replace(/[^0-9]/g, "");
  return digits === "" ? 0 : parseInt(digits, 10);
}

function fmt(n: number): string {
  return `\u09f3${Math.round(n).toLocaleString("en-IN")}`;
}

export default function TuitionCalculatorPage() {
  useTrackVisit();

  const [state, setState] = useState<StoredState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [sgpaInput, setSgpaInput] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const [mobileBarOff, setMobileBarOff] = useState(true);

  const summaryRef = useRef<HTMLElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastOn(false), 2200);
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const sv = JSON.parse(raw);
        if (sv && typeof sv.pc === "number") {
          setState((prev) => ({
            ...prev,
            ...sv,
            dept: Math.min(Math.max(0, Number(sv.dept) || 0), DEPTS.length - 1),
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state, hydrated]);

  useEffect(() => {
    const el = summaryRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        setMobileBarOff(entries[0].isIntersecting);
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const calc = useMemo(() => {
    const tuition = state.rc * state.pc;
    const wv = Math.round((tuition * state.w) / 100);
    const retake = state.rk * state.pc;
    const fees = state.sf + state.ex;
    const net = tuition - wv + retake + fees;
    return { tuition, wv, retake, fees, net };
  }, [state]);

  const segments = useMemo(() => {
    return [
      { label: "Tuition", value: calc.tuition - calc.wv, color: "#2563eb" },
      { label: "Retake", value: calc.retake, color: "#f59e0b" },
      { label: "Fixed fees", value: state.sf, color: "#64748b" },
      { label: "Extra fees", value: state.ex, color: "#14b8a6" },
    ].filter((s) => s.value > 0);
  }, [calc, state.sf, state.ex]);

  const installments = useMemo(() => {
    let acc = 0;
    return SPLIT.map(([label, pct], i) => {
      const val = i === SPLIT.length - 1 ? calc.net - acc : Math.round((calc.net * pct) / 100);
      acc += val;
      return { label, pct, val };
    });
  }, [calc.net]);

  const sgpaFeedback = useMemo(() => {
    const trimmed = sgpaInput.trim();
    if (!trimmed) {
      return {
        text: "Enter your SGPA to see the waiver you may qualify for.",
        eligible: 0,
      };
    }
    const v = parseFloat(trimmed.replace(",", "."));
    if (Number.isNaN(v)) {
      return {
        text: "Enter your SGPA to see the waiver you may qualify for.",
        eligible: 0,
      };
    }
    if (v < 0 || v > 4) {
      return {
        text: "SGPA must be between 0 and 4.00.",
        eligible: 0,
      };
    }
    let e = 0;
    WAIVERS.forEach((w) => {
      if (w.minSgpa && v >= w.minSgpa && w.pct !== 100) e = w.pct;
    });
    if (v >= 4) e = 100;
    return {
      text: e
        ? `With an SGPA of ${v.toFixed(2)} you may qualify for a ${e}% waiver.`
        : `An SGPA of ${v.toFixed(2)} is below the 3.25 minimum for a merit waiver.`,
      eligible: e,
    };
  }, [sgpaInput]);

  const handleDeptChange = (idx: number) => {
    const d = DEPTS[idx] || DEPTS[0];
    setState((prev) => ({
      ...prev,
      dept: idx,
      pc: d.perCredit,
      sf: d.semesterFee,
    }));
  };

  const handleNumericField = (field: "pc" | "rc" | "rk" | "sf" | "ex", max: number, raw: string) => {
    const v = Math.min(parseDigits(raw), max);
    setState((prev) => {
      let nextDept = prev.dept;
      const d = DEPTS[prev.dept] || DEPTS[0];
      if ((field === "pc" && v !== d.perCredit) || (field === "sf" && v !== d.semesterFee)) {
        nextDept = DEPTS.length - 1;
      }
      return { ...prev, [field]: v, dept: nextDept };
    });
  };

  const handleReset = () => {
    setState(DEFAULT_STATE);
    setSgpaInput("");
    showToast("Defaults restored");
  };

  const handleCopy = () => {
    const deptCode = DEPTS[state.dept]?.code || "DIU";
    const text =
      `DIU tuition estimate\n` +
      `${deptCode} · ${state.rc} regular${state.rk ? ` + ${state.rk} retake` : ""} credits\n` +
      `Regular tuition: ${fmt(calc.tuition)}` +
      (state.w ? `\nWaiver (${state.w}%): −${fmt(calc.wv)}` : "") +
      (state.rk ? `\nRetake: ${fmt(calc.retake)}` : "") +
      `\nSemester + lab fees: ${fmt(calc.fees)}` +
      `\nNet payable: ${fmt(calc.net)}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast("Summary copied"))
        .catch(() => showToast("Could not copy"));
    } else {
      showToast("Could not copy");
    }
  };

  return (
    <div className="tf-page w-full min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <main id="top">
        <div className="w">
          {/* Header */}
          <div className="tf-h">
            <div>
              <span className="tf-ey">
                <GraduationCap className="i" />
                DIU finance &amp; registration tool
              </span>
              <h1>
                Tuition fee &amp; <mark>waiver calculator</mark>
              </h1>
              <p className="tf-ld">
                Estimate your Daffodil International University semester tuition, merit or SGPA
                waiver savings, retake cost, and installment schedule before registration.
              </p>
            </div>
            <button type="button" className="tf-rs" onClick={handleReset}>
              <RotateCcw className="i" />
              Reset defaults
            </button>
          </div>

          {/* Main 2-column layout */}
          <div className="tf-lay">
            <div className="tf-fm">
              {/* Department & credits card */}
              <section className="tf-c">
                <div className="tf-ch">
                  <span className="tf-ic">
                    <Calculator className="i" />
                  </span>
                  <div>
                    <h2>Department &amp; credits</h2>
                    <p>Select your department or customize per-credit rates for your batch</p>
                  </div>
                </div>

                <div className="tf-g c2">
                  <div className="tf-q">
                    <label htmlFor="tdp">Department</label>
                    <div className="tf-sw">
                      <select
                        className="tf-sl"
                        id="tdp"
                        value={state.dept}
                        onChange={(e) => handleDeptChange(Number(e.target.value))}
                      >
                        {DEPTS.map((d, i) => (
                          <option key={d.code} value={i}>
                            {d.code} — {d.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="i" />
                    </div>
                  </div>
                  <div className="tf-q">
                    <label htmlFor="tpc">Per credit fee (BDT)</label>
                    <input
                      className="tf-in"
                      id="tpc"
                      inputMode="numeric"
                      autoComplete="off"
                      value={state.pc}
                      onChange={(e) => handleNumericField("pc", 99999, e.target.value)}
                      onFocus={(e) => e.target.select()}
                    />
                  </div>
                </div>

                <div className="tf-g c3">
                  <div className="tf-q">
                    <label htmlFor="trc">Regular credits</label>
                    <input
                      className="tf-in"
                      id="trc"
                      inputMode="numeric"
                      autoComplete="off"
                      value={state.rc}
                      onChange={(e) => handleNumericField("rc", 30, e.target.value)}
                      onFocus={(e) => e.target.select()}
                    />
                  </div>
                  <div className="tf-q">
                    <label htmlFor="trk">
                      Retake credits <span>(No waiver)</span>
                    </label>
                    <input
                      className="tf-in"
                      id="trk"
                      inputMode="numeric"
                      autoComplete="off"
                      value={state.rk}
                      onChange={(e) => handleNumericField("rk", 30, e.target.value)}
                      onFocus={(e) => e.target.select()}
                    />
                  </div>
                  <div className="tf-q">
                    <label htmlFor="tsf">Semester / fixed fee (BDT)</label>
                    <input
                      className="tf-in"
                      id="tsf"
                      inputMode="numeric"
                      autoComplete="off"
                      value={state.sf}
                      onChange={(e) => handleNumericField("sf", 999999, e.target.value)}
                      onFocus={(e) => e.target.select()}
                    />
                  </div>
                </div>

                <div className="tf-q">
                  <label htmlFor="tex">
                    Additional lab / exam / library fee <span>(Optional)</span>
                  </label>
                  <input
                    className="tf-in"
                    id="tex"
                    inputMode="numeric"
                    autoComplete="off"
                    value={state.ex}
                    onChange={(e) => handleNumericField("ex", 999999, e.target.value)}
                    onFocus={(e) => e.target.select()}
                  />
                </div>
              </section>

              {/* Tuition waiver / scholarship card */}
              <section className="tf-c">
                <div className="tf-ch">
                  <span className="tf-ic g">
                    <Percent className="i" />
                  </span>
                  <div>
                    <h2>Tuition waiver / scholarship</h2>
                    <p>
                      Waiver applies to regular tuition credits (fixed semester &amp; retake fees
                      excluded)
                    </p>
                  </div>
                </div>

                <div className="tf-wg">
                  {WAIVERS.map((w) => {
                    const active = state.w === w.pct;
                    return (
                      <button
                        key={w.pct}
                        type="button"
                        className="tf-w"
                        aria-pressed={active}
                        onClick={() => setState((prev) => ({ ...prev, w: w.pct }))}
                      >
                        <b>{w.label}</b>
                        <small>{w.note}</small>
                        <CheckCircle2 className="i" />
                      </button>
                    );
                  })}
                </div>

                <div className="tf-sg">
                  <label htmlFor="tsg">My SGPA</label>
                  <input
                    id="tsg"
                    inputMode="decimal"
                    placeholder="e.g. 3.62"
                    autoComplete="off"
                    value={sgpaInput}
                    onChange={(e) => setSgpaInput(e.target.value)}
                  />
                  <span>{sgpaFeedback.text}</span>
                  <button
                    type="button"
                    hidden={!sgpaFeedback.eligible}
                    onClick={() => {
                      setState((prev) => ({ ...prev, w: sgpaFeedback.eligible }));
                      showToast(`Waiver set to ${sgpaFeedback.eligible}%`);
                    }}
                  >
                    Apply
                  </button>
                </div>

                <div className="tf-nt">
                  <Info className="i" />
                  <span>
                    Per-credit rates vary slightly by admission batch and curriculum. You can edit
                    the <b>Per credit fee</b> and <b>Semester fee</b> above to match your exact
                    Student Portal ledger.
                  </span>
                </div>
              </section>
            </div>

            {/* Sticky Semester Summary Sidebar */}
            <aside className="tf-sm" ref={summaryRef} id="sm">
              <div className="tf-sh">
                <h2>
                  <Wallet className="i" />
                  Semester summary
                </h2>
                <span className="tf-cr">{state.rc + state.rk} credits</span>
              </div>

              <div className="tf-rw">
                <span>Regular tuition ({state.rc} cr)</span>
                <b>{fmt(calc.tuition)}</b>
              </div>

              <div className="tf-rw sv" hidden={!state.w}>
                <span>Waiver ({state.w}%)</span>
                <b>−{fmt(calc.wv)}</b>
              </div>

              <div className="tf-rw" hidden={!state.rk}>
                <span>Retake ({state.rk} cr, no waiver)</span>
                <b>{fmt(calc.retake)}</b>
              </div>

              <div className="tf-rw">
                <span>Semester + lab fees</span>
                <b>{fmt(calc.fees)}</b>
              </div>

              <div className="tf-bar">
                {segments.map((s) => (
                  <i
                    key={s.label}
                    style={{ flexGrow: s.value, background: s.color }}
                    title={s.label}
                  />
                ))}
              </div>

              <div className="tf-lg">
                {segments.map((s) => (
                  <span key={s.label}>
                    <i style={{ background: s.color }} />
                    {s.label} {calc.net ? Math.round((s.value / calc.net) * 100) : 0}%
                  </span>
                ))}
              </div>

              <div className="tf-np">
                <b>Net payable</b>
                <div>
                  <strong>{fmt(calc.net)}</strong>
                  <small>{calc.wv ? `You save ${fmt(calc.wv)}` : ""}</small>
                </div>
              </div>

              <div className="tf-is">
                <small>Estimated installment split</small>
                <div className="tf-ig">
                  {installments.map((ins) => (
                    <div key={ins.label}>
                      <small>
                        {ins.label} ({ins.pct}%)
                      </small>
                      <b>{fmt(ins.val)}</b>
                    </div>
                  ))}
                </div>
              </div>

              <div className="tf-ac">
                <button type="button" className="p" onClick={handleCopy}>
                  <Copy className="i" />
                  Copy summary
                </button>
                <Link href="/cgpa">
                  Check CGPA for waiver retention
                  <ArrowRight className="i" />
                </Link>
                <Link href="/grade-predictor">
                  Final marks target &amp; retake simulator
                  <ArrowRight className="i" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Mobile Floating Net Payable Bar */}
      <div className={`tf-mb ${mobileBarOff ? "off" : ""}`}>
        <div>
          <small>Net payable</small>
          <b>{fmt(calc.net)}</b>
        </div>
        <button
          type="button"
          onClick={() => summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
        >
          Breakdown
          <ChevronUp className="i" />
        </button>
      </div>

      {/* Toast */}
      <div className={`tf-ts ${toastOn ? "on" : ""}`} role="status" aria-live="polite">
        {toastMsg}
      </div>

      <SiteFooter />
    </div>
  );
}
