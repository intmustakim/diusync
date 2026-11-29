import React from "react";
import { GraduationCap } from "lucide-react";

export function PageHeader() {
  return (
    <div className="fd-h">
      <span className="fd-ey">
        <GraduationCap className="i w-[19px] h-[19px]" strokeWidth={1.7} />
        DIU faculty directory
      </span>
      <h1>
        Our <mark>faculty</mark>
      </h1>
      <p className="fd-ld">
        Meet the educators and researchers guiding our students across all academic departments.
      </p>
    </div>
  );
}
