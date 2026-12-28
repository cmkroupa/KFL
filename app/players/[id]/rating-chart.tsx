"use client";

import { useState, type PointerEvent } from "react";

const W = 400;
const H = 150;
const LEFT = 36;
const RIGHT = 8;
const Y = 24;

export default function RatingChart({ ratings }: { ratings: number[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const active = hovered ?? ratings.length - 1;

  const min = Math.min(...ratings);
  const max = Math.max(...ratings);
  const x = (i: number) =>
    LEFT + (i / (ratings.length - 1)) * (W - LEFT - RIGHT);
  const y = (rating: number) =>
    max === min ? H / 2 : H - Y - ((rating - min) / (max - min)) * (H - Y * 2);

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(
      ((px - LEFT) / (W - LEFT - RIGHT)) * (ratings.length - 1),
    );
    setHovered(Math.min(Math.max(i, 0), ratings.length - 1));
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full touch-pan-y"
      role="img"
      aria-label={`Rating over ${ratings.length - 1} games, from ${ratings[0]} to ${ratings.at(-1)}. Lowest ${min}, highest ${max}.`}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerMove}
      onPointerLeave={() => setHovered(null)}
    >
      {[...new Set([max, min])].map((rating) => (
        <g key={rating}>
          <line
            x1={LEFT}
            x2={W - RIGHT}
            y1={y(rating)}
            y2={y(rating)}
            className="stroke-gray"
          />
          <text
            x={LEFT - 6}
            y={y(rating) + 4}
            textAnchor="end"
            className="fill-navy/60 text-[11px] tabular-nums"
          >
            {rating}
          </text>
        </g>
      ))}
      {hovered !== null && (
        <line
          x1={x(active)}
          x2={x(active)}
          y1={Y}
          y2={H - Y}
          className="stroke-dark-gray"
        />
      )}
      <polyline
        points={ratings.map((rating, i) => `${x(i)},${y(rating)}`).join(" ")}
        className="fill-none stroke-blue stroke-2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle
        cx={x(active)}
        cy={y(ratings[active])}
        r={5}
        className="fill-blue stroke-white stroke-2"
      />
      {hovered !== null && (
        <text
          x={Math.min(Math.max(x(active), LEFT + 14), W - RIGHT - 14)}
          y={y(ratings[active]) - 12}
          textAnchor="middle"
          className="fill-navy text-[13px] font-bold tabular-nums"
        >
          {ratings[active]}
        </text>
      )}
    </svg>
  );
}
