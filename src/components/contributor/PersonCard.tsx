"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { GraduationCap, Code2, Bug, ExternalLink } from "lucide-react";
import type { Contributor } from "@/lib/types";
import { GithubIcon, LinkedinIcon } from "./Icons";
import { normalizeMediaUrl } from "@/lib/utils";

interface PersonCardProps {
  person: Contributor;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function PersonCard({ person }: PersonCardProps) {
  const [imageError, setImageError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(() => normalizeMediaUrl(person.imageUrl));

  useEffect(() => {
    setImageError(false);
    setCurrentSrc(normalizeMediaUrl(person.imageUrl));
  }, [person.imageUrl]);

  const initials = getInitials(person.name);

  // Role icon determination
  const renderRoleIcon = () => {
    if (person.roleIcon === "cap" || person.isAdvisor || person.role?.toLowerCase().includes("advisor")) {
      return <GraduationCap className="w-3.5 h-3.5" />;
    }
    if (
      person.roleIcon === "bug" ||
      person.role?.toLowerCase().includes("bug") ||
      person.role?.toLowerCase().includes("tester")
    ) {
      return <Bug className="w-3.5 h-3.5" />;
    }
    return <Code2 className="w-3.5 h-3.5" />;
  };

  const metaString = [person.department, person.batch || person.designation]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="pc">
      <div className="top">
        <span className="av">
          {currentSrc && !imageError ? (
            <Image
              src={currentSrc}
              alt={person.name}
              fill
              sizes="56px"
              className="object-cover"
              onError={() => {
                if (currentSrc.startsWith("/image/")) {
                  const filename = currentSrc.replace("/image/", "");
                  const parts = filename.split(".");
                  const id = parts[0];
                  const ext = parts[1] || "jpg";
                  if (id.length <= 16 && !id.startsWith("community_")) {
                    const fallbackUrl = `https://i.ibb.co/${id}/image.${ext}`;
                    if (currentSrc !== fallbackUrl) {
                      setCurrentSrc(fallbackUrl);
                      return;
                    }
                  }
                }
                setCurrentSrc("/fallback-avatar.svg");
              }}
              unoptimized
            />
          ) : (
            <span>{initials}</span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <b className="truncate">{person.name}</b>
          <small>
            {renderRoleIcon()}
            {person.role}
          </small>
        </div>
      </div>

      <div className="mt3">{metaString}</div>

      <div className="ic2">
        {person.githubUrl && (
          <a
            className="ib"
            href={person.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${person.name}'s GitHub`}
          >
            <GithubIcon className="w-4 h-4" />
          </a>
        )}
        {person.linkedinUrl && (
          <a
            className="ib"
            href={person.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${person.name}'s LinkedIn`}
          >
            <LinkedinIcon className="w-4 h-4" />
          </a>
        )}
        {person.portfolioUrl && (
          <a
            className="ib"
            href={person.portfolioUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${person.name}'s Portfolio`}
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    </div>
  );
}
