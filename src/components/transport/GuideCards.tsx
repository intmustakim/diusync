import React from "react";
import { Bus, Clock, ShieldCheck } from "lucide-react";

export function GuideCards() {
  return (
    <>
      {/* Section Header */}
      <div className="gh">
        <span className="ey">
          <Bus className="i" strokeWidth={1.7} />
          Campus commuter guide
        </span>
        <h2>
          Daffodil International University (DIU) Transport &amp; Shuttle System
        </h2>
        <p>
          A complete operational guide for students, faculty, and administrative staff traveling to and from DIU Smart City Campus, Ashulia.
        </p>
      </div>

      {/* 3 Pillar Info Cards */}
      <div className="gcs">
        {/* Card 1 */}
        <div className="gc">
          <span className="ic">
            <Bus className="i" strokeWidth={1.7} />
          </span>
          <h3>Extensive route coverage</h3>
          <p>
            More than 50 university buses operate daily, connecting Uttara, Mirpur, Dhanmondi, Farmgate, Motijheel, and Gazipur directly to the permanent campus.
          </p>
        </div>

        {/* Card 2 */}
        <div className="gc">
          <span className="ic">
            <Clock className="i" strokeWidth={1.7} />
          </span>
          <h3>Timed slot departures</h3>
          <p>
            Morning buses depart between 6:40 AM and 7:45 AM from designated city hubs to arrive ahead of 8:30 AM classes. Return trips run continuously from 1:30 PM to 5:45 PM.
          </p>
        </div>

        {/* Card 3 */}
        <div className="gc">
          <span className="ic">
            <ShieldCheck className="i" strokeWidth={1.7} />
          </span>
          <h3>Safety &amp; etiquette</h3>
          <p>
            Students must carry their valid university Student ID and RFID Transport Pass. Priority seating is reserved for female students, faculty members, and senior staff.
          </p>
        </div>
      </div>
    </>
  );
}
