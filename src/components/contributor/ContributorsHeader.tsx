import { Users } from "lucide-react";

export function ContributorsHeader() {
  return (
    <div className="ph">
      <span className="ey">
        <Users className="w-[18px] h-[18px]" />
        Contributors &amp; maintainers
      </span>
      <h1>The people behind DIU Sync</h1>
      <p>
        An open community initiative by students and faculty mentors dedicated to making university schedules and academic tools clean, fast, and accessible.
      </p>
    </div>
  );
}
