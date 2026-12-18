"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calculator,
  Percent,
  Wallet,
  Info,
  RotateCcw,
  ArrowRight,
  GraduationCap,
  CheckCircle2,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { useTrackVisit } from "@/lib/analytics";

interface DeptFeePreset {
  code: string;
  name: string;
  perCredit: number;
  semesterFee: number;
}

const DEPT_PRESETS: DeptFeePreset[] = [
  { code: "SWE", name: "Software Engineering", perCredit: 5000, semesterFee: 16500 },
  { code: "CSE", name: "Computer Science & Engineering", perCredit: 5200, semesterFee: 16500 },
  { code: "EEE", name: "Electrical & Electronic Engineering", perCredit: 4800, semesterFee: 16500 },
  { code: "BBA", name: "Business Administration", perCredit: 4600, semesterFee: 15500 },
  { code: "NFE", name: "Nutrition & Food Engineering", perCredit: 4200, semesterFee: 15500 },
  { code: "ENG", name: "English", perCredit: 3800, semesterFee: 14500 },
  { code: "CIS", name: "Computing & Information System", perCredit: 4700, semesterFee: 15500 },
  { code: "MCT", name: "Multimedia & Creative Technology", perCredit: 4800, semesterFee: 16500 },
  { code: "PHR", name: "Pharmacy", perCredit: 5300, semesterFee: 17500 },
  { code: "LLB", name: "Law", perCredit: 4200, semesterFee: 15000 },
  { code: "CE", name: "Civil Engineering", perCredit: 4500, semesterFee: 16500 },
  { code: "TE", name: "Textile Engineering", perCredit: 4300, semesterFee: 16500 },
  { code: "THM", name: "Tourism & Hospitality Management", perCredit: 4000, semesterFee: 15000 },
  { code: "JMC", name: "Journalism, Media & Communication", perCredit: 4000, semesterFee: 15000 },
  { code: "BPH", name: "Public Health", perCredit: 4000, semesterFee: 15000 },
  { code: "AGS", name: "Agricultural Science", perCredit: 3800, semesterFee: 15000 },
];

const WAIVER_OPTIONS = [
  { pct: 0, label: "No Waiver", note: "Standard tuition" },
  { pct: 10, label: "10%", note: "Sibling / Special" },
  { pct: 25, label: "25%", note: "Min SGPA ~3.25" },
  { pct: 50, label: "50%", note: "Min SGPA ~3.50" },
  { pct: 75, label: "75%", note: "Min SGPA ~3.75" },
  { pct: 100, label: "100%", note: "Golden / Full Merit" },
];

function formatBdt(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-BD")}`;
}

export default function TuitionCalculatorPage() {
  useTrackVisit();

  const [deptCode, setDeptCode] = useState("SWE");
  const [perCreditRate, setPerCreditRate] = useState(5000);
  const [semesterFee, setSemesterFee] = useState(16500);
  const [regularCredits, setRegularCredits] = useState(15);
  const [retakeCredits, setRetakeCredits] = useState(0);
  const [labFee, setLabFee] = useState(0);
  const [waiverPct, setWaiverPct] = useState(0);

  const handleSelectDept = (code: string) => {
    setDeptCode(code);
    const preset = DEPT_PRESETS.find((d) => d.code === code);
    if (preset) {
      setPerCreditRate(preset.perCredit);
      setSemesterFee(preset.semesterFee);
    }
  };

  const handleReset = () => {
    handleSelectDept("SWE");
    setRegularCredits(15);
    setRetakeCredits(0);
    setLabFee(0);
    setWaiverPct(0);
  };

  const breakdown = useMemo(() => {
    const regularTuition = Math.max(0, regularCredits) * Math.max(0, perCreditRate);
    const retakeTuition = Math.max(0, retakeCredits) * Math.max(0, perCreditRate);
    const waiverDiscount = (regularTuition * waiverPct) / 100;
    const netTuition = regularTuition - waiverDiscount + retakeTuition;
    const fixedFees = Math.max(0, semesterFee) + Math.max(0, labFee);
    const totalPayable = netTuition + fixedFees;

    // Standard 3-step semester installment guide (40% registration, 30% midterm, 30% final)
    const regInstallment = totalPayable * 0.4;
    const midInstallment = totalPayable * 0.3;
    const finalInstallment = totalPayable - Math.round(regInstallment) - Math.round(midInstallment);

    return {
      regularTuition,
      retakeTuition,
      waiverDiscount,
      netTuition,
      fixedFees,
      totalPayable,
      regInstallment,
      midInstallment,
      finalInstallment,
      totalCredits: regularCredits + retakeCredits,
    };
  }, [regularCredits, retakeCredits, perCreditRate, waiverPct, semesterFee, labFee]);

  const fieldCls =
    "w-full h-[46px] px-3.5 rounded-[12px] border border-[var(--fbd)] bg-[var(--fld)] text-[14.5px] font-medium text-[var(--fg)] focus:outline-none focus:border-[var(--fg)] transition-colors";
  const labelCls = "block text-[12.5px] font-semibold text-[var(--fg)] mb-1.5";

  return (
    <div className="min-h-screen w-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      <main className="w-full max-w-[1120px] mx-auto px-5 pt-8 pb-16 flex-1">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--bd)]">
          <div>
            <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[var(--mut)] uppercase tracking-wider">
              <GraduationCap className="w-4 h-4 text-[#1f9d55]" />
              DIU Finance & Registration Tool
            </span>
            <h1
              className="mt-2 text-[clamp(30px,5vw,48px)] font-extrabold tracking-[-0.045em] leading-[1.04]"
              style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
            >
              Tuition Fee & Waiver Calculator
            </h1>
            <p className="mt-2 text-[15px] text-[var(--mut)] max-w-[58ch]">
              Estimate your Daffodil International University semester tuition, merit or SGPA waiver savings, retake cost, and installment schedule before registration.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 h-[42px] px-4 rounded-[12px] border border-[var(--bd)] bg-[var(--card)] hover:border-[var(--mut)] text-[13.5px] font-semibold shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Defaults
          </button>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 mt-7 items-start">
          {/* Left: Inputs */}
          <div className="space-y-5">
            <section className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-center">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    className="text-[19px] font-extrabold tracking-[-0.03em]"
                    style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                  >
                    Department & Credits
                  </h2>
                  <p className="text-[13px] text-[var(--mut)]">
                    Select your department or customize per-credit rates for your batch
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Department</label>
                  <select
                    value={deptCode}
                    onChange={(e) => handleSelectDept(e.target.value)}
                    className={fieldCls}
                  >
                    {DEPT_PRESETS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Per Credit Fee (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={perCreditRate}
                    onChange={(e) => setPerCreditRate(Number(e.target.value) || 0)}
                    className={fieldCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Regular Credits</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={regularCredits}
                    onChange={(e) => setRegularCredits(Math.max(0, Number(e.target.value) || 0))}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Retake Credits <span className="text-[var(--mut)] font-normal">(No waiver)</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    step={0.5}
                    value={retakeCredits}
                    onChange={(e) => setRetakeCredits(Math.max(0, Number(e.target.value) || 0))}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Semester / Fixed Fee (BDT)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={semesterFee}
                    onChange={(e) => setSemesterFee(Math.max(0, Number(e.target.value) || 0))}
                    className={fieldCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Additional Lab / Exam / Library Fee <span className="text-[var(--mut)] font-normal">(Optional)</span>
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={labFee}
                  onChange={(e) => setLabFee(Math.max(0, Number(e.target.value) || 0))}
                  className={fieldCls}
                />
              </div>
            </section>

            {/* Waiver Section */}
            <section className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)] flex items-center justify-center">
                  <Percent className="w-5 h-5 text-[#1f9d55]" />
                </div>
                <div>
                  <h2
                    className="text-[19px] font-extrabold tracking-[-0.03em]"
                    style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                  >
                    Tuition Waiver / Scholarship
                  </h2>
                  <p className="text-[13px] text-[var(--mut)]">
                    Waiver applies to regular tuition credits (fixed semester & retake fees excluded)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {WAIVER_OPTIONS.map((w) => {
                  const active = waiverPct === w.pct;
                  return (
                    <button
                      key={w.pct}
                      type="button"
                      onClick={() => setWaiverPct(w.pct)}
                      className={`p-3 rounded-[14px] border text-left transition-all cursor-pointer ${
                        active
                          ? "border-[var(--fg)] bg-[var(--pri)] text-[var(--onpri)]"
                          : "border-[var(--bd)] bg-[var(--sub)] hover:border-[var(--mut)] text-[var(--fg)]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[16px] font-extrabold">{w.label}</span>
                        {active && <CheckCircle2 className="w-4 h-4" />}
                      </div>
                      <span
                        className={`block text-[11.5px] mt-0.5 ${
                          active ? "opacity-80" : "text-[var(--mut)]"
                        }`}
                      >
                        {w.note}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-start gap-2.5 p-3.5 rounded-[14px] bg-[var(--sub)] border border-[var(--bd)] text-[12.5px] text-[var(--mut)]">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--fg)]" />
                <span>
                  Per-credit rates vary slightly by admission batch &amp; curriculum. You can edit the{" "}
                  <strong className="text-[var(--fg)]">Per Credit Fee</strong> and{" "}
                  <strong className="text-[var(--fg)]">Semester Fee</strong> above to match your exact Student Portal ledger.
                </span>
              </div>
            </section>
          </div>

          {/* Right: Summary & Installments */}
          <aside className="space-y-4 lg:sticky lg:top-20">
            <section className="rounded-[22px] border border-[var(--bd)] bg-[var(--card)] p-5 sm:p-6">
              <div className="flex items-center justify-between pb-4 border-b border-[var(--bd)]">
                <div className="flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-[#1f9d55]" />
                  <h2
                    className="text-[18px] font-extrabold tracking-[-0.03em]"
                    style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                  >
                    Semester Summary
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[var(--sub)] border border-[var(--bd)] text-[12px] font-bold">
                  {breakdown.totalCredits} Credits
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-[14px]">
                <div className="flex justify-between">
                  <span className="text-[var(--mut)]">Regular Tuition ({regularCredits} cr)</span>
                  <span className="font-semibold">{formatBdt(breakdown.regularTuition)}</span>
                </div>
                {waiverPct > 0 && (
                  <div className="flex justify-between text-[#1f9d55]">
                    <span>Waiver Discount ({waiverPct}%)</span>
                    <span className="font-bold">-{formatBdt(breakdown.waiverDiscount)}</span>
                  </div>
                )}
                {retakeCredits > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[var(--mut)]">Retake Tuition ({retakeCredits} cr)</span>
                    <span className="font-semibold">{formatBdt(breakdown.retakeTuition)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[var(--mut)]">Semester + Lab Fees</span>
                  <span className="font-semibold">{formatBdt(breakdown.fixedFees)}</span>
                </div>

                <div className="pt-3 mt-3 border-t border-[var(--bd)] flex items-baseline justify-between">
                  <span className="text-[15px] font-bold">Net Payable</span>
                  <span
                    className="text-[32px] font-extrabold tracking-[-0.04em]"
                    style={{ fontFamily: '"Bricolage Grotesque", Geist, sans-serif' }}
                  >
                    {formatBdt(breakdown.totalPayable)}
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--bd)] space-y-2.5">
                <h3 className="text-[12.5px] font-bold uppercase tracking-wider text-[var(--mut)]">
                  Estimated Installment Split
                </h3>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)]">
                    <span className="block text-[11px] text-[var(--mut)]">Reg (40%)</span>
                    <strong className="text-[13.5px] font-bold mt-0.5 block">
                      {formatBdt(breakdown.regInstallment)}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)]">
                    <span className="block text-[11px] text-[var(--mut)]">Mid (30%)</span>
                    <strong className="text-[13.5px] font-bold mt-0.5 block">
                      {formatBdt(breakdown.midInstallment)}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)]">
                    <span className="block text-[11px] text-[var(--mut)]">Final (30%)</span>
                    <strong className="text-[13.5px] font-bold mt-0.5 block">
                      {formatBdt(breakdown.finalInstallment)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                <Link
                  href="/cgpa"
                  className="inline-flex items-center justify-between h-[42px] px-4 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)] hover:border-[var(--mut)] text-[13.5px] font-semibold"
                >
                  <span>Check CGPA for Waiver Retention</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/grade-predictor"
                  className="inline-flex items-center justify-between h-[42px] px-4 rounded-[12px] bg-[var(--sub)] border border-[var(--bd)] hover:border-[var(--mut)] text-[13.5px] font-semibold"
                >
                  <span>Final Marks Target & Retake Simulator</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </section>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
