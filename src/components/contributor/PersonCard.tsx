"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  Building2,
  GraduationCap,
  Code2,
  Bug,
  ExternalLink,
  Send,
  ShieldCheck,
} from "lucide-react";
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

  const renderRoleIcon = () => {
    const r = (person.role || "").toLowerCase();
    if (person.roleIcon === "cap" || person.isAdvisor || r.includes("advisor")) {
      return <GraduationCap className="w-3.5 h-3.5" />;
    }
    if (person.roleIcon === "bug" || r.includes("bug") || r.includes("tester") || r.includes("qa")) {
      return <Bug className="w-3.5 h-3.5" />;
    }
    return <Code2 className="w-3.5 h-3.5" />;
  };

  return (
    <article className="pc">
      <div>
        <div className="top">
          <span className="av on">
            {currentSrc && !imageError ? (
              <Image
                src={currentSrc}
                alt={person.name}
                fill
                sizes="58px"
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
            <div className="pc-role-pill">
              {renderRoleIcon()}
              <span>{person.role}</span>
            </div>
          </div>
        </div>

        {(person.description || person.quote) && (
          <p className="pc-bio">{person.description || person.quote}</p>
        )}

        {(person.department || person.batch || person.designation) && (
          <div className="mt3">
            {person.department && (
              <span className="pc-meta-chip">
                <Building2 className="w-3 h-3" />
                {person.department}
              </span>
            )}
            {(person.batch || person.designation) && (
              <span className="pc-meta-chip">
                {person.batch || person.designation}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="ic2">
        <div className="pc-links">
          {person.githubUrl && (
            <a
              className="ib"
              href={person.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${person.name}'s GitHub`}
              title="GitHub"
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
              title="LinkedIn"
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
              title="Portfolio"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          {person.messageUrl && (
            <a
              className="ib"
              href={person.messageUrl}
              target={person.messageUrl.startsWith("http") ? "_blank" : undefined}
              rel={person.messageUrl.startsWith("http") ? "noopener noreferrer" : undefined}
              aria-label={`Contact ${person.name}`}
              title="Social / Contact"
            >
              <Send className="w-4 h-4" />
            </a>
          )}
        </div>

        <span className="pc-status">
          <ShieldCheck className="w-3.5 h-3.5" />
          Verified
        </span>
      </div>
    </article>
  );
}
