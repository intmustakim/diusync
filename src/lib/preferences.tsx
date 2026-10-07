"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface PreferencesState {
  eyeComfort: boolean;
  fontScale: number; // 1 to 100
  minimalMode: boolean;
  setEyeComfort: (value: boolean) => void;
  setFontScale: (value: number) => void;
  setMinimalMode: (value: boolean) => void;
}

const PreferencesContext = createContext<PreferencesState | undefined>(undefined);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [eyeComfort, setEyeComfort] = useState(false);
  const [fontScale, setFontScale] = useState(50); // 50 is default (1.0x scale)
  const [minimalMode, setMinimalMode] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const savedEyeComfort = localStorage.getItem("pref_eyeComfort");
      const savedFontScale = localStorage.getItem("pref_fontScale");
      const savedMinimalMode = localStorage.getItem("pref_minimalMode");
      
      if (savedEyeComfort !== null) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setEyeComfort(savedEyeComfort === "true");
      }
      if (savedFontScale !== null) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFontScale(parseInt(savedFontScale, 10));
      }
      if (savedMinimalMode !== null) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMinimalMode(savedMinimalMode === "true");
      }
    } catch (e) {
      console.warn("Failed to load preferences from localStorage", e);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage when changed
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem("pref_eyeComfort", eyeComfort.toString());
      localStorage.setItem("pref_fontScale", fontScale.toString());
      localStorage.setItem("pref_minimalMode", minimalMode.toString());
      window.dispatchEvent(new Event("personalization_update"));
    } catch (e) {
      console.warn("Failed to save preferences to localStorage", e);
    }
  }, [eyeComfort, fontScale, minimalMode, isLoaded]);

  // Apply visual effects
  useEffect(() => {
    const html = document.documentElement;
    
    // Apply grayscale filter for Eye Comfort
    if (eyeComfort) {
      html.style.filter = "grayscale(100%)";
    } else {
      html.style.filter = "none";
    }

    // Apply font scale. 
    // Let's map 50 to 16px (100%).
    // 1 -> ~10px (62.5%)
    // 100 -> ~22px (137.5%)
    // formula: 10px + (val / 100) * 12px
    // Wait, simpler mapping:
    // Scale from 0.7x to 1.3x. 50 = 1.0x.
    // scale = 0.7 + ((val - 1) / 99) * 0.6
    
    const scale = 0.7 + ((fontScale - 1) / 99) * 0.6;
    const baseFontSize = 16 * scale;
    html.style.fontSize = `${baseFontSize}px`;

    // Apply minimal mode class
    if (minimalMode) {
      html.classList.add("minimal-mode");
    } else {
      html.classList.remove("minimal-mode");
    }

  }, [eyeComfort, fontScale, minimalMode]);

  return (
    <PreferencesContext.Provider value={{ eyeComfort, fontScale, minimalMode, setEyeComfort, setFontScale, setMinimalMode }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (context === undefined) {
    throw new Error("usePreferences must be used within a PreferencesProvider");
  }
  return context;
}
