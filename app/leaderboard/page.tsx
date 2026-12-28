import { db } from "@/db";
import { usersTable } from "@/db/schema";
import Link from "next/link";
import { Suspense } from "react";
import { getRanking, getScores } from "../stats";
import LeagueStats from "./league-stats";

// 1st, 2nd, 3rd. `order-*` puts 1st in the middle.
const podium = [
  { order: "order-2", block: "h-36 bg-gold" },
  { order: "order-1", block: "h-28 bg-silver" },
  { order: "order-3", block: "h-20 bg-bronze" },
];

async function Leaderboard({
  searchParams,
}: {
  searchParams: Promise<{ mode: string }>;
}) {
  const { mode } = await searchParams;
  const gamemode = mode === "2v2" ? "2v2" : "1v1";
  const { userElo, userWin, userLoss } =
    mode === "2v2"
      ? {
          userElo: usersTable.elo_2v2,
          userWin: usersTable.win_2v2,
          userLoss: usersTable.loss_2v2,
        }
      : {
          userElo: usersTable.elo_1v1,
          userWin: usersTable.win_1v1,
          userLoss: usersTable.loss_1v1,
        };

  const [unranked, scores] = await Promise.all([
    db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        elo: userElo,
        wins: userWin,
        losses: userLoss,
      })
      .from(usersTable),
    getScores(gamemode),
  ]);
  const players = getRanking(unranked, scores).map(
    (id) => unranked.find((p) => p.id === id)!,
  );

  return (
    <div className="px-5 pt-5">
      <LeagueStats players={players} scores={scores} gamemode={gamemode} />

      <h2 className="sr-only">Rankings</h2>
      <ol className="mx-auto mb-8 flex max-w-md items-end justify-center gap-2">
        {players.slice(0, 3).map((p, i) => (
          <li
            key={p.id}
            className={`${podium[i].order} min-w-0 flex-1 text-center`}
          >
            <Link
              href={`/players/${p.id}?mode=${gamemode}`}
              className="block hover:opacity-60"
            >
              <div className="truncate text-lg font-bold leading-tight">
                {p.name}
              </div>
              <div className="mb-2 text-xs text-navy/60">
                {p.wins}-{p.losses}
              </div>
              <div
                className={`${podium[i].block} flex flex-col items-center justify-center rounded-t-xl`}
              >
                <div className="text-3xl font-extrabold leading-tight">
                  {i + 1}
                </div>
                <div className="font-semibold tabular-nums">{p.elo}</div>
              </div>
            </Link>
          </li>
        ))}
      </ol>

      <ol start={4} className="divide-y divide-gray">
        {players.slice(3).map((p, i) => (
          <li key={p.id}>
            <Link
              href={`/players/${p.id}?mode=${gamemode}`}
              className="flex items-center py-3 pr-4 hover:bg-gray"
            >
              <span className="w-12 shrink-0 text-center font-semibold">
                {i + 4}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-bold leading-tight">
                  {p.name}
                </div>
                <div className="text-xs text-navy/60">
                  {p.wins}-{p.losses}
                </div>
              </div>
              <span className="text-xl font-bold tabular-nums">{p.elo}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ mode: string }>;
}) {
  return (
    <Suspense>
      <Leaderboard searchParams={searchParams} />
    </Suspense>
  );
}
