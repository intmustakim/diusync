"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { db } from "@/lib/firebase";
import { ref, onValue, push, set } from "firebase/database";
import { fetchDbRest } from "@/lib/db";
import { SiteFooter } from "@/components/SiteFooter";
import "./blood-donors.css";

interface Donor {
  id: string;
  name: string;
  bloodGroup: string;
  phone: string;
  department: string;
  batch: string;
  lastDonationDate: string;
  timestamp: string;
  source?: "campus" | "bloodpartner";
  area?: string;
  district?: string;
  university?: string;
  isAvailableOverride?: boolean;
  isMemberVerified?: boolean;
  totalDonations?: number;
  lastActive?: string;
}

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const COMPAT: Record<string, readonly string[]> = {
  "A+": ["A+", "A-", "O+", "O-"],
  "A-": ["A-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "AB+": BLOOD_GROUPS,
  "AB-": ["A-", "B-", "AB-", "O-"],
  "O+": ["O+", "O-"],
  "O-": ["O-"],
};

const QUICK_AREAS = ["Mirpur", "Uttara", "Dhanmondi", "Ashulia", "Savar"];
const COOLDOWN_DAYS = 90;
const PAGE_SIZE = 24;

type DonorSourceFilter = "all" | "campus" | "bloodpartner";
type ModalMode = null | "register" | "request";

// Fallback campus donors if database is empty/unreachable
const DEFAULT_DONORS: Donor[] = [
  {
    id: "sample-1",
    name: "Md. Junaid Hasan",
    bloodGroup: "O+",
    phone: "01552374809",
    department: "SWE",
    batch: "48",
    lastDonationDate: "",
    timestamp: "2026-01-01T00:00:00.000Z",
    source: "campus",
  },
  {
    id: "sample-2",
    name: "Shadman Shakib",
    bloodGroup: "AB-",
    phone: "01301688069",
    department: "SWE",
    batch: "48",
    lastDonationDate: "2026-08-24",
    timestamp: "2026-01-02T00:00:00.000Z",
    source: "campus",
  },
  {
    id: "sample-3",
    name: "Abdullah Tashfiq",
    bloodGroup: "A+",
    phone: "01973277826",
    department: "EEE",
    batch: "20",
    lastDonationDate: "2026-09-03",
    timestamp: "2026-01-03T00:00:00.000Z",
    source: "campus",
  },
];

type IconName =
  | "heart"
  | "search"
  | "pl2b"
  | "pn2b"
  | "ph2b"
  | "ex2b"
  | "ca2b"
  | "cap"
  | "sh2b"
  | "x2b"
  | "ck2b"
  | "us2b"
  | "dr2b"
  | "ar2b";

function BdIcon({ name }: { name: IconName }) {
  switch (name) {
    case "heart":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      );
    case "pl2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "pn2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );
    case "ph2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
        </svg>
      );
    case "ex2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        </svg>
      );
    case "ca2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "cap":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5" />
        </svg>
      );
    case "sh2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M20 13c0 5-3.5 7.5-7.7 8.9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4" />
        </svg>
      );
    case "x2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      );
    case "ck2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
    case "us2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
    case "dr2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M12 22a7 7 0 0 0 7-7c0-5-7-13-7-13S5 10 5 15a7 7 0 0 0 7 7z" />
        </svg>
      );
    case "ar2b":
      return (
        <svg viewBox="0 0 24 24" className="i" aria-hidden="true">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      );
  }
}

function getDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

function formatBdPhone(raw: string): string {
  const digits = getDigits(raw);
  if (digits.length === 13 && digits.startsWith("8801")) {
    return digits.slice(2);
  }
  const stripped = raw.trim().replace(/^\+?88(?=01\d{9}$)/, "");
  return stripped || raw.trim();
}

function isValidBdMobile(raw: string): boolean {
  const d = getDigits(raw);
  return (d.length === 11 && d.startsWith("01")) || (d.length === 13 && d.startsWith("8801"));
}

function getCooldownDaysLeft(donor: Donor): number {
  if (donor.source === "bloodpartner") {
    return donor.isAvailableOverride ? 0 : 999;
  }
  if (!donor.lastDonationDate) return 0;
  const parsed = new Date(`${donor.lastDonationDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - parsed.getTime()) / 86400000);
  return Math.max(0, COOLDOWN_DAYS - diffDays);
}

export default function BloodDonorsPage() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [bpDonors, setBpDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [bpLoading, setBpLoading] = useState(true);

  const [filterGroup, setFilterGroup] = useState("");
  const [includeCompat, setIncludeCompat] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<DonorSourceFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);

  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [modalDone, setModalDone] = useState(false);

  // Toast message
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Register donor state
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regLastDate, setRegLastDate] = useState("");
  const [regBloodGroup, setRegBloodGroup] = useState("");
  const [regArea, setRegArea] = useState("");
  const [regConsent, setRegConsent] = useState(false);
  const [regDepartment, setRegDepartment] = useState("SWE");
  const [regBatch, setRegBatch] = useState("");
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  // Emergency blood request state
  const [reqBloodGroup, setReqBloodGroup] = useState("");
  const [reqPatientName, setReqPatientName] = useState("");
  const [reqHospital, setReqHospital] = useState("");
  const [reqPhone, setReqPhone] = useState("");
  const [reqNeedBy, setReqNeedBy] = useState("");
  const [reqUnits, setReqUnits] = useState("1");
  const [reqMessage, setReqMessage] = useState("");
  const [reqErrors, setReqErrors] = useState<Record<string, string>>({});
  const [isSubmittingReq, setIsSubmittingReq] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Load Firebase campus donors
  useEffect(() => {
    let isActive = true;
    let settledViaSdk = false;

    const mapDonors = (data: Record<string, Record<string, unknown>> | null): Donor[] => {
      if (!data) return DEFAULT_DONORS;
      const list: Donor[] = Object.keys(data)
        .map((key) => {
          const item = data[key] ?? {};
          return {
            id: key,
            name: String(item.name ?? "").trim() || "Campus Donor",
            bloodGroup: String(item.bloodGroup ?? "").trim().toUpperCase(),
            phone: formatBdPhone(String(item.phone ?? "").trim()),
            department: String(item.department ?? "").trim(),
            batch: String(item.batch ?? "").trim(),
            area: String(item.area ?? "").trim(),
            lastDonationDate: String(item.lastDonationDate ?? "").trim(),
            timestamp: String(item.timestamp ?? ""),
            source: "campus" as const,
          };
        })
        .filter((d) => d.bloodGroup && d.phone)
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        );
      return list.length > 0 ? list : DEFAULT_DONORS;
    };

    const tryRestFallback = async () => {
      try {
        const restVal = await fetchDbRest<Record<string, Record<string, unknown>>>(
          "blood_donors",
          5000,
        );
        if (!isActive || settledViaSdk) return;
        setDonors(mapDonors(restVal));
      } catch (err) {
        if (!isActive || settledViaSdk) return;
        console.warn("Blood donors REST fallback failed:", err);
        setDonors(DEFAULT_DONORS);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    const fallbackTimer = setTimeout(() => {
      if (!settledViaSdk) void tryRestFallback();
    }, 2800);

    const donorsRef = ref(db, "blood_donors");
    const unsubscribe = onValue(
      donorsRef,
      (snapshot) => {
        if (!isActive) return;
        settledViaSdk = true;
        clearTimeout(fallbackTimer);
        setDonors(
          mapDonors(
            snapshot.exists()
              ? (snapshot.val() as Record<string, Record<string, unknown>>)
              : null,
          ),
        );
        setLoading(false);
      },
      (error) => {
        if (!isActive) return;
        clearTimeout(fallbackTimer);
        console.warn("Blood donors listener error, trying REST fallback:", error);
        void tryRestFallback();
      },
    );

    return () => {
      isActive = false;
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  // Load BloodPartner live donors
  useEffect(() => {
    let isActive = true;
    const loadBloodPartnerDonors = async () => {
      try {
        const res = await fetch("/api/bloodpartner-donors", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as {
          donors?: Array<{
            id: string;
            name: string;
            bloodGroup: string;
            area?: string;
            district?: string;
            isAvailable?: boolean;
            isMemberVerified?: boolean;
            totalDonations?: number;
            lastActive?: string;
            university?: string;
          }>;
        };
        if (!isActive || !Array.isArray(json?.donors)) return;
        const mapped: Donor[] = json.donors.map((d) => ({
          id: d.id,
          name: d.name,
          bloodGroup: d.bloodGroup,
          phone: "",
          department: "",
          batch: "",
          lastDonationDate: "",
          timestamp: "",
          source: "bloodpartner",
          area: d.area || "",
          district: d.district || "",
          university: d.university || "",
          isAvailableOverride: Boolean(d.isAvailable),
          isMemberVerified: Boolean(d.isMemberVerified),
          totalDonations: d.totalDonations ?? 0,
          lastActive: d.lastActive || "",
        }));
        setBpDonors(mapped);
      } catch (err) {
        console.warn("BloodPartner donors fetch failed:", err);
      } finally {
        if (isActive) setBpLoading(false);
      }
    };

    void loadBloodPartnerDonors();
    return () => {
      isActive = false;
    };
  }, []);

  // Modal Escape key & scroll lock
  useEffect(() => {
    if (!modalMode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalMode(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [modalMode]);

  const campusDonors = useMemo<Donor[]>(() => {
    const base = donors.length === 0 && !loading ? DEFAULT_DONORS : donors;
    return base.map((d) => ({ ...d, source: "campus" as const }));
  }, [donors, loading]);

  const allMergedDonors = useMemo<Donor[]>(
    () => [...campusDonors, ...bpDonors],
    [campusDonors, bpDonors],
  );

  const sourcePool = useMemo<Donor[]>(() => {
    if (sourceFilter === "campus") return campusDonors;
    if (sourceFilter === "bloodpartner") return bpDonors;
    return allMergedDonors;
  }, [allMergedDonors, campusDonors, bpDonors, sourceFilter]);

  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of sourcePool) {
      counts[d.bloodGroup] = (counts[d.bloodGroup] || 0) + 1;
    }
    return counts;
  }, [sourcePool]);

  const filteredDonors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const allowedGroups = filterGroup
      ? includeCompat
        ? (COMPAT[filterGroup] ?? [filterGroup])
        : [filterGroup]
      : null;

    return sourcePool
      .filter((d) => {
        if (allowedGroups && !allowedGroups.includes(d.bloodGroup)) return false;
        if (q) {
          const hay =
            `${d.name} ${d.department} ${d.batch} ${d.area ?? ""} ${d.district ?? ""} ${d.university ?? ""} ${d.bloodGroup}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => getCooldownDaysLeft(a) - getCooldownDaysLeft(b));
  }, [sourcePool, filterGroup, includeCompat, searchQuery]);

  const visibleDonors = useMemo(
    () => filteredDonors.slice(0, shown),
    [filteredDonors, shown],
  );
  const remaining = Math.max(0, filteredDonors.length - visibleDonors.length);
  const initialLoading = loading && bpLoading;

  const openRegisterModal = () => {
    setRegName("");
    setRegPhone("");
    setRegLastDate("");
    setRegBloodGroup("");
    setRegArea("");
    setRegConsent(false);
    setRegDepartment("SWE");
    setRegBatch("");
    setRegErrors({});
    setModalDone(false);
    setModalMode("register");
  };

  const openRequestModal = () => {
    setReqBloodGroup("");
    setReqPatientName("");
    setReqHospital("");
    setReqPhone("");
    setReqNeedBy("");
    setReqUnits("1");
    setReqMessage("");
    setReqErrors({});
    setModalDone(false);
    setModalMode("request");
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (regName.trim().length < 2) errs.name = "Enter your full name.";
    if (!isValidBdMobile(regPhone)) {
      errs.phone = "Enter an 11-digit mobile number starting with 01.";
    }
    if (!regBloodGroup) errs.bg = "Choose your blood group.";
    if (regArea.trim().length < 3) errs.area = "Enter your area.";
    if (!regConsent) errs.consent = "Please accept the clinical pre-screening consent.";

    setRegErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmittingReg(true);
    try {
      const donorsRef = ref(db, "blood_donors");
      const newDonorRef = push(donorsRef);
      await set(newDonorRef, {
        name: regName.trim(),
        phone: formatBdPhone(regPhone),
        bloodGroup: regBloodGroup,
        area: regArea.trim(),
        department: regDepartment.trim() || "DIU",
        batch: regBatch.trim(),
        lastDonationDate: regLastDate.trim(),
        timestamp: new Date().toISOString(),
      });
      setModalDone(true);
    } catch (err) {
      console.error(err);
      showToast("Could not save donor details. Try again.");
    } finally {
      setIsSubmittingReg(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!reqBloodGroup) errs.bg = "Choose the blood group needed.";
    if (reqPatientName.trim().length < 2) errs.patient = "Enter patient name or details.";
    if (reqHospital.trim().length < 3) errs.hospital = "Enter the hospital or location.";
    if (!isValidBdMobile(reqPhone)) {
      errs.phone = "Enter an 11-digit mobile number starting with 01.";
    }

    setReqErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmittingReq(true);
    try {
      const reqRef = ref(db, "blood_requests");
      const newReqRef = push(reqRef);
      await set(newReqRef, {
        patientName: reqPatientName.trim(),
        bloodGroup: reqBloodGroup,
        hospital: reqHospital.trim(),
        phone: reqPhone.trim(),
        bagsNeeded: reqUnits.trim() || "1",
        needBy: reqNeedBy.trim(),
        message: reqMessage.trim(),
        urgency: "Immediate",
        timestamp: new Date().toISOString(),
      });
      setModalDone(true);
    } catch (err) {
      console.error(err);
      showToast("Could not send the request. Try again.");
    } finally {
      setIsSubmittingReq(false);
    }
  };

  return (
    <>
      <main id="top" className="bd-page">
        <div className="w">
          <div className="dx-h">
            <div>
              <span className="dx-ey">
                <BdIcon name="heart" />
                Emergency network
              </span>
              <h1>
                Blood donors <mark>directory</mark>
              </h1>
              <p className="dx-ld">
                Find student blood donors on campus or register yourself to help save lives.
              </p>
            </div>
            <div className="dx-ac">
              <button type="button" className="dx-b" onClick={openRequestModal}>
                রক্তের আবেদন
              </button>
              <button type="button" className="dx-b p" onClick={openRegisterModal}>
                <BdIcon name="pl2b" />
                Register as donor
              </button>
            </div>
          </div>

          <div className="dx-ct">
            <label className="dx-sf">
              <BdIcon name="search" />
              <input
                type="search"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShown(PAGE_SIZE);
                }}
                placeholder="Search by name, department, area or university"
                aria-label="Search donors"
              />
            </label>
          </div>

          <div className="dx-gc" role="group" aria-label="Blood group">
            <button
              type="button"
              aria-pressed={filterGroup === ""}
              onClick={() => {
                setFilterGroup("");
                setIncludeCompat(false);
                setShown(PAGE_SIZE);
              }}
            >
              All
            </button>
            {BLOOD_GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={filterGroup === g}
                onClick={() => {
                  setFilterGroup(g);
                  setShown(PAGE_SIZE);
                }}
              >
                {g}
                <em>{groupCounts[g] || 0}</em>
              </button>
            ))}
            {filterGroup && (
              <label className="dx-cp">
                <input
                  type="checkbox"
                  checked={includeCompat}
                  onChange={(e) => {
                    setIncludeCompat(e.target.checked);
                    setShown(PAGE_SIZE);
                  }}
                />
                <i />
                Include compatible
              </label>
            )}
          </div>

          <div className="dx-tb">
            <div className="dx-tg" role="group" aria-label="Source">
              <button
                type="button"
                aria-pressed={sourceFilter === "all"}
                onClick={() => {
                  setSourceFilter("all");
                  setShown(PAGE_SIZE);
                }}
              >
                All<em>{allMergedDonors.length}</em>
              </button>
              <button
                type="button"
                aria-pressed={sourceFilter === "campus"}
                onClick={() => {
                  setSourceFilter("campus");
                  setShown(PAGE_SIZE);
                }}
              >
                DIU campus<em>{campusDonors.length}</em>
              </button>
              <button
                type="button"
                aria-pressed={sourceFilter === "bloodpartner"}
                onClick={() => {
                  setSourceFilter("bloodpartner");
                  setShown(PAGE_SIZE);
                }}
              >
                BloodPartner<em>{bpLoading ? "…" : bpDonors.length}</em>
              </button>
            </div>
            <span className="dx-n">
              {initialLoading ? (
                "Loading donors…"
              ) : (
                <>
                  <b>{filteredDonors.length}</b> donor
                  {filteredDonors.length === 1 ? "" : "s"}
                </>
              )}
            </span>
          </div>

          <div className="dx-gr">
            {initialLoading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="dx-c dx-skel" aria-hidden="true">
                  <div className="dx-t">
                    <div className="dx-skel-box" style={{ width: 56, height: 56, borderRadius: 17 }} />
                    <div className="dx-i">
                      <div className="dx-skel-box" style={{ width: "65%", height: 18 }} />
                      <div
                        className="dx-skel-box"
                        style={{ width: "45%", height: 14, marginTop: 8 }}
                      />
                    </div>
                  </div>
                  <div className="dx-skel-box" style={{ width: "100%", height: 50, borderRadius: 14 }} />
                </div>
              ))
            ) : visibleDonors.length === 0 ? (
              <div className="dx-em">
                <b>No donors found</b>
                {filterGroup
                  ? "Try including compatible groups or clearing the filters."
                  : "Try a different search."}
              </div>
            ) : (
              visibleDonors.map((d) => {
                const isCampus = d.source === "campus";
                const daysLeft = getCooldownDaysLeft(d);
                const statusBadge =
                  daysLeft === 0 ? (
                    <span className="dx-s">Available</span>
                  ) : isCampus ? (
                    <span className="dx-s cd">Available in {daysLeft}d</span>
                  ) : (
                    <span className="dx-s cd">Unavailable</span>
                  );

                const campusLabel = `${d.department || "DIU"}${d.batch ? ` (Batch ${d.batch})` : ""}`;
                const subtitle = isCampus
                  ? campusLabel
                  : d.area || d.district || "Bangladesh";

                return (
                  <article key={d.id} className="dx-c">
                    <div className="dx-t">
                      <span className="dx-g">{d.bloodGroup}</span>
                      <div className="dx-i">
                        <b>{d.name}</b>
                        <small>
                          <BdIcon name="pn2b" />
                          {subtitle}
                        </small>
                      </div>
                      {statusBadge}
                    </div>

                    {isCampus && d.area && (
                      <div className="dx-m">
                        <BdIcon name="pn2b" />
                        <span>{d.area}</span>
                      </div>
                    )}

                    {d.lastDonationDate ? (
                      <div className="dx-m">
                        <BdIcon name="ca2b" />
                        Last donated: <b>{d.lastDonationDate}</b>
                      </div>
                    ) : !isCampus && d.university ? (
                      <div className="dx-m">
                        <BdIcon name="cap" />
                        <span>{d.university}</span>
                      </div>
                    ) : !isCampus && d.lastActive ? (
                      <div className="dx-m">
                        <BdIcon name="ca2b" />
                        Active: <b>{d.lastActive}</b>
                      </div>
                    ) : null}

                    {isCampus ? (
                      <a className="dx-ct2 ph" href={`tel:${formatBdPhone(d.phone)}`}>
                        <BdIcon name="ph2b" />
                        {formatBdPhone(d.phone)}
                      </a>
                    ) : (
                      <a
                        className="dx-ct2"
                        href="https://bloodpartner.com/find-donors?view=list"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <BdIcon name="ex2b" />
                        Contact via BloodPartner
                      </a>
                    )}
                  </article>
                );
              })
            )}
          </div>

          {!initialLoading && remaining > 0 && (
            <div className="dx-mr">
              <button
                type="button"
                className="dx-b"
                onClick={() => setShown((prev) => prev + PAGE_SIZE)}
              >
                Show {Math.min(PAGE_SIZE, remaining)} more ({remaining} left)
              </button>
            </div>
          )}

          <div className="dx-nt">
            <BdIcon name="sh2b" />
            <span>
              Donors choose to share their details. Please contact respectfully and only when blood
              is genuinely needed. A donor can give blood again about every 90 days, so cooldown
              donors are shown separately.
            </span>
          </div>
        </div>

        <div
          className={`msc${modalMode ? " on" : ""}`}
          onClick={() => setModalMode(null)}
          aria-hidden={!modalMode}
        />

        <div
          className={`mo${modalMode ? " on" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="dx-modal-title"
          aria-hidden={!modalMode}
        >
          {modalMode === "register" &&
            (modalDone ? (
              <div className="dn">
                <div className="ck">
                  <BdIcon name="ck2b" />
                </div>
                <h2 id="dx-modal-title">Welcome aboard</h2>
                <p>
                  Your donor profile has been saved and will appear right away in DIUSync&apos;s
                  emergency blood donor directory.
                </p>
                <button
                  type="button"
                  className="dx-b k"
                  onClick={() => setModalMode(null)}
                >
                  Done
                </button>
              </div>
            ) : (
              <div>
                <div className="top">
                  <div>
                    <h2 id="dx-modal-title">Join as a donor</h2>
                    <p>
                      Add your details to appear in DIUSync&apos;s emergency campus blood donor
                      directory.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="x"
                    aria-label="Close"
                    onClick={() => setModalMode(null)}
                  >
                    <BdIcon name="x2b" />
                  </button>
                </div>

                <form onSubmit={handleRegisterSubmit} noValidate>
                  <div className="fg">
                    <label htmlFor="rn">
                      <span>
                        Full name <b>*</b>
                      </span>
                    </label>
                    <div className="iw">
                      <BdIcon name="us2b" />
                      <input
                        id="rn"
                        className="in"
                        type="text"
                        placeholder="e.g. Abir Islam"
                        autoComplete="off"
                        value={regName}
                        aria-invalid={Boolean(regErrors.name)}
                        onChange={(e) => {
                          setRegName(e.target.value);
                          setRegErrors((prev) => ({ ...prev, name: "" }));
                        }}
                      />
                    </div>
                    {regErrors.name && <p className="er">{regErrors.name}</p>}
                  </div>

                  <div className="g2">
                    <div className="fg">
                      <label htmlFor="rp">
                        <span>
                          Mobile number <b>*</b>
                        </span>
                        <span className="bd-enc">
                          <BdIcon name="sh2b" />
                          Direct call
                        </span>
                      </label>
                      <div className="iw">
                        <BdIcon name="ph2b" />
                        <input
                          id="rp"
                          className="in"
                          type="tel"
                          placeholder="017XXXXXXXX"
                          autoComplete="off"
                          value={regPhone}
                          aria-invalid={Boolean(regErrors.phone)}
                          onChange={(e) => {
                            setRegPhone(e.target.value);
                            setRegErrors((prev) => ({ ...prev, phone: "" }));
                          }}
                        />
                      </div>
                      {regErrors.phone && <p className="er">{regErrors.phone}</p>}
                    </div>

                    <div className="fg">
                      <label htmlFor="rld">
                        <span>Last donation date</span>
                      </label>
                      <div className="iw">
                        <BdIcon name="ca2b" />
                        <input
                          id="rld"
                          className="in"
                          type="date"
                          value={regLastDate}
                          onChange={(e) => setRegLastDate(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="fg">
                    <label>
                      <span>
                        Blood group <b>*</b>
                      </span>
                    </label>
                    <div className={`bg${regErrors.bg ? " bad" : ""}`}>
                      {BLOOD_GROUPS.map((g) => (
                        <button
                          key={g}
                          type="button"
                          aria-pressed={regBloodGroup === g}
                          onClick={() => {
                            setRegBloodGroup(g);
                            setRegErrors((prev) => ({ ...prev, bg: "" }));
                          }}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                    {regErrors.bg && <p className="er">{regErrors.bg}</p>}
                  </div>

                  <div className="fg">
                    <label htmlFor="ra">
                      <span>
                        Primary living / donation area <b>*</b>
                      </span>
                    </label>
                    <div className="iw">
                      <BdIcon name="pn2b" />
                      <input
                        id="ra"
                        className="in"
                        type="text"
                        placeholder="e.g. Dhanmondi, Mirpur 10, Uttara, Savar"
                        autoComplete="off"
                        value={regArea}
                        aria-invalid={Boolean(regErrors.area)}
                        onChange={(e) => {
                          setRegArea(e.target.value);
                          setRegErrors((prev) => ({ ...prev, area: "" }));
                        }}
                      />
                    </div>
                    <div className="qk">
                      {QUICK_AREAS.map((area) => (
                        <button
                          key={area}
                          type="button"
                          onClick={() => {
                            setRegArea(area);
                            setRegErrors((prev) => ({ ...prev, area: "" }));
                          }}
                        >
                          {area}
                        </button>
                      ))}
                    </div>
                    <p className="hn">
                      Privacy first: only general neighbourhood area is displayed alongside your
                      department.
                    </p>
                    {regErrors.area && <p className="er">{regErrors.area}</p>}
                  </div>

                  <label className="cs">
                    <input
                      type="checkbox"
                      className="cb"
                      checked={regConsent}
                      onChange={(e) => {
                        setRegConsent(e.target.checked);
                        setRegErrors((prev) => ({ ...prev, consent: "" }));
                      }}
                    />
                    <div>
                      <b>Clinical pre-screening consent</b>
                      <small>
                        I understand the statutory donor requirements (age 18–60, weight ≥ 45 kg,
                        afebrile). Mandatory laboratory screening for transfusion-transmitted
                        infections (TTI) and final clinical clearance will be certified on-site by
                        medical staff at the collection facility.
                      </small>
                    </div>
                  </label>
                  {regErrors.consent && <p className="er">{regErrors.consent}</p>}

                  <hr />
                  <div className="sec">
                    <BdIcon name="cap" />
                    Campus &amp; academic affiliation (optional)
                  </div>
                  <div className="g2">
                    <div className="fg">
                      <label htmlFor="rdp">Department / program</label>
                      <input
                        id="rdp"
                        className="in n"
                        placeholder="e.g. SWE, CSE, EEE"
                        value={regDepartment}
                        onChange={(e) => setRegDepartment(e.target.value)}
                      />
                    </div>
                    <div className="fg">
                      <label htmlFor="rbt">Batch</label>
                      <input
                        id="rbt"
                        className="in n"
                        placeholder="e.g. 48"
                        value={regBatch}
                        onChange={(e) => setRegBatch(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="pv">
                    <BdIcon name="sh2b" />
                    <span>
                      Your details appear in <b>DIUSync&apos;s campus blood donor directory</b> so
                      students in medical emergencies can call you directly. Cooldown status (90
                      days) updates automatically from your last donation date.
                    </span>
                  </div>

                  <button
                    className="dx-b p w"
                    type="submit"
                    disabled={isSubmittingReg}
                    style={{ marginTop: 20 }}
                  >
                    {isSubmittingReg ? "Saving donor..." : "Join as active donor"}
                    <BdIcon name="ar2b" />
                  </button>
                </form>
              </div>
            ))}

          {modalMode === "request" &&
            (modalDone ? (
              <div className="dn">
                <div className="ck">
                  <BdIcon name="ck2b" />
                </div>
                <h2 id="dx-modal-title">Request sent</h2>
                <p>
                  We have posted your emergency blood request to the campus network. For critical
                  cases also contact the hospital blood bank directly.
                </p>
                <button
                  type="button"
                  className="dx-b k"
                  onClick={() => setModalMode(null)}
                >
                  Close
                </button>
              </div>
            ) : (
              <div>
                <div className="top">
                  <div>
                    <h2 id="dx-modal-title">রক্তের আবেদন</h2>
                    <p>Request blood. We pass your request to matching donors on campus.</p>
                  </div>
                  <button
                    type="button"
                    className="x"
                    aria-label="Close"
                    onClick={() => setModalMode(null)}
                  >
                    <BdIcon name="x2b" />
                  </button>
                </div>

                <form onSubmit={handleRequestSubmit} noValidate>
                  <div className="fg">
                    <label>
                      <span>
                        Blood group needed <b>*</b>
                      </span>
                    </label>
                    <div className={`bg${reqErrors.bg ? " bad" : ""}`}>
                      {BLOOD_GROUPS.map((g) => (
                        <button
                          key={g}
                          type="button"
                          aria-pressed={reqBloodGroup === g}
                          onClick={() => {
                            setReqBloodGroup(g);
                            setReqErrors((prev) => ({ ...prev, bg: "" }));
                          }}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                    {reqErrors.bg && <p className="er">{reqErrors.bg}</p>}
                    {reqBloodGroup && (
                      <div>
                        <p className="hn" style={{ marginTop: 12 }}>
                          Compatible donors for <b>{reqBloodGroup}</b>:
                        </p>
                        <div className="cp">
                          {(COMPAT[reqBloodGroup] ?? [reqBloodGroup]).map((c) => (
                            <span key={c}>{c}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="fg">
                    <label htmlFor="qpt">
                      <span>
                        Patient name / details <b>*</b>
                      </span>
                    </label>
                    <div className="iw">
                      <BdIcon name="us2b" />
                      <input
                        id="qpt"
                        className="in"
                        type="text"
                        placeholder="e.g. Md. Karim (Surgery patient)"
                        autoComplete="off"
                        value={reqPatientName}
                        aria-invalid={Boolean(reqErrors.patient)}
                        onChange={(e) => {
                          setReqPatientName(e.target.value);
                          setReqErrors((prev) => ({ ...prev, patient: "" }));
                        }}
                      />
                    </div>
                    {reqErrors.patient && <p className="er">{reqErrors.patient}</p>}
                  </div>

                  <div className="fg">
                    <label htmlFor="qh">
                      <span>
                        Hospital / location <b>*</b>
                      </span>
                    </label>
                    <div className="iw">
                      <BdIcon name="pn2b" />
                      <input
                        id="qh"
                        className="in"
                        type="text"
                        placeholder="e.g. Enam Medical College, Savar"
                        autoComplete="off"
                        value={reqHospital}
                        aria-invalid={Boolean(reqErrors.hospital)}
                        onChange={(e) => {
                          setReqHospital(e.target.value);
                          setReqErrors((prev) => ({ ...prev, hospital: "" }));
                        }}
                      />
                    </div>
                    {reqErrors.hospital && <p className="er">{reqErrors.hospital}</p>}
                  </div>

                  <div className="g2">
                    <div className="fg">
                      <label htmlFor="qp">
                        <span>
                          Contact number <b>*</b>
                        </span>
                      </label>
                      <div className="iw">
                        <BdIcon name="ph2b" />
                        <input
                          id="qp"
                          className="in"
                          type="tel"
                          placeholder="017XXXXXXXX"
                          autoComplete="off"
                          value={reqPhone}
                          aria-invalid={Boolean(reqErrors.phone)}
                          onChange={(e) => {
                            setReqPhone(e.target.value);
                            setReqErrors((prev) => ({ ...prev, phone: "" }));
                          }}
                        />
                      </div>
                      {reqErrors.phone && <p className="er">{reqErrors.phone}</p>}
                    </div>

                    <div className="fg">
                      <label htmlFor="qd">Needed by</label>
                      <div className="iw">
                        <BdIcon name="ca2b" />
                        <input
                          id="qd"
                          className="in"
                          type="date"
                          value={reqNeedBy}
                          onChange={(e) => setReqNeedBy(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="fg">
                    <label htmlFor="qu">Units of blood</label>
                    <div className="iw">
                      <BdIcon name="dr2b" />
                      <input
                        id="qu"
                        className="in"
                        type="number"
                        min={1}
                        max={10}
                        value={reqUnits}
                        onChange={(e) => setReqUnits(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="fg">
                    <label htmlFor="qm">Message (optional)</label>
                    <textarea
                      id="qm"
                      className="in n"
                      style={{ height: 92, padding: "13px 16px", resize: "vertical" }}
                      placeholder="Patient condition, ward number or anything donors should know"
                      value={reqMessage}
                      onChange={(e) => setReqMessage(e.target.value)}
                    />
                  </div>

                  <button
                    className="dx-b p w"
                    type="submit"
                    disabled={isSubmittingReq}
                    style={{ marginTop: 20 }}
                  >
                    {isSubmittingReq ? "Sending request..." : "Send request"}
                    <BdIcon name="ar2b" />
                  </button>
                </form>
              </div>
            ))}
        </div>

        <div className={`dx-ts${toastMsg ? " on" : ""}`} role="status" aria-live="polite">
          {toastMsg ?? ""}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
