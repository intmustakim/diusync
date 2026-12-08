import Link from "next/link";
import { GitPullRequest, Send, Bug, Sparkles } from "lucide-react";

interface GetInvolvedCtaProps {
  activeApplySlug?: string | null;
}

const OPEN_ROLES = [
  "Routine Contributor",
  "Department Coordinator",
  "Bug Hunter & QA",
  "UI/UX Designer",
  "Frontend Contributor",
  "Content & Moderator",
];

export function GetInvolvedCta({ activeApplySlug }: GetInvolvedCtaProps) {
  const applyHref = activeApplySlug
    ? `/contributor/form/${activeApplySlug}`
    : "/contact";

  return (
    <div id="get-involved" className="c-cta">
      <div>
        <small>
          <GitPullRequest className="w-3.5 h-3.5" />
          Open Recruitment · All Departments
        </small>
        <h2>Want to build with DIU Sync?</h2>
        <p>
          Whether you track routines, hunt bugs, design interfaces, or coordinate your department, beginners are welcome — grow real experience while helping thousands of students.
        </p>

        <div className="c-cta-roles">
          {OPEN_ROLES.map((role) => (
            <span key={role}>{role}</span>
          ))}
        </div>
      </div>

      <div className="c-cta-actions">
        <Link className="c-cta-btn solid" href={applyHref}>
          {activeApplySlug ? (
            <>
              <Sparkles className="w-4 h-4" />
              Apply Now
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Contact Team
            </>
          )}
        </Link>
        <Link className="c-cta-btn outline" href="/bug">
          <Bug className="w-4 h-4" />
          Report an issue
        </Link>
      </div>
    </div>
  );
}
