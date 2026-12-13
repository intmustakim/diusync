import React from "react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

export function TransportTabsList() {
  return (
    <TabsList className="tr-tb" aria-label="Service">
      <TabsTrigger value="regular">Regular</TabsTrigger>
      <TabsTrigger value="shuttle">Shuttle</TabsTrigger>
      <TabsTrigger value="friday">Friday</TabsTrigger>
    </TabsList>
  );
}
