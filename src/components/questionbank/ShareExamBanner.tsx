"use client";

import { motion } from "framer-motion";
import { UploadCloud, ArrowUpRight, Heart, Users } from "lucide-react";

export function ShareExamBanner() {
  return (
    <div className="w-full mt-10 mb-8 sm:mb-12">
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-10 border border-primary/20
        bg-gradient-to-br from-primary/10 via-background to-indigo-500/10 shadow-sm"
      >
        {/* Ambient background decoration */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

        {/* Content */}
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/15 text-primary mb-3">
            <Heart className="w-3.5 h-3.5 fill-current" />
            <span>Community Driven for DIU Students</span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Contribute to DIUSync Q. Bank
          </h3>

          <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed font-normal">
            Help your fellow students excel. If you have recent midterms, finals, quizzes, or lab question papers, share them with the student community.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="https://ourdiu.com/questions/contribute"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-semibold shadow-xs transition-transform active:scale-95"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Share a Question Paper</span>
              <ArrowUpRight className="w-4 h-4 opacity-75" />
            </a>

            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground ml-1">
              <Users className="w-4 h-4 text-primary" />
              <span>Free student repository</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
