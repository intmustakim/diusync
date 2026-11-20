import React from "react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

export function TransportTabsList() {
  return (
    <div className="pt">
      <TabsList className="seg w-full h-auto p-1 bg-[var(--sub)] rounded-[14px] border-0 mb-0">
        <TabsTrigger
          value="regular"
          className="flex-1 h-9 rounded-[10px] text-[14px] font-medium text-[var(--mut)] data-[state=active]:bg-[var(--card)] data-[state=active]:text-[var(--fg)] data-[state=active]:shadow-[0_1px_2px_rgba(0,0,0,0.14)] transition-all cursor-pointer border-0 shadow-none ring-0"
        >
          Regular
        </TabsTrigger>
        <TabsTrigger
          value="shuttle"
          className="flex-1 h-9 rounded-[10px] text-[14px] font-medium text-[var(--mut)] data-[state=active]:bg-[var(--card)] data-[state=active]:text-[var(--fg)] data-[state=active]:shadow-[0_1px_2px_rgba(0,0,0,0.14)] transition-all cursor-pointer border-0 shadow-none ring-0"
        >
          Shuttle
        </TabsTrigger>
        <TabsTrigger
          value="friday"
          className="flex-1 h-9 rounded-[10px] text-[14px] font-medium text-[var(--mut)] data-[state=active]:bg-[var(--card)] data-[state=active]:text-[var(--fg)] data-[state=active]:shadow-[0_1px_2px_rgba(0,0,0,0.14)] transition-all cursor-pointer border-0 shadow-none ring-0"
        >
          Friday
        </TabsTrigger>
      </TabsList>
    </div>
  );
}
