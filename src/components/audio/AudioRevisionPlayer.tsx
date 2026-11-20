"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  X,
  Headphones,
  Sparkles,
  Clock,
  List,
  CheckCircle2,
  Copy,
  Check,
  BookOpen,
  Download,
  Music,
  Globe,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import {
  AudioRevisionPayload,
  AudioRevisionChapter,
} from "@/lib/audio-revision";

interface AudioRevisionPlayerProps {
  payload: AudioRevisionPayload;
  isOpen: boolean;
  onClose: () => void;
}

const SPEED_OPTIONS = [1.0, 1.25, 1.5, 2.0];

export function AudioRevisionPlayer({
  payload,
  isOpen,
  onClose,
}: AudioRevisionPlayerProps) {
  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sleepTimer, setSleepTimer] = useState<number | null>(null); // in minutes
  const [copied, setCopied] = useState(false);
  const [language, setLanguage] = useState<"en" | "bn">("bn");
  const [activeTab, setActiveTab] = useState<"podcast" | "cheatsheet">("podcast");
  const [isLofiActive, setIsLofiActive] = useState(false);

  // Audio & Timer Refs
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const sleepTimerRef = useRef<NodeJS.Timeout | null>(null);
  const resumeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const lofiGainNodeRef = useRef<GainNode | null>(null);
  const lofiOscillatorRef = useRef<OscillatorNode | null>(null);
  const lofiOscillatorRef2 = useRef<OscillatorNode | null>(null);

  const currentChapter: AudioRevisionChapter | undefined =
    payload.chapters[currentChapterIndex] || payload.chapters[0];

  // Current active script based on language selection
  const activeScript =
    language === "bn" && currentChapter?.spokenScriptBn
      ? currentChapter.spokenScriptBn
      : currentChapter?.spokenScript || "";

  // --------------------------------------------------------------------------
  // LO-FI AMBIENT SOUND GENERATOR (Web Audio API - 100% Offline & Free)
  // --------------------------------------------------------------------------
  const startLofiAmbient = useCallback(() => {
    try {
      if (typeof window === "undefined") return;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }

      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      // Master Gain for ambient music (soft background level)
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.035, ctx.currentTime);
      masterGain.connect(ctx.destination);
      lofiGainNodeRef.current = masterGain;

      // Warm Binaural Sub-chord (216Hz + 432Hz calming study frequency)
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(216, ctx.currentTime);

      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(432, ctx.currentTime);

      // Lowpass Filter for soft muffled bedroom lo-fi warmth
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(450, ctx.currentTime);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);

      osc1.start();
      osc2.start();
      lofiOscillatorRef.current = osc1;
      lofiOscillatorRef2.current = osc2;

      setIsLofiActive(true);
      toast.success("🎵 Lo-Fi study focus ambiance activated!");
    } catch (e) {
      console.warn("Lo-Fi AudioContext could not start:", e);
    }
  }, []);

  const stopLofiAmbient = useCallback(() => {
    try {
      if (lofiOscillatorRef.current) {
        lofiOscillatorRef.current.stop();
        lofiOscillatorRef.current.disconnect();
        lofiOscillatorRef.current = null;
      }
      if (lofiOscillatorRef2.current) {
        lofiOscillatorRef2.current.stop();
        lofiOscillatorRef2.current.disconnect();
        lofiOscillatorRef2.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.suspend();
      }
      setIsLofiActive(false);
    } catch (e) {
      console.warn("Lo-Fi stop error:", e);
    }
  }, []);

  const toggleLofi = () => {
    if (isLofiActive) {
      stopLofiAmbient();
      toast.info("Lo-Fi ambiance muted");
    } else {
      startLofiAmbient();
    }
  };

  // --------------------------------------------------------------------------
  // SPEECH SYNTHESIS ENGINE
  // --------------------------------------------------------------------------
  const stopAudio = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    if (timerRef.current) clearInterval(timerRef.current);
    if (resumeIntervalRef.current) clearInterval(resumeIntervalRef.current);
  }, []);

  // Voice selection helper based on selected language
  const getPreferredVoice = useCallback((targetLang: "en" | "bn") => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();

    if (targetLang === "bn") {
      const bnVoice = voices.find((v) => v.lang.startsWith("bn") || v.lang.includes("BD") || v.lang.includes("IN"));
      if (bnVoice) return bnVoice;
    }

    // Natural English voices fallback
    const naturalVoice = voices.find(
      (v) =>
        (v.name.includes("Google") ||
          v.name.includes("Natural") ||
          v.name.includes("Samantha") ||
          v.name.includes("Daniel") ||
          v.name.includes("David") ||
          v.name.includes("Zira") ||
          v.name.includes("Alex")) &&
        v.lang.startsWith("en")
    );
    return naturalVoice || voices.find((v) => v.lang.startsWith("en")) || voices[0] || null;
  }, []);

  // Sync scroll to corresponding question on the paper if available
  const syncScreenWithChapter = (chapter: AudioRevisionChapter) => {
    if (typeof document === "undefined" || !chapter.relatedQuestionNum) return;
    try {
      const target =
        document.getElementById(`q-${chapter.relatedQuestionNum}`) ||
        document.querySelector(`[data-question-num="${chapter.relatedQuestionNum}"]`) ||
        document.querySelector(`.question-item-${chapter.relatedQuestionNum}`);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } catch {
      // safe fallback
    }
  };

  // Play a specific chapter
  const playChapter = useCallback(
    (index: number, chosenLang: "en" | "bn" = language) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        toast.error("Audio speech synthesis is not supported on this browser.");
        return;
      }

      const chapter = payload.chapters[index];
      if (!chapter) return;

      window.speechSynthesis.cancel();
      if (timerRef.current) clearInterval(timerRef.current);

      setCurrentChapterIndex(index);
      setElapsedSeconds(0);

      // Auto sync scroll on the sheet
      syncScreenWithChapter(chapter);

      const scriptToSpeak =
        chosenLang === "bn" && chapter.spokenScriptBn
          ? chapter.spokenScriptBn
          : chapter.spokenScript;

      const utterance = new SpeechSynthesisUtterance(scriptToSpeak);
      utteranceRef.current = utterance;

      const voice = getPreferredVoice(chosenLang);
      if (voice) utterance.voice = voice;

      utterance.rate = speed;
      utterance.pitch = 1.0;
      utterance.volume = isMuted ? 0 : 1.0;

      utterance.onstart = () => {
        setIsPlaying(true);
        timerRef.current = setInterval(() => {
          setElapsedSeconds((prev) => prev + 1);
        }, 1000);
      };

      utterance.onend = () => {
        setIsPlaying(false);
        if (timerRef.current) clearInterval(timerRef.current);

        // Auto-advance to next chapter if available
        if (index < payload.chapters.length - 1) {
          playChapter(index + 1, chosenLang);
        } else {
          toast.success("Audio revision complete! Good luck with your exam!");
        }
      };

      utterance.onerror = (e) => {
        console.warn("Speech synthesis error or canceled:", e);
        setIsPlaying(false);
        if (timerRef.current) clearInterval(timerRef.current);
      };

      window.speechSynthesis.speak(utterance);

      // Chrome 15s pause bug watchdog
      if (resumeIntervalRef.current) clearInterval(resumeIntervalRef.current);
      resumeIntervalRef.current = setInterval(() => {
        if (!window.speechSynthesis.speaking) {
          if (resumeIntervalRef.current) clearInterval(resumeIntervalRef.current);
        } else {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 14000);
    },
    [payload.chapters, speed, isMuted, language, getPreferredVoice]
  );

  // Toggle Play / Pause
  const togglePlayPause = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (isPlaying) {
      window.speechSynthesis.pause();
      setIsPlaying(false);
      if (timerRef.current) clearInterval(timerRef.current);
    } else {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setIsPlaying(true);
        timerRef.current = setInterval(() => {
          setElapsedSeconds((prev) => prev + 1);
        }, 1000);
      } else {
        playChapter(currentChapterIndex, language);
      }
    }
  };

  // Speed change handler
  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    if (isPlaying) {
      playChapter(currentChapterIndex, language);
    }
  };

  // Language toggle handler
  const handleLanguageToggle = (newLang: "en" | "bn") => {
    if (newLang === language) return;
    setLanguage(newLang);
    if (isPlaying) {
      playChapter(currentChapterIndex, newLang);
    }
    toast.info(newLang === "bn" ? "🇧🇩 বাংলা অডিও চালু হয়েছে" : "🇬🇧 English Podcast enabled");
  };

  // Skip 15s forward
  const skipForward = () => {
    if (currentChapterIndex < payload.chapters.length - 1) {
      playChapter(currentChapterIndex + 1, language);
    } else {
      toast.info("Already at the final chapter");
    }
  };

  // Skip 15s backward
  const skipBackward = () => {
    if (elapsedSeconds > 10) {
      playChapter(currentChapterIndex, language);
    } else if (currentChapterIndex > 0) {
      playChapter(currentChapterIndex - 1, language);
    } else {
      playChapter(0, language);
    }
  };

  // Copy revision script
  const handleCopyScript = async () => {
    const fullScript = payload.chapters
      .map(
        (ch) =>
          `### ${language === "bn" && ch.titleBn ? ch.titleBn : ch.title}\n${
            language === "bn" && ch.spokenScriptBn ? ch.spokenScriptBn : ch.spokenScript
          }`
      )
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(fullScript);
      setCopied(true);
      toast.success("Revision script copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy script");
    }
  };

  // Download Study Guide & Cheat Sheet as Markdown / Text
  const handleDownloadStudyGuide = () => {
    const lines: string[] = [];
    lines.push(`# ${payload.title}`);
    lines.push(`Course: ${payload.courseCode} - ${payload.courseTitle}`);
    lines.push(`Department: ${payload.department} | Exam: ${payload.examType}`);
    lines.push(`Estimated Commute Duration: ${payload.totalDurationLabel}\n`);

    lines.push("## 🎙️ High-Yield Audio Revision Script\n");
    payload.chapters.forEach((ch, idx) => {
      lines.push(`### Chapter ${idx + 1}: ${ch.title} (${ch.durationLabel})`);
      lines.push(`${ch.spokenScript}\n`);
      if (ch.keyPoints && ch.keyPoints.length > 0) {
        lines.push("Key Takeaways:");
        ch.keyPoints.forEach((pt) => lines.push(`- ${pt}`));
        lines.push("");
      }
    });

    if (payload.cheatSheet) {
      lines.push("## 💡 Golden Rules for Scoring Full Marks\n");
      payload.cheatSheet.goldenRules.forEach((rule) => lines.push(`- ${rule}`));
      lines.push("");

      lines.push("## 📐 Key Exam Formulas & Checklists\n");
      payload.cheatSheet.keyFormulas.forEach((f) => {
        lines.push(`### ${f.name}`);
        lines.push(`Formula: ${f.formula}`);
        lines.push(`Note: ${f.note}\n`);
      });

      lines.push("## ⏱️ Exam Time Allocation Strategy\n");
      payload.cheatSheet.timeStrategy.forEach((t) => lines.push(`- ${t.task}: ${t.allocation}`));
      lines.push("");

      lines.push("## ⚠️ Common Pitfalls to Avoid\n");
      payload.cheatSheet.commonMistakes.forEach((m) => lines.push(`- ${m}`));
      lines.push("");
    }

    lines.push("\n---\nExported from DIUSync Commute Revision (https://diusync.com)");

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${payload.courseCode}_Exam_Revision_Guide.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Study guide downloaded for offline reading!");
  };

  // Handle sleep timer
  useEffect(() => {
    if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    if (sleepTimer && sleepTimer > 0) {
      sleepTimerRef.current = setTimeout(() => {
        stopAudio();
        stopLofiAmbient();
        toast.info(`Sleep timer reached (${sleepTimer} mins). Audio stopped.`);
        setSleepTimer(null);
      }, sleepTimer * 60 * 1000);
    }
    return () => {
      if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current);
    };
  }, [sleepTimer, stopAudio, stopLofiAmbient]);

  // Clean up on unmount or close
  useEffect(() => {
    return () => {
      stopAudio();
      stopLofiAmbient();
    };
  }, [stopAudio, stopLofiAmbient]);

  if (!isOpen) return null;

  // Chapter progress calculation
  const chapterDuration = currentChapter?.durationSeconds || 45;
  const progressPercent = Math.min(100, Math.round((elapsedSeconds / chapterDuration) * 100));

  // --------------------------------------------------------------------------
  // RENDER 1: DOCKED FLOATING MINI-PLAYER (Bottom Floating Island)
  // --------------------------------------------------------------------------
  if (isMinimized) {
    return (
      <div className="fixed bottom-4 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-[480px] md:bottom-6 z-[9999] animate-in fade-in slide-in-from-bottom-4 duration-200">
        <div className="bg-slate-900/95 backdrop-blur-md border border-indigo-500/40 text-white rounded-2xl shadow-2xl p-3 flex flex-col gap-2 ring-1 ring-white/10">
          
          {/* Main Controls Row */}
          <div className="flex items-center justify-between gap-3">
            {/* Pulsing Waveform Icon & Title */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
                <Headphones className={`w-5 h-5 ${isPlaying ? "animate-pulse text-indigo-300" : ""}`} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate text-slate-100 flex items-center gap-1.5">
                  <span>{language === "bn" && currentChapter?.titleBn ? currentChapter.titleBn : currentChapter?.title}</span>
                  {isLofiActive && (
                    <span className="text-[9px] bg-rose-500/20 text-rose-300 px-1.5 py-0.2 rounded font-mono border border-rose-500/30">
                      Lo-Fi
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {payload.courseCode} · {language === "bn" ? "🇧🇩 বাংলা" : "🇬🇧 EN"} · {payload.totalDurationLabel}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Play / Pause */}
              <button
                type="button"
                onClick={togglePlayPause}
                className="w-9 h-9 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>

              {/* Expand to Modal */}
              <button
                type="button"
                onClick={() => setIsMinimized(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition"
                title="Expand Commute Mode"
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              {/* Close */}
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  stopLofiAmbient();
                  onClose();
                }}
                className="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 flex items-center justify-center transition"
                title="Close Player"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mini Progress Bar */}
          <div className="w-full bg-slate-800/80 rounded-full h-1 overflow-hidden">
            <div
              className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // RENDER 2: EXPANDED COMMUTE REVISION MODAL (Full Audio & Cheat-Sheet)
  // --------------------------------------------------------------------------
  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 md:p-6 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80 bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Headphones className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  Commute Audio Revision
                </span>
                <span className="text-[10px] bg-indigo-500/10 text-indigo-300 font-semibold px-2 py-0.5 rounded-full border border-indigo-500/20">
                  {payload.totalDurationLabel} Podcast
                </span>
              </div>
              <h2 className="text-sm font-semibold text-slate-200 truncate max-w-xs md:max-w-md">
                {payload.title}
              </h2>
            </div>
          </div>

          {/* Header Controls: Language Toggle, Minimize, Close */}
          <div className="flex items-center gap-1.5">
            {/* Language Switcher */}
            <div className="flex items-center bg-slate-800/80 p-0.5 rounded-xl border border-slate-700/50 text-xs font-semibold mr-1">
              <button
                type="button"
                onClick={() => handleLanguageToggle("bn")}
                className={`px-2 py-1 rounded-lg transition ${
                  language === "bn"
                    ? "bg-indigo-600 text-white shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="বাংলা ও বাংলিশ এক্সপ্ল্যানেশন"
              >
                🇧🇩 বাংলা
              </button>
              <button
                type="button"
                onClick={() => handleLanguageToggle("en")}
                className={`px-2 py-1 rounded-lg transition ${
                  language === "en"
                    ? "bg-indigo-600 text-white shadow"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="English Spoken Podcast"
              >
                🇬🇧 EN
              </button>
            </div>

            {/* Minimize */}
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 flex items-center justify-center transition"
              title="Minimize to bottom dock"
            >
              <Minimize2 className="w-4 h-4" />
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={() => {
                stopAudio();
                stopLofiAmbient();
                onClose();
              }}
              className="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 flex items-center justify-center transition"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* View Switcher Tabs: Podcast Script vs Exam Cheat-Sheet */}
        <div className="flex items-center justify-between px-5 pt-3 pb-2 border-b border-slate-800/60 bg-slate-950/40">
          <div className="flex items-center gap-1 bg-slate-800/50 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab("podcast")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === "podcast"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              Podcast Script
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("cheatsheet")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === "cheatsheet"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Exam Cheat-Sheet & Formulas
            </button>
          </div>

          {/* Quick Offline Download Button */}
          <button
            type="button"
            onClick={handleDownloadStudyGuide}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/50 flex items-center gap-1.5 transition"
            title="Download full revision notes for offline reading"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Offline Guide (.md)</span>
          </button>
        </div>

        {/* Scrollable Content: Tab 1 (Podcast) OR Tab 2 (Cheat-Sheet) */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          
          {activeTab === "podcast" ? (
            <>
              {/* Sound Waveform Visualizer & Ambient Bar */}
              <div className="bg-gradient-to-b from-indigo-950/40 to-slate-900/80 border border-indigo-900/30 rounded-2xl p-4 flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-indigo-500/5 blur-3xl pointer-events-none" />

                {/* Lo-Fi Background Generator Toggle Button */}
                <div className="self-end mb-1">
                  <button
                    type="button"
                    onClick={toggleLofi}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 border transition ${
                      isLofiActive
                        ? "bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-sm shadow-rose-500/20"
                        : "bg-slate-800/80 text-slate-400 border-slate-700 hover:text-slate-200"
                    }`}
                    title="Toggle Lo-Fi Study Focus Ambiance (Web Audio API - 100% Offline)"
                  >
                    <Music className={`w-3 h-3 ${isLofiActive ? "animate-spin text-rose-400" : ""}`} />
                    <span>{isLofiActive ? "Lo-Fi Focus ON" : "Lo-Fi Music"}</span>
                  </button>
                </div>

                {/* Simulated Live Audio Equalizer Bars */}
                <div className="flex items-end justify-center gap-1.5 h-12 w-full max-w-xs my-1">
                  {[40, 75, 55, 90, 60, 85, 45, 95, 65, 50, 80, 70, 90, 45, 60].map((h, i) => (
                    <div
                      key={i}
                      className={`w-1 rounded-full transition-all duration-300 ${
                        isPlaying
                          ? "bg-gradient-to-t from-indigo-500 to-purple-400 animate-pulse"
                          : "bg-slate-700"
                      }`}
                      style={{
                        height: isPlaying ? `${Math.max(20, (h * (i % 2 === 0 ? 1 : 0.7)))}%` : "20%",
                        animationDelay: `${i * 90}ms`,
                      }}
                    />
                  ))}
                </div>

                {/* Active Chapter Badge & Title */}
                <div className="text-center mt-2">
                  <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                    Chapter {currentChapter?.chapterNumber || 1} of {payload.chapters.length}
                  </span>
                  <h3 className="text-base font-bold text-slate-100 mt-0.5">
                    {language === "bn" && currentChapter?.titleBn ? currentChapter.titleBn : currentChapter?.title}
                  </h3>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {elapsedSeconds}s / {currentChapter?.durationLabel} · Total: {payload.totalDurationLabel}
                  </div>
                </div>

                {/* Scrubber Progress Bar */}
                <div className="w-full max-w-md mt-3">
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full transition-all duration-200"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Active Spoken Script Box */}
              <div className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-4 relative">
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-700/40">
                  <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    {language === "bn" ? "লাইভ রিভিশন স্ক্রিপ্ট" : "Live Spoken Script"}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 hover:underline transition"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copied ? "Copied" : "Copy Script"}
                  </button>
                </div>
                
                <p className="text-sm text-slate-200 leading-relaxed font-serif tracking-wide select-text">
                  &ldquo;{activeScript}&rdquo;
                </p>

                {/* Key Bullet Takeaways */}
                {((language === "bn" && currentChapter?.keyPointsBn) || currentChapter?.keyPoints) && (
                  <div className="mt-3 pt-3 border-t border-slate-700/30 flex flex-wrap gap-2">
                    {(language === "bn" && currentChapter?.keyPointsBn ? currentChapter.keyPointsBn : currentChapter?.keyPoints || []).map((pt, i) => (
                      <div
                        key={i}
                        className="inline-flex items-center gap-1.5 text-xs bg-indigo-950/60 border border-indigo-800/40 text-indigo-200 px-2.5 py-1 rounded-lg"
                      >
                        <CheckCircle2 className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Chapter Playlist Selector */}
              <div>
                <div className="text-xs font-bold text-slate-400 mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <List className="w-3.5 h-3.5" />
                    Revision Chapters ({payload.chapters.length})
                  </span>
                  <span className="text-[11px] text-indigo-400">Click any to jump</span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {payload.chapters.map((ch, idx) => {
                    const isActive = idx === currentChapterIndex;
                    const chTitle = language === "bn" && ch.titleBn ? ch.titleBn : ch.title;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => playChapter(idx, language)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition ${
                          isActive
                            ? "bg-indigo-600/30 border border-indigo-500/50 text-white font-bold"
                            : "bg-slate-800/30 hover:bg-slate-800/70 border border-transparent text-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                            isActive ? "bg-indigo-500 text-white" : "bg-slate-700 text-slate-300"
                          }`}>
                            {idx + 1}
                          </span>
                          <span className="truncate">{chTitle}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 ml-2 shrink-0">
                          {ch.durationLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* TAB 2: EXAM CHEAT-SHEET & FORMULAS */
            <div className="space-y-4">
              {/* Golden Rules */}
              <div className="bg-slate-800/40 border border-amber-500/30 rounded-2xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 mb-2.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Golden Exam Rules for Full Marks
                </h4>
                <div className="space-y-2">
                  {payload.cheatSheet?.goldenRules.map((rule, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                      <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5">
                        {idx + 1}
                      </span>
                      <span>{rule}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Key Formulas & Checklists */}
              {payload.cheatSheet?.keyFormulas && payload.cheatSheet.keyFormulas.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-indigo-400" />
                    Must-Remember Formulas & Conditions
                  </h4>
                  <div className="grid grid-cols-1 gap-2.5">
                    {payload.cheatSheet.keyFormulas.map((f, idx) => (
                      <div
                        key={idx}
                        className="bg-indigo-950/30 border border-indigo-800/40 rounded-xl p-3 flex flex-col gap-1"
                      >
                        <div className="text-xs font-bold text-indigo-200">{f.name}</div>
                        <div className="font-mono text-xs text-amber-300 bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-700/60 break-words">
                          {f.formula}
                        </div>
                        <div className="text-[11px] text-slate-400">{f.note}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Time Management Strategy */}
              {payload.cheatSheet?.timeStrategy && payload.cheatSheet.timeStrategy.length > 0 && (
                <div className="bg-slate-800/30 border border-slate-700/40 rounded-2xl p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 mb-2">
                    <Clock className="w-4 h-4 text-indigo-400" />
                    Recommended Time Allocation
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {payload.cheatSheet.timeStrategy.map((t, idx) => (
                      <div key={idx} className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                        <div className="text-[10px] text-slate-400">{t.task}</div>
                        <div className="text-xs font-bold text-indigo-300 mt-0.5">{t.allocation}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Common Pitfalls */}
              {payload.cheatSheet?.commonMistakes && payload.cheatSheet.commonMistakes.length > 0 && (
                <div className="bg-rose-950/20 border border-rose-800/30 rounded-2xl p-3.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5 mb-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    Common Pitfalls to Avoid
                  </h4>
                  <ul className="space-y-1.5">
                    {payload.cheatSheet.commonMistakes.map((mistake, idx) => (
                      <li key={idx} className="text-xs text-rose-200/90 flex items-start gap-1.5">
                        <span className="text-rose-400 font-bold">•</span>
                        <span>{mistake}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Bottom Playback Controls Bar */}
        <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/95 space-y-3">
          
          {/* Main Transport Buttons */}
          <div className="flex items-center justify-between">
            {/* Speed Pill Selector */}
            <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/50">
              {SPEED_OPTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSpeedChange(s)}
                  className={`px-2 py-1 rounded-lg text-xs font-bold transition ${
                    speed === s
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            {/* Center Controls: Prev, Play/Pause, Next */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={skipBackward}
                className="w-10 h-10 rounded-full hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95"
                title="Restart or previous chapter"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={togglePlayPause}
                className="w-13 h-13 p-3.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 transition-transform active:scale-95"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6 fill-current" />
                ) : (
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={skipForward}
                className="w-10 h-10 rounded-full hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95"
                title="Next chapter"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>

            {/* Commute Sleep Timer & Mute */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (!sleepTimer) setSleepTimer(5);
                  else if (sleepTimer === 5) setSleepTimer(10);
                  else if (sleepTimer === 10) setSleepTimer(15);
                  else setSleepTimer(null);
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 border transition ${
                  sleepTimer
                    ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                    : "bg-slate-800 text-slate-400 border-slate-700/50 hover:text-slate-200"
                }`}
                title="Sleep Timer for Commute"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{sleepTimer ? `${sleepTimer}m` : "Timer"}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className="w-9 h-9 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-slate-200 flex items-center justify-center transition"
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="text-center">
            <span className="text-[11px] text-slate-400">
              🎧 Optimized for DIU Bus & Walking Commute · 100% Offline & Free
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
