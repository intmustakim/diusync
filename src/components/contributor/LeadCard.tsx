"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  Crown,
  Building2,
  GraduationCap,
  Zap,
  Layers,
  Database,
  Smartphone,
  ExternalLink,
  Send,
  Briefcase,
} from "lucide-react";
import type { Contributor } from "@/lib/types";
import { GithubIcon, LinkedinIcon } from "./Icons";
import { normalizeMediaUrl } from "@/lib/utils";

interface LeadCardProps {
  person: Contributor;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function LeadCard({ person }: LeadCardProps) {
  const [imageError, setImageError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(() => normalizeMediaUrl(person.imageUrl));

  useEffect(() => {
    setImageError(false);
    setCurrentSrc(normalizeMediaUrl(person.imageUrl));
  }, [person.imageUrl]);

  const initials = getInitials(person.name);

  const skills =
    person.skills && person.skills.length > 0
      ? person.skills
      : [
          { icon: "zap", label: "Routine Engine" },
          { icon: "layers", label: "UI Architecture" },
          { icon: "db", label: "Realtime DB" },
          { icon: "phone", label: "Mobile PWA" },
        ];

  const renderSkillIcon = (iconName: string) => {
    switch (iconName) {
      case "zap":
        return <Zap className="w-3.5 h-3.5" />;
      case "layers":
        return <Layers className="w-3.5 h-3.5" />;
      case "db":
        return <Database className="w-3.5 h-3.5" />;
      case "phone":
        return <Smartphone className="w-3.5 h-3.5" />;
      default:
        return <Zap className="w-3.5 h-3.5" />;
    }
  };

  return (
    <article className="lead">
      <span className="av on">
        {currentSrc && !imageError ? (
          <Image
            src={currentSrc}
            alt={person.name}
            fill
            sizes="(max-width: 720px) 100px, 144px"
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

      <div>
        <h3>
          {person.name}
          <span className="bg2">
            <Crown className="w-3.5 h-3.5" />
            {person.role}
          </span>
        </h3>

        <div className="mt2">
          <span>
            <Building2 className="w-3.5 h-3.5" />
            {person.department || "SWE"}
          </span>
          {person.batch && (
            <span>
              <GraduationCap className="w-3.5 h-3.5" />
              {person.batch}
            </span>
          )}
          {person.designation && (
            <span>
              <Briefcase className="w-3.5 h-3.5" />
              {person.designation}
            </span>
          )}
        </div>

        <p className="lead-quote">
          {person.quote ||
            person.description ||
            "Learn the fundamentals, build with purpose, and lead with innovation."}
        </p>

        <div className="sk">
          {skills.map((skill, idx) => (
            <span key={idx}>
              {renderSkillIcon(skill.icon)}
              {skill.label}
            </span>
          ))}
        </div>

        <div className="ac">
          {person.githubUrl && (
            <a
              className="btn"
              href={person.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${person.name}'s GitHub`}
            >
              <GithubIcon className="w-4 h-4" />
              GitHub
            </a>
          )}
          {person.linkedinUrl && (
            <a
              className="btn"
              href={person.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${person.name}'s LinkedIn`}
            >
              <LinkedinIcon className="w-4 h-4" />
              LinkedIn
            </a>
          )}
          {person.portfolioUrl && (
            <a
              className="btn"
              href={person.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${person.name}'s Portfolio`}
            >
              <ExternalLink className="w-4 h-4" />
              Portfolio
            </a>
          )}
          <a
            className="btn"
            href={person.messageUrl || "mailto:contact@diusync.com"}
            target={person.messageUrl?.startsWith("http") ? "_blank" : undefined}
            rel={person.messageUrl?.startsWith("http") ? "noopener noreferrer" : undefined}
            aria-label={`Message ${person.name}`}
          >
            <Send className="w-4 h-4" />
            Contact
          </a>
        </div>
      </div>
    </article>
  );
}
