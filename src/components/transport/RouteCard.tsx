import React from "react";
import { ChevronDown } from "lucide-react";
import { AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { RouteDetails, Route } from "./RouteDetails";

interface RouteCardProps {
  route: Route;
  index: number;
  formatTime: (timeStr: string) => string;
}

function formatRouteTitle(name: string) {
  const tokens = name.split(/\s*(<>|>)\s*/);
  const elements: React.ReactNode[] = [];
  tokens.forEach((token, idx) => {
    if (idx > 0) elements.push(" ");
    if (token === "<>") {
      elements.push(<i key={idx} className="ar">↔</i>);
    } else if (token === ">") {
      elements.push(<i key={idx} className="ar">→</i>);
    } else {
      elements.push(token);
    }
  });
  return elements;
}

export function RouteCard({ route, index, formatTime }: RouteCardProps) {
  const prefix =
    route.tag === "shuttle_road"
      ? "S"
      : route.tag === "friday_road"
      ? "F"
      : "R";
  const code = `${prefix}${index + 1}`;

  const stopCount =
    route.stops && route.stops.length > 0
      ? route.stops.length
      : route.name.split(/\s*(?:<>|>)\s*/).filter(Boolean).length;

  const serviceLabel =
    route.service_name ||
    (prefix === "S"
      ? "Shuttle Service"
      : prefix === "F"
      ? "Friday Service"
      : "Regular Service");

  return (
    <AccordionItem
      value={route.id.toString()}
      className="rt border-b-0 overflow-hidden"
    >
      <AccordionTrigger className="rt-trigger hover:no-underline [&>svg:last-child]:hidden">
        {/* Left: Route code tile */}
        <span className="rn">{code}</span>

        {/* Middle: Route info */}
        <span className="rx">
          <small>
            {serviceLabel} · {stopCount} {stopCount === 1 ? "stop" : "stops"}
          </small>
          <b>{formatRouteTitle(route.name)}</b>
        </span>

        {/* Right: Chevron */}
        <ChevronDown className="i cv" strokeWidth={1.7} />
      </AccordionTrigger>

      <AccordionContent className="p-0 border-0">
        <RouteDetails route={route} formatTime={formatTime} />
      </AccordionContent>
    </AccordionItem>
  );
}
