"use client";

import { motion } from "framer-motion";
import { Sparkles, Star } from "lucide-react";

export function NotesEmptyMascot() {
  return (
    <div className="relative w-48 h-48 mb-6 flex items-center justify-center">
      {/* Dynamic Glowing Background */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.4, 0.7, 0.4],
        }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-36 h-36 bg-secondary/60 rounded-full"
      />
      
      {/* Cute Character */}
      <motion.div
        animate={{ y: [-8, 8, -8] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 w-44 h-44"
      >
        <svg viewBox="0 0 200 200" fill="none" className="w-full h-full drop-shadow-2xl overflow-visible">
          <defs>
            <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.9" />
            </linearGradient>
            
            <linearGradient id="earGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f9a8d4" />
              <stop offset="100%" stopColor="#db2777" />
            </linearGradient>

            <linearGradient id="glassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
            </linearGradient>

            <linearGradient id="notebookGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(var(--primary))" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>

            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Floating Shadow */}
          <motion.ellipse 
            cx="100" cy="185" rx="35" ry="6" 
            fill="#000000" 
            initial={{ rx: 25, opacity: 0.1 }}
            animate={{ rx: [25, 35, 25], opacity: [0.1, 0.2, 0.1] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Ears */}
          {/* Left Ear */}
          <path d="M45 90 C45 30 65 20 80 50 Z" fill="url(#bodyGrad)" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.5" />
          <path d="M52 85 C52 40 65 35 73 55 Z" fill="url(#earGrad)" opacity="0.8" />
          
          {/* Right Ear */}
          <path d="M155 90 C155 30 135 20 120 50 Z" fill="url(#bodyGrad)" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.5" />
          <path d="M148 85 C148 40 135 35 127 55 Z" fill="url(#earGrad)" opacity="0.8" />

          {/* Main Head */}
          <rect x="35" y="70" width="130" height="95" rx="45" fill="url(#bodyGrad)" />
          
          {/* Glass Highlight */}
          <rect x="40" y="75" width="120" height="85" rx="40" fill="url(#glassGrad)" />

          {/* Blinking Eyes */}
          <motion.g
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 4, repeat: Infinity, times: [0, 0.05, 0.1, 0.5, 0.55, 1] }}
          >
            {/* Left Eye */}
            <circle cx="75" cy="110" r="12" fill="#0f172a" />
            <circle cx="79" cy="106" r="4" fill="#ffffff" />
            <circle cx="71" cy="114" r="1.5" fill="#ffffff" />
            
            {/* Right Eye */}
            <circle cx="125" cy="110" r="12" fill="#0f172a" />
            <circle cx="129" cy="106" r="4" fill="#ffffff" />
            <circle cx="121" cy="114" r="1.5" fill="#ffffff" />
          </motion.g>

          {/* Blush */}
          <circle cx="55" cy="125" r="8" fill="#f9a8d4" filter="url(#glow)" opacity="0.8" />
          <circle cx="145" cy="125" r="8" fill="#f9a8d4" filter="url(#glow)" opacity="0.8" />

          {/* Cute Little Cat Mouth */}
          <path d="M94 120 Q100 126 106 120" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M106 120 Q112 126 118 120" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" fill="none" />
          
          {/* Whiskers */}
          <g stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" opacity="0.4">
            <line x1="30" y1="110" x2="15" y2="105" />
            <line x1="30" y1="120" x2="10" y2="120" />
            <line x1="170" y1="110" x2="185" y2="105" />
            <line x1="170" y1="120" x2="190" y2="120" />
          </g>

          {/* Cute paws holding a notebook */}
          <g transform="translate(0, 5)">
            {/* Notebook Base */}
            <motion.g
              animate={{ rotate: [-8, -4, -8] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              style={{ originX: "100px", originY: "155px" }}
            >
              <rect x="75" y="130" width="50" height="60" rx="8" fill="url(#notebookGrad)" />
              <rect x="82" y="135" width="38" height="50" rx="4" fill="#ffffff" opacity="0.95" />
              
              {/* Notebook lines */}
              <line x1="88" y1="145" x2="114" y2="145" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
              <line x1="88" y1="155" x2="114" y2="155" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
              <line x1="88" y1="165" x2="106" y2="165" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
              
              {/* Cute heart on notebook */}
              <path d="M110 170 C110 168 114 168 114 170 C114 172 110 175 110 175 C110 175 106 172 106 170 C106 168 110 168 110 170 Z" fill="#f43f5e" />
            </motion.g>

            {/* Left Paw */}
            <circle cx="70" cy="150" r="14" fill="url(#bodyGrad)" stroke="#e2e8f0" strokeWidth="1" />
            {/* Right Paw */}
            <circle cx="130" cy="142" r="14" fill="url(#bodyGrad)" stroke="#e2e8f0" strokeWidth="1" />
          </g>
        </svg>
      </motion.div>

      {/* Floating Sparkles and Stars */}
      <motion.div
        animate={{ y: [-15, 5, -15], rotate: [0, 20, 0], scale: [0.8, 1.2, 0.8] }}
        transition={{ duration: 3, repeat: Infinity, delay: 0.2 }}
        className="absolute top-4 right-2 text-yellow-400"
      >
        <Star className="w-5 h-5 fill-yellow-400 opacity-90" />
      </motion.div>
      <motion.div
        animate={{ y: [10, -10, 10], rotate: [0, -30, 0], scale: [0.9, 1.1, 0.9] }}
        transition={{ duration: 4, repeat: Infinity, delay: 1 }}
        className="absolute bottom-6 left-2 text-primary"
      >
        <Sparkles className="w-6 h-6 opacity-80" />
      </motion.div>
      <motion.div
        animate={{ y: [0, -12, 0], opacity: [0, 1, 0] }}
        transition={{ duration: 2.5, repeat: Infinity, delay: 0.8 }}
        className="absolute top-10 left-4 text-purple-400"
      >
        <Sparkles className="w-4 h-4 opacity-60" />
      </motion.div>
    </div>
  );
}
