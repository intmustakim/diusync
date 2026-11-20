import { Code2, CheckCircle2, Award } from "lucide-react";

export function InfoTrio() {
  return (
    <div className="in3">
      <div className="gc">
        <span className="ic">
          <Code2 className="w-[18px] h-[18px]" />
        </span>
        <h3>Open source spirit</h3>
        <p>
          Built transparently for students by students. No paywalls, no clutter, strictly focused on campus utilities.
        </p>
      </div>

      <div className="gc">
        <span className="ic">
          <CheckCircle2 className="w-[18px] h-[18px]" />
        </span>
        <h3>Verified routines</h3>
        <p>
          Class representatives help verify section shifts, room updates, and counseling hours to keep routines reliable.
        </p>
      </div>

      <div className="gc">
        <span className="ic">
          <Award className="w-[18px] h-[18px]" />
        </span>
        <h3>Community recognition</h3>
        <p>
          Every developer, contributor, and tester is permanently credited on this directory.
        </p>
      </div>
    </div>
  );
}
