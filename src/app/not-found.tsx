"use client"
import * as React from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Home, ArrowLeft, Compass } from "lucide-react"

export default function NotFound() {
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-background text-foreground">
      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <motion.div 
          animate={{ 
            rotate: [0, 360],
            scale: [1, 1.2, 1],
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-1/2 -left-1/2 w-[100vw] h-[100vw] rounded-full bg-gradient-to-br from-primary/20 to-transparent blur-[100px] opacity-50"
        />
        <motion.div 
          animate={{ 
            rotate: [360, 0],
            scale: [1, 1.5, 1],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-1/2 -right-1/2 w-[80vw] h-[80vw] rounded-full bg-gradient-to-tl from-accent/20 to-transparent blur-[100px] opacity-50"
        />
      </div>

      <div className="z-10 flex flex-col items-center justify-center px-4 text-center max-w-2xl w-full">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", bounce: 0.5, duration: 0.8 }}
          className="relative flex items-center justify-center mb-8"
        >
          <h1 className="text-[120px] sm:text-[180px] font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-primary via-foreground to-muted drop-shadow-sm select-none">
            404
          </h1>
          <motion.div 
            animate={{ y: [-10, 10, -10] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -right-4 top-1/4 bg-card border border-border/50 rounded-2xl p-4 shadow-xl backdrop-blur-md hidden sm:block"
          >
            <Compass className="w-10 h-10 text-primary animate-pulse" />
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="space-y-6"
        >
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Looks like you're lost in space.
            </h2>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">
              We couldn't find the page you're looking for. It might have been moved or deleted.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link href="/">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground rounded-2xl font-bold text-lg shadow-[0_0_40px_-10px] shadow-primary/50 hover:shadow-primary/80 transition-shadow w-full sm:w-auto justify-center"
              >
                <Home className="w-5 h-5" />
                Go Home
              </motion.button>
            </Link>

            <button onClick={() => window.history?.back()} className="w-full sm:w-auto">
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center justify-center gap-2 px-8 py-4 bg-secondary/80 text-secondary-foreground hover:bg-secondary border border-border/50 rounded-2xl font-bold text-lg backdrop-blur-sm transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Go Back
              </motion.div>
            </button>
          </div>
        </motion.div>

        {/* Floating decorative elements */}
        {mounted && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden h-full w-full">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-2 h-2 rounded-full bg-primary/40"
                animate={{
                  y: ["100vh", "-10vh"],
                  x: [
                    Math.random() * window.innerWidth,
                    Math.random() * window.innerWidth,
                  ],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 10 + Math.random() * 10,
                  repeat: Infinity,
                  delay: Math.random() * 5,
                  ease: "linear",
                }}
                style={{
                  left: `${Math.random() * 100}%`,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
