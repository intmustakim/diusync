"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { motion, AnimatePresence } from "framer-motion"

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="w-16 h-8 rounded-full bg-secondary/40 animate-pulse border border-border/50"></div>
    )
  }

  const isDark = resolvedTheme === "dark"

  const toggleTheme = () => setTheme(isDark ? "light" : "dark")

  return (
    <button
      onClick={toggleTheme}
      className={`relative flex items-center w-16 h-8 rounded-full p-1 border transition-colors duration-500 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 focus:ring-offset-background ${
        isDark 
          ? "bg-slate-900 border-slate-700/50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]" 
          : "bg-sky-200 border-sky-300 shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]"
      }`}
      aria-label="Toggle theme"
    >
      {/* Background Decorative Elements for Light/Dark Mode */}
      <div className="absolute inset-0 overflow-hidden rounded-full pointer-events-none">
        <AnimatePresence initial={false}>
          {isDark ? (
            <motion.div
              key="stars"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0"
            >
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ opacity: [0.2, 0.8, 0.2] }}
                  transition={{ duration: 2 + i, repeat: Infinity }}
                  className="absolute bg-white rounded-full"
                  style={{
                    width: Math.random() * 2 + 1 + "px",
                    height: Math.random() * 2 + 1 + "px",
                    top: Math.random() * 60 + 10 + "%",
                    left: Math.random() * 40 + 10 + "%",
                  }}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="clouds"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0"
            >
              <div className="absolute top-1 right-2 w-4 h-1.5 bg-white/70 rounded-full blur-[0.5px]"></div>
              <div className="absolute bottom-1 right-4 w-5 h-2 bg-white/70 rounded-full blur-[0.5px]"></div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* The Animated Thumb (Sun/Moon) */}
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className={`relative z-10 flex items-center justify-center w-6 h-6 rounded-full shadow-lg border ${
          isDark 
            ? "bg-slate-800 border-slate-600 shadow-[0_0_10px_rgba(255,255,255,0.1)]" 
            : "bg-gradient-to-tr from-amber-300 to-yellow-400 border-yellow-200 shadow-[0_0_10px_rgba(250,204,21,0.5)]"
        }`}
        style={{ 
          marginLeft: isDark ? "auto" : "0" 
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {isDark ? (
            <motion.div
              key="moon"
              initial={{ rotate: -90, scale: 0, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 90, scale: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Moon className="w-3.5 h-3.5 text-indigo-200 fill-indigo-200/50" />
            </motion.div>
          ) : (
            <motion.div
              key="sun"
              initial={{ rotate: 90, scale: 0, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -90, scale: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Sun className="w-4 h-4 text-amber-700" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Halo Glow effect on thumb hover */}
        <motion.div 
          className="absolute inset-0 rounded-full bg-white opacity-0 transition-opacity duration-300 hover:opacity-20"
        />
      </motion.div>
    </button>
  )
}
