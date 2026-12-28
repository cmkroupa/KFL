import type { ReactNode } from "react";
import Link from "next/link";
import { Streak } from "../icons";
import { getStats, type ScoreRow } from "../stats";

type Player = { id: number; name: string; elo: number };

// Win rate needs this many games, so nobody leads after one lucky win.
const MIN_GAMES = 5;

const percent = (n: number) => `${Math.round(n * 100)}%`;

export default function LeagueStats({
  players,
  scores,
  gamemode,
}: {
  players: Player[];
  scores: ScoreRow[];
  gamemode: "1v1" | "2v2";
}) {
  const all = players.map((player) => ({
    ...player,
    ...getStats(scores, player.id, player.elo),
  }));
  type Stats = (typeof all)[number];

  // Changes with every game, so ties aren't always won by the same player.
  const tiebreaker = scores.at(-1)?.gameId ?? 0;

  // Whoever has the most, or nobody if it's all 0.
  function leader(
    label: string,
    value: (p: Stats) => number,
    format: (n: number) => ReactNode = String,
    minGames = 1,
  ) {
    const eligible = all.filter(
      (p) => p.games.length >= minGames && value(p) > 0,
    );
    if (eligible.length === 0) return [];
    const most = Math.max(...eligible.map(value));
    const tied = eligible.filter((p) => value(p) === most);
    const player = tied[tiebreaker % tied.length];
    return [{ label, player, value: format(most) }];
  }

  const leaders = [
    ...leader(
      "Win Rate",
      (p) => p.wins / p.games.length,
      percent,
      MIN_GAMES,
    ),
    ...leader("Win Streak", (p) => p.streak, (n) => <Streak streak={n} />),
    ...leader("Loss Streak", (p) => -p.streak, (n) => <Streak streak={-n} />),
    ...leader("Goals", (p) => p.goals),
  ];

  if (leaders.length === 0) return null;

  return (
    <section className="mb-8">
      <h2 className="sr-only">League Stats</h2>
      <ul className="grid auto-cols-fr grid-flow-col divide-x divide-gray">
        {leaders.map(({ label, player, value }) => (
          <li key={label} className="min-w-0 px-0.5 text-center">
            <Link
              href={`/players/${player.id}?mode=${gamemode}`}
              className="block hover:opacity-60"
            >
              <div className="whitespace-nowrap text-xs tracking-tight text-navy/60">
                {label}
              </div>
              <div className="truncate text-lg font-extrabold">{player.name}</div>
              <div className="font-semibold tabular-nums text-navy/60">
                {value}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
