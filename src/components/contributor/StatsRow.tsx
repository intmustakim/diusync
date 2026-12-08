import { Crown, GraduationCap, Sparkles, Users } from "lucide-react";

interface StatsRowProps {
  totalCount: number;
  leadsCount: number;
  advisorsCount: number;
  departmentsCount: number;
}

export function StatsRow({
  totalCount,
  leadsCount,
  advisorsCount,
  departmentsCount,
}: StatsRowProps) {
  return (
    <div className="st4">
      <div className="st4-cell">
        <div className="st4-top">
          <span>Active Roster</span>
          <span className="st4-ic">
            <Users className="w-3.5 h-3.5" />
          </span>
        </div>
        <div>
          <b>{totalCount}</b>
          <span className="st4-cap">Verified team members</span>
        </div>
      </div>

      <div className="st4-cell">
        <div className="st4-top">
          <span>Project Leads</span>
          <span className="st4-ic">
            <Crown className="w-3.5 h-3.5" />
          </span>
        </div>
        <div>
          <b>{leadsCount}</b>
          <span className="st4-cap">Architecture &amp; core</span>
        </div>
      </div>

      <div className="st4-cell">
        <div className="st4-top">
          <span>Mentorship</span>
          <span className="st4-ic">
            <GraduationCap className="w-3.5 h-3.5" />
          </span>
        </div>
        <div>
          <b>{advisorsCount}</b>
          <span className="st4-cap">Faculty advisors</span>
        </div>
      </div>

      <div className="st4-cell">
        <div className="st4-top">
          <span>Interdepartmental</span>
          <span className="st4-ic">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
        </div>
        <div>
          <b>{Math.max(1, departmentsCount)}</b>
          <span className="st4-cap">DIU departments represented</span>
        </div>
      </div>
    </div>
  );
}
