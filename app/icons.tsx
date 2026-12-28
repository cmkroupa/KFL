// The winning team.
export function Crown({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 20"
      className={`w-6 fill-gold stroke-gold stroke-2 ${className}`}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 4l5 5 5-7 5 7 5-5-2 14H4z" />
    </svg>
  );
}

function Flame() {
  return (
    <svg viewBox="0 0 20 24" className="h-[0.85em] shrink-0" aria-hidden="true">
      <path
        className="fill-red"
        d="M11 0c1 5 8 8 8 15a9 9 0 0 1-18 0c0-4 2-6 4-9 0 2 1 3 2 4 2-3 4-6 4-10z"
      />
      <path
        className="fill-gold"
        d="M10.5 11c.5 3 4 4 4 7.5a4.5 4.5 0 0 1-9 0c0-2 1-3 2-4 .5 1 1 1 1.5 1.5 1-1.5 1.5-3 1.5-5z"
      />
    </svg>
  );
}

function Snowflake() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[0.85em] shrink-0 fill-none stroke-blue stroke-2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <path
          key={angle}
          d="M12 12V2M9 3.5l3 3 3-3"
          transform={`rotate(${angle} 12 12)`}
        />
      ))}
    </svg>
  );
}

// A flame and wins in a row, or a snowflake and losses in a row.
export function Streak({ streak }: { streak: number }) {
  return (
    <span className="inline-flex items-center gap-1 align-top">
      {streak > 0 ? <Flame /> : <Snowflake />}
      {Math.abs(streak)}
      <span className="sr-only">
        {streak > 0 ? "wins in a row" : "losses in a row"}
      </span>
    </span>
  );
}

// "#3 ▲2" after moving up two places, or just "#3".
export function Rank({ before, after }: { before: number; after: number }) {
  const moved = before - after;
  return (
    <>
      #{after}
      {moved !== 0 && (
        <span
          className={`ml-1 font-semibold ${moved > 0 ? "text-blue" : "text-red"}`}
        >
          <svg
            viewBox="0 0 10 8"
            className={`mr-0.5 inline w-2 fill-current align-baseline ${moved > 0 ? "" : "rotate-180"}`}
            aria-hidden="true"
          >
            <path d="M5 0l5 8H0z" />
          </svg>
          <span className="sr-only">{moved > 0 ? "up " : "down "}</span>
          {Math.abs(moved)}
        </span>
      )}
    </>
  );
}

// `percent` of the bar is dark, and the rest is gray.
export function SplitBar({ percent }: { percent: number }) {
  return (
    <div className="flex h-1.5 gap-0.5" aria-hidden="true">
      {percent > 0 && (
        <div
          className="rounded-full bg-navy"
          style={{ width: `${percent}%` }}
        />
      )}
      {percent < 100 && <div className="flex-1 rounded-full bg-dark-gray" />}
    </div>
  );
}

const medals = ["fill-gold", "fill-silver", "fill-bronze"];

// A gold, silver or bronze medal, or just the number from 4th down.
export function Medal({ rank }: { rank: number }) {
  return (
    <div className="shrink-0">
      <span className="sr-only">Rank {rank}</span>
      {rank <= medals.length ? (
        <svg viewBox="0 0 40 54" className="h-16" aria-hidden="true">
          <path className="fill-red" d="M4 0h11l10 24H14z" />
          <path className="fill-blue" d="M36 0H25L15 24h11z" />
          <circle className={medals[rank - 1]} cx="20" cy="35" r="19" />
          <circle
            className="fill-none stroke-white/60 stroke-[1.5]"
            cx="20"
            cy="35"
            r="15"
          />
          <text
            className="fill-navy text-[20px] font-extrabold"
            x="20"
            y="42"
            textAnchor="middle"
          >
            {rank}
          </text>
        </svg>
      ) : (
        <div
          className="flex h-16 items-center text-4xl font-extrabold text-navy/40"
          aria-hidden="true"
        >
          {rank}
        </div>
      )}
    </div>
  );
}
