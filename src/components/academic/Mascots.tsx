"use client";

import { motion } from "framer-motion";
import { FileText, Clock, PenTool, Flame, Megaphone, BookOpen, Sparkles, CheckCircle2 } from "lucide-react";

export function ExamMascot() {
  return (
    <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
      {/* Background Circle */}
      <motion.div
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-36 h-36 bg-red-400/20 dark:bg-red-500/20 rounded-full"
      />
      
      {/* Document */}
      <motion.div
        animate={{ y: [-5, 5, -5], rotate: [-2, 2, -2] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 w-24 h-32 flex flex-col items-center justify-start -ml-8"
      >
        <div className="text-red-500 font-black text-lg mt-2 mb-2">EXAM</div>
        <div className="w-12 h-2 bg-emerald-400/50 rounded-full mb-2 self-start ml-2" />
        <div className="w-16 h-2 bg-emerald-400/50 rounded-full mb-2 self-start ml-2" />
        <div className="w-10 h-2 bg-emerald-400/50 rounded-full self-start ml-2" />
      </motion.div>

      {/* Clock */}
      <motion.div
        animate={{ y: [5, -5, 5], rotate: [5, -5, 5] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute z-20 top-4 right-4 w-16 h-16 bg-teal-500 rounded-full border-4 border-white dark:border-slate-800 flex items-center justify-center shadow-lg"
      >
        <Clock className="w-8 h-8 text-white" strokeWidth={3} />
      </motion.div>

      {/* Pencil */}
      <motion.div
        animate={{ x: [-2, 2, -2], y: [2, -2, 2], rotate: [12, 18, 12] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="absolute z-0 bottom-4 right-8 text-amber-400 drop-shadow-xl"
      >
        <PenTool className="w-20 h-20 fill-amber-400" />
      </motion.div>
    </div>
  );
}

export function DeadlineMascot() {
  return (
    <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
      {/* Fire */}
      <motion.div
        animate={{ 
          scale: [1, 1.1, 1],
          rotate: [-5, 5, -5]
        }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute right-6 top-6"
      >
        <Flame className="w-28 h-28 text-orange-500 drop-shadow-[0_0_15px_rgba(249,115,22,0.6)] fill-orange-500" />
      </motion.div>
      <motion.div
        animate={{ 
          scale: [0.9, 1.15, 0.9],
          rotate: [5, -5, 5]
        }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
        className="absolute right-12 top-10"
      >
        <Flame className="w-20 h-20 text-yellow-400 fill-yellow-400" />
      </motion.div>

      {/* Stopwatch */}
      <motion.div
        animate={{ y: [-4, 4, -4] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 bg-blue-500 w-24 h-24 rounded-full border-8 border-white dark:border-slate-800 shadow-xl flex items-center justify-center -ml-6"
      >
        <div className="w-3 h-6 bg-white dark:bg-slate-800 absolute -top-8 rounded-t-md" />
        <div className="w-8 h-2 bg-red-500 absolute -top-8 rounded-full" />
        
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center relative">
          <div className="w-1.5 h-6 bg-red-500 absolute bottom-1/2 left-1/2 origin-bottom -translate-x-1/2 rotate-45 rounded-full" />
          <div className="w-2 h-2 bg-slate-800 rounded-full absolute" />
        </div>
      </motion.div>
    </div>
  );
}

export function AnnouncementMascot() {
  return (
    <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
      {/* Background burst */}
      <motion.div
        animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute right-4 top-8"
      >
        <Sparkles className="w-24 h-24 text-yellow-400 fill-yellow-400" />
      </motion.div>

      {/* Megaphone */}
      <motion.div
        animate={{ 
          rotate: [-15, -25, -15],
          scale: [1, 1.05, 1]
        }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 text-fuchsia-500 drop-shadow-2xl"
      >
        <Megaphone className="w-28 h-28 fill-fuchsia-500" strokeWidth={1} stroke="white" />
      </motion.div>
    </div>
  );
}

export function NotesMascot() {
  return (
    <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
      <motion.div
        animate={{ scale: [1, 1.1, 1], rotate: [0, 5, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-36 h-36 bg-blue-400/20 dark:bg-blue-500/20 rounded-full"
      />
      <motion.div
        animate={{ y: [-8, 8, -8], rotate: [-3, 3, -3] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 text-blue-500 drop-shadow-xl"
      >
        <BookOpen className="w-24 h-24 fill-blue-500/20" strokeWidth={1.5} />
      </motion.div>
      <motion.div
        animate={{ scale: [0, 1, 0], opacity: [0, 1, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute top-10 right-10 text-yellow-400"
      >
        <Sparkles className="w-8 h-8 fill-yellow-400" />
      </motion.div>
    </div>
  );
}

export function DoneMascot() {
  return (
    <div className="relative w-32 h-32 mx-auto flex items-center justify-center mb-4">
      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-24 h-24 bg-green-500/20 rounded-full"
      />
      <motion.div
        animate={{ scale: [0.9, 1, 0.9] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      >
        <CheckCircle2 className="w-16 h-16 text-green-500 relative z-10 fill-green-500/20" strokeWidth={2} />
      </motion.div>
    </div>
  );
}
