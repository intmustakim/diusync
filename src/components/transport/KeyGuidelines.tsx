import React from "react";
import { Check } from "lucide-react";

export function KeyGuidelines() {
  return (
    <div className="kg">
      <h3>Key guidelines for daily bus commuters</h3>
      <ul>
        <li>
          <Check className="i" strokeWidth={1.7} />
          <span>
            <b>Be at stoppages 10 minutes early</b>
            Traffic fluctuations along the Mirpur-Beribadh and Abdullahpur-Ashulia highways mean departure timings are strictly maintained.
          </span>
        </li>

        <li>
          <Check className="i" strokeWidth={1.7} />
          <span>
            <b>Friday &amp; holiday schedules differ</b>
            Friday schedules are tailored specifically for evening and executive programs, with distinct departure windows compared to regular weekdays (Saturday to Thursday).
          </span>
        </li>

        <li>
          <Check className="i" strokeWidth={1.7} />
          <span>
            <b>Campus shuttle service</b>
            For students residing near Ashulia, Savar, or local student residences, high-frequency shuttle loops connect local bus stops directly to the Academic Building and Knowledge Tower.
          </span>
        </li>

        <li>
          <Check className="i" strokeWidth={1.7} />
          <span>
            <b>Lost &amp; found on buses</b>
            If you accidentally leave personal belongings, notebooks, or student ID cards on a bus, report it immediately to the DIU Central Transport Office located near the Main Gate.
          </span>
        </li>
      </ul>
    </div>
  );
}
