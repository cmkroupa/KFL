import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { chanceToWin } from "@/db/elo";
import { gameTable, usersTable } from "@/db/schema";
import BackLink from "../../back-link";
import { formatDate, formatTime, signed } from "../../format";
import { Crown, Rank, SplitBar } from "../../icons";
import { getGameResults, getScores } from "../../stats";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
};

// At most 9 digits, so it always fits in a Postgres integer.
const isId = (id: unknown) => typeof id === "string" && /^\d{1,9}$/.test(id);

async function Game({ params, searchParams }: Props) {
  const { id } = await params;
  const { from } = await searchParams;
  if (!isId(id)) notFound();
  const gameId = Number(id);

  const [game] = await db
    .select()
    .from(gameTable)
    .where(eq(gameTable.id, gameId));
  if (!game) notFound();

  const gamemode = game.gamemode === "2v2" ? "2v2" : "1v1";
  const [players, scores] = await Promise.all([
    db
      .select({
        id: usersTable.id,
        elo: gamemode === "2v2" ? usersTable.elo_2v2 : usersTable.elo_1v1,
      })
      .from(usersTable),
    getScores(gamemode),
  ]);

  const results = getGameResults(scores, players, gameId);
  const winners = results.filter((r) => r.won);
  const losers = results.filter((r) => !r.won);
  // Going into the game.
  const winnersChance = Math.round(
    100 *
      chanceToWin(
        winners.map((p) => p.eloBefore),
        losers.map((p) => p.eloBefore),
      ),
  );

  return (
    <main className="mx-auto w-full max-w-2xl px-5">
      <BackLink
        // Go back to the player they came from, if there was one.
        href={`${isId(from) ? `/players/${from}` : "/leaderboard"}?mode=${gamemode}`}
      />

      <p className="mt-3 text-center text-sm text-navy/60">
        {formatDate(game.playedOn)} · {formatTime(game.playedOn)}
      </p>

      <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <Team players={winners} won />
        <div className="text-6xl font-extrabold tracking-tight tabular-nums">
          {totalGoals(winners)}
          <span className="text-navy/30">-{totalGoals(losers)}</span>
        </div>
        <Team players={losers} />
      </div>

      <div className="mx-auto mt-6 mb-10 max-w-md">
        <div className="flex justify-between text-xs text-navy/60">
          <span className="font-bold text-navy">{winnersChance}%</span>
          <span>Chance to win</span>
          <span className="font-bold text-navy">{100 - winnersChance}%</span>
        </div>
        <div className="mt-1.5">
          <SplitBar percent={winnersChance} />
        </div>
      </div>

      <h2 className="text-lg font-bold">Rating</h2>
      <ul className="divide-y divide-gray">
        {[...winners, ...losers].map((p) => (
          <li key={p.userId}>
            <Link
              href={`/players/${p.userId}?mode=${gamemode}`}
              className="flex items-center justify-between gap-4 py-3 hover:bg-gray"
            >
              <div className="min-w-0">
                <div className="truncate text-lg font-bold leading-tight">
                  {p.name}
                </div>
                <div className="text-xs text-navy/60">
                  <Rank before={p.rankBefore} after={p.rankAfter} />
                  {gamemode === "2v2" &&
                    ` · ${p.goals} ${p.goals === 1 ? "goal" : "goals"}`}
                </div>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <div
                  className={`text-xl font-bold leading-tight ${p.won ? "text-blue" : "text-red"}`}
                >
                  {signed(p.eloChange)}
                </div>
                <div className="text-xs text-navy/60">
                  {p.eloBefore} → {p.eloAfter}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

type Result = ReturnType<typeof getGameResults>[number];

const totalGoals = (players: Result[]) =>
  players.reduce((n, p) => n + p.goals, 0);

function Team({ players, won = false }: { players: Result[]; won?: boolean }) {
  return (
    <div className="relative min-w-0 text-center">
      {/* Sits above the names, so both teams stay level with the score. */}
      {won && (
        <Crown className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2" />
      )}
      <span className="sr-only">{won ? "Won" : "Lost"}</span>
      {players.map((p) => (
        <div key={p.userId} className="truncate text-lg font-bold leading-tight">
          {p.name}
        </div>
      ))}
    </div>
  );
}

export default function GamePage(props: Props) {
  return (
    <Suspense>
      <Game {...props} />
    </Suspense>
  );
}
