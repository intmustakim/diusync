"use client";

import React from "react";

interface MaintenanceOverlayProps {
  enabled: boolean;
  title: string;
  message: string;
  timerEndsAt?: number | null;
  children: React.ReactNode;
}

/**
 * MaintenanceOverlay
 * Global maintenance mode is now managed by GlobalMaintenanceGuard in layout.tsx.
 * This component safely renders children to prevent duplicate modal overlays.
 */
export function MaintenanceOverlay({ children }: MaintenanceOverlayProps) {
  return <>{children}</>;
}
