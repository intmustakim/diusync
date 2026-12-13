import React from "react";
import { Check } from "lucide-react";

export function KeyGuidelines() {
  return (
    <div className="tr-kg">
      <h3>Key guidelines for daily bus commuters</h3>
      <ul>
        <li>
          <span className="ck">
            <Check className="i" />
          </span>
          <div>
            <b>Be at stoppages 10 minutes early</b>
            <p>
              Traffic fluctuations along the Mirpur-Beribadh and
              Abdullahpur-Ashulia highways mean departure timings are strictly
              maintained.
            </p>
          </div>
        </li>

        <li>
          <span className="ck">
            <Check className="i" />
          </span>
          <div>
            <b>Friday &amp; holiday schedules differ</b>
            <p>
              Friday schedules are tailored specifically for evening and
              executive programs, with distinct departure windows compared to
              regular weekdays (Saturday to Thursday).
            </p>
          </div>
        </li>

        <li>
          <span className="ck">
            <Check className="i" />
          </span>
          <div>
            <b>Campus shuttle service</b>
            <p>
              For students residing near Ashulia, Savar, or local student
              residences, high-frequency shuttle loops connect local bus stops
              directly to the Academic Building and Knowledge Tower.
            </p>
          </div>
        </li>

        <li>
          <span className="ck">
            <Check className="i" />
          </span>
          <div>
            <b>Lost &amp; found on buses</b>
            <p>
              If you accidentally leave personal belongings, notebooks, or
              student ID cards on a bus, report it immediately to the DIU Central
              Transport Office located near the Main Gate.
            </p>
          </div>
        </li>
      </ul>
    </div>
  );
}
