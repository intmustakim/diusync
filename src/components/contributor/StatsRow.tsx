interface StatsRowProps {
  totalCount: number;
  leadsCount: number;
  advisorsCount: number;
}

export function StatsRow({ totalCount, leadsCount, advisorsCount }: StatsRowProps) {
  return (
    <div className="st4">
      <div>
        <b>{totalCount}</b>
        <span>Contributors</span>
      </div>
      <div>
        <b>{leadsCount}</b>
        <span>Project leads</span>
      </div>
      <div>
        <b>{advisorsCount}</b>
        <span>Advisors</span>
      </div>
      <div>
        <b>100%</b>
        <span>Student powered</span>
      </div>
    </div>
  );
}
