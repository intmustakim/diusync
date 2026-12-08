import { Code2, CheckCircle2, Award } from "lucide-react";

export function InfoTrio() {
  return (
    <div className="in3">
      <div className="gc">
        <div className="gc-top">
          <span className="ic">
            <Code2 className="w-[18px] h-[18px]" />
          </span>
          <span className="gc-num">01</span>
        </div>
        <h3>Open source spirit</h3>
        <p>
          Built transparently for students by students. No paywalls, no clutter — strictly focused on fast, reliable campus utilities.
        </p>
      </div>

      <div className="gc">
        <div className="gc-top">
          <span className="ic">
            <CheckCircle2 className="w-[18px] h-[18px]" />
          </span>
          <span className="gc-num">02</span>
        </div>
        <h3>Verified routines &amp; data</h3>
        <p>
          Department coordinators and CRs help verify class shifts, room updates, and faculty counseling hours every semester.
        </p>
      </div>

      <div className="gc">
        <div className="gc-top">
          <span className="ic">
            <Award className="w-[18px] h-[18px]" />
          </span>
          <span className="gc-num">03</span>
        </div>
        <h3>Community recognition</h3>
        <p>
          Every developer, designer, QA tester, and campus coordinator is permanently credited right here on the DIU Sync wall.
        </p>
      </div>
    </div>
  );
}
