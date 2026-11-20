import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { IconTile } from "./IconTile";
import { Tag } from "./Tag";
import { cn } from "@/lib/utils";

export interface ServiceCardProps {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  tags?: string[];
  external?: boolean;
  className?: string;
}

export function ServiceCard({
  href,
  icon,
  title,
  description,
  tags = [],
  external = false,
  className,
}: ServiceCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3 mb-4 sm:mb-6">
        <IconTile>{icon}</IconTile>
        <span className="w-8 h-8 rounded-full border border-[var(--border)] flex items-center justify-center text-[var(--muted)] shrink-0 transition-colors duration-200 group-hover:bg-[var(--fg)] group-hover:text-[var(--bg)] group-hover:border-[var(--fg)]">
          <ArrowUpRight className="w-4 h-4" />
        </span>
      </div>

      <h3 className="text-[16.5px] sm:text-[18px] font-semibold text-[var(--fg)] tracking-[-0.02em] leading-snug mb-1.5">
        {title}
      </h3>

      <p className="text-[13px] sm:text-[14px] text-[var(--muted)] leading-[1.5] mb-4">
        {description}
      </p>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-auto pt-2">
          {tags.map((t) => (
            <Tag key={t} variant="sub">
              {t}
            </Tag>
          ))}
        </div>
      )}
    </>
  );

  const cardClasses = cn(
    "group flex flex-col p-4 sm:p-5 md:p-6 rounded-[18px] border border-[var(--border)] bg-[var(--card)] transition-all duration-200",
    "hover:border-[var(--fg)] hover:-translate-y-0.5 hover:shadow-md",
    "w-full h-full text-left",
    className
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cardClasses}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={cardClasses}>
      {content}
    </Link>
  );
}
