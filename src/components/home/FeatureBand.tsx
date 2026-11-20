"use client";

import { useEffect, useRef, useState } from "react";
import { Code2, Search, Building2 } from "lucide-react";

const FEATURES = [
  {
    icon: Code2,
    title: "Smart parsing",
    description: "Routine documents are read, structured and verified automatically.",
  },
  {
    icon: Search,
    title: "Search any format",
    description: "Type 48K, 48-K or a teacher's initials like SD. Every format finds the right routine.",
  },
  {
    icon: Building2,
    title: "Every department",
    description: "Routines for every department, kept separate and up to date.",
  },
];

export function FeatureBand() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || window.innerWidth >= 700) return;
    const cardWidth = el.firstElementChild ? (el.firstElementChild as HTMLElement).offsetWidth : 0;
    if (cardWidth > 0) {
      const idx = Math.round(el.scrollLeft / cardWidth);
      setActiveIndex(Math.min(Math.max(idx, 0), FEATURES.length - 1));
    }
  };

  const scrollTo = (index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const cards = el.children;
    if (cards[index]) {
      (cards[index] as HTMLElement).scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
      setActiveIndex(index);
    }
  };

  return (
    <div className="band">
      <div className="w">
        <div
          ref={scrollRef}
          className="fsl"
          id="fsl"
          onScroll={handleScroll}
        >
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="fs">
                <span className="ic">
                  <Icon className="i" strokeWidth={1.7} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            );
          })}
        </div>
        <div className="dots" id="dots" aria-hidden="true">
          {FEATURES.map((_, i) => (
            <i
              key={i}
              className={i === activeIndex ? "on" : ""}
              onClick={() => scrollTo(i)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
