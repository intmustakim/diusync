"use client";

import { motion } from "framer-motion";

export function RelaxMascot() {
  return (
    <div className="relative w-56 h-56 mx-auto mb-2 flex items-center justify-center">
      {/* Dynamic Glowing Background (Water) */}
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute w-44 h-44 bg-secondary/50 rounded-full"
      />
      
      {/* Cute Character */}
      <motion.div
        animate={{ y: [-5, 5, -5] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 w-full h-full"
      >
        <svg viewBox="0 0 200 200" fill="none" className="w-full h-full drop-shadow-xl overflow-visible">
          <defs>
            <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0.9" />
            </linearGradient>
            
            <linearGradient id="earGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f9a8d4" />
              <stop offset="100%" stopColor="#db2777" />
            </linearGradient>
            
            <linearGradient id="waterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.9" />
            </linearGradient>

            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Water Base (Pool) */}
          <motion.ellipse 
            cx="100" cy="140" rx="75" ry="35" 
            fill="url(#waterGrad)"
            initial={{ rx: 70, ry: 33 }}
            animate={{ rx: [70, 75, 70], ry: [33, 37, 33] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />
          
          {/* Water Ripples */}
          <motion.ellipse 
            cx="100" cy="140" rx="55" ry="25" 
            stroke="#ffffff" strokeWidth="2" strokeOpacity="0.3" fill="none"
            initial={{ rx: 45, ry: 20, opacity: 0.1 }}
            animate={{ rx: [45, 60, 45], ry: [20, 28, 20], opacity: [0.1, 0.4, 0.1] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.ellipse 
            cx="100" cy="140" rx="85" ry="40" 
            stroke="#ffffff" strokeWidth="2" strokeOpacity="0.2" fill="none"
            initial={{ rx: 75, ry: 35, opacity: 0.2 }}
            animate={{ rx: [75, 90, 75], ry: [35, 45, 35], opacity: [0.2, 0, 0.2] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          />

          {/* Body/Head (Resting back) */}
          {/* Ears */}
          <path d="M55 70 C55 30 70 25 85 45 Z" fill="url(#bodyGrad)" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.5" />
          <path d="M62 65 C62 35 70 35 78 48 Z" fill="url(#earGrad)" opacity="0.8" />
          
          <path d="M145 70 C145 30 130 25 115 45 Z" fill="url(#bodyGrad)" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.5" />
          <path d="M138 65 C138 35 130 35 122 48 Z" fill="url(#earGrad)" opacity="0.8" />

          {/* Main Head */}
          <rect x="45" y="55" width="110" height="85" rx="40" fill="url(#bodyGrad)" />

          {/* Sunglasses */}
          <g>
            {/* Frame Line */}
            <path d="M35 85 Q100 95 165 85" fill="none" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
            
            {/* Left Lens */}
            <rect x="55" y="75" width="36" height="30" rx="12" fill="#0f172a" />
            <path d="M60 80 Q70 75 80 80" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.4" />
            <circle cx="65" cy="85" r="3" fill="#ffffff" opacity="0.6" />
            
            {/* Right Lens */}
            <rect x="109" y="75" width="36" height="30" rx="12" fill="#0f172a" />
            <path d="M114 80 Q124 75 134 80" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.4" />
            <circle cx="119" cy="85" r="3" fill="#ffffff" opacity="0.6" />
          </g>

          {/* Little Nose / Mouth */}
          <ellipse cx="100" cy="112" rx="6" ry="4" fill="#0f172a" />
          {/* Relaxed mouth open slightly */}
          <path d="M95 120 Q100 128 105 120 Z" fill="#ef4444" />
          <path d="M92 118 Q100 122 108 118" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" fill="none" />

          {/* Blush */}
          <circle cx="55" cy="105" r="6" fill="#f9a8d4" filter="url(#glow)" opacity="0.8" />
          <circle cx="145" cy="105" r="6" fill="#f9a8d4" filter="url(#glow)" opacity="0.8" />

          {/* Relaxing Arms (behind head or on side) */}
          <g transform="translate(0, 0)">
            {/* Left Arm resting in water */}
            <path d="M35 120 C20 120 10 140 25 150 C35 155 50 145 50 130" fill="url(#bodyGrad)" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
            
            {/* Right Arm resting in water */}
            <path d="M165 120 C180 120 190 140 175 150 C165 155 150 145 150 130" fill="url(#bodyGrad)" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </g>
          
          {/* Water overlap to hide lower body */}
          <motion.path 
            d="M30 135 Q100 155 170 135 Q180 145 160 160 Q100 180 40 160 Q20 145 30 135 Z" 
            fill="#38bdf8" opacity="0.7"
            animate={{ d: [
              "M30 135 Q100 155 170 135 Q180 145 160 160 Q100 180 40 160 Q20 145 30 135 Z",
              "M30 130 Q100 160 170 130 Q180 150 160 165 Q100 185 40 165 Q20 150 30 130 Z",
              "M30 135 Q100 155 170 135 Q180 145 160 160 Q100 180 40 160 Q20 145 30 135 Z"
            ]}}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Floating Zzz */}
          <motion.g
            animate={{ y: [-10, -25, -10], x: [0, 10, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="text-primary font-bold text-xl"
            fill="currentColor"
          >
            <text x="135" y="55">Z</text>
          </motion.g>
          <motion.g
            animate={{ y: [-5, -20, -5], x: [0, 15, 0], opacity: [0, 0.8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="text-primary font-bold text-lg"
            fill="currentColor"
          >
            <text x="155" y="40">z</text>
          </motion.g>
        </svg>
      </motion.div>
    </div>
  );
}
