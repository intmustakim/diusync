import Link from "next/link";
import { ArrowDownRight, Sparkles, Users } from "lucide-react";

interface ContributorsHeaderProps {
  totalMembers: number;
  departments: string[];
  activeApplySlug?: string | null;
}

export function ContributorsHeader({
  totalMembers,
  departments,
  activeApplySlug,
}: ContributorsHeaderProps) {
  const applyHref = activeApplySlug
    ? `/contributor/form/${activeApplySlug}`
    : "/contact";

  return (
    <div className="c-hero">
      <span className="ey-pill">
        <span className="ey-dot" />
        <Users className="w-[15px] h-[15px]" />
        Contributors &amp; maintainers
      </span>

      <div className="c-hero-grid">
        <div>
          <h1>The people building DIU Sync</h1>
          <p className="c-hero-sub">
            An open community initiative by students and faculty mentors across Daffodil International University — keeping routines, academic tools, and campus utilities fast, reliable, and free for everyone.
          </p>

          <div className="c-hero-actions">
            <Link href={applyHref} className="c-btn p">
              <Sparkles className="w-4 h-4" />
              {activeApplySlug ? "Apply to Contribute" : "Join the Team"}
            </Link>
            <a href="#directory" className="c-btn">
              Browse Directory
              <ArrowDownRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        <aside className="c-hero-side" aria-label="Interdepartmental community">
          <span className="c-hero-side-title">
            {totalMembers} active builders across DIU
          </span>
          <div className="c-hero-depts">
            {(departments.length > 0 ? departments.slice(0, 6) : ["SWE", "CSE", "F&B"]).map(
              (dept) => (
                <span key={dept}>{dept}</span>
              )
            )}
            {departments.length > 6 && (
              <span>+{departments.length - 6} more</span>
            )}
          </div>
          <p>
            Routine verification, QA testing, UI design, and parser engineering powered transparently by campus contributors.
          </p>
        </aside>
      </div>
    </div>
  );
}
