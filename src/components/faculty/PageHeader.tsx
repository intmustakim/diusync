import React from "react";
import { GraduationCap } from "lucide-react";

export function PageHeader() {
  return (
    <div className="ph">
      <span className="ey">
        <GraduationCap className="i" strokeWidth={1.7} />
        DIU faculty directory
      </span>
      <h1>Our Faculty</h1>
      <p>Meet the educators and researchers guiding our students across all academic departments.</p>
    </div>
  );
}
