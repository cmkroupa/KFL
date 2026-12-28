import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { usersTable } from "@/db/schema";
import {
  getAvgEdge,
  getRanking,
  getScores,
  getStats,
  type PlayerRecord,
} from "../../stats";
import BackLink from "../../back-link";
import { formatDate, signed } from "../../format";
import { Medal, SplitBar, Streak } from "../../icons";
import RatingChart from "./rating-chart";
import ShowMore from "./show-more";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
};

const percent = (part: number, whole: number) =>
  whole === 0 ? "0%" : `${Math.round((part / whole) * 100)}%`;

async function Player({ params, searchParams }: Props) {
  const { id } = await params;
  // At most 9 digits, so it always fits in a Postgres integer.
  if (!/^\d{1,9}$/.test(id)) notFound();
  const playerId = Number(id);

  const gamemode = (await searchParams).mode === "2v2" ? "2v2" : "1v1";
  const eloColumn =
    gamemode === "2v2" ? usersTable.elo_2v2 : usersTable.elo_1v1;

  const [players, scores] = await Promise.all([
    db
      .select({ id: usersTable.id, name: usersTable.name, elo: eloColumn })
      .from(usersTable),
    getScores(gamemode),
  ]);
  const player = players.find((p) => p.id === playerId);
  if (!player) notFound();

  const rank = getRanking(players, scores).indexOf(playerId) + 1;
  const stats = getStats(scores, playerId, player.elo);
  const played = stats.games.length;

  return (
    <main className="mx-auto w-full max-w-2xl px-5">
      <BackLink href={`/leaderboard?mode=${gamemode}`} />

      <header className="mt-3 mb-6 flex items-center gap-3">
        <Medal rank={rank} />
        <h1 className="min-w-0 flex-1 truncate text-3xl font-extrabold tracking-tight">
          {player.name}
        </h1>
      </header>

      {played === 0 ? (
        <p className="rounded-xl bg-gray p-6 text-center text-navy/60">
          No games yet.
        </p>
      ) : (
        <>
          <dl className="flex">
            <Stat label="W-L" value={`${stats.wins}-${stats.losses}`} />
            <Stat label="Win Rate" value={percent(stats.wins, played)} />
            <Stat label="Streak" value={<Streak streak={stats.streak} />} />
            <Stat
              label="This Week"
              value={`${stats.weekWins}-${stats.weekLosses}`}
            />
          </dl>
          <dl className="mt-5 flex justify-center">
            {gamemode === "2v2" ? (
              // Their goals, then their teammates' goals.
              <Stat
                label="Goal Split"
                value={`${stats.goals}-${stats.teamGoals - stats.goals}`}
              />
            ) : (
              // For, then against.
              <Stat
                label="Goals F/A"
                value={`${stats.goals}-${stats.goalsAgainst}`}
              />
            )}
            <Stat
              label="Avg Margin"
              value={signed(Math.round(stats.avgMargin * 10) / 10)}
            />
            <Stat
              label={gamemode === "2v2" ? "Mate Edge" : "Avg Edge"}
              value={signed(
                Math.round(getAvgEdge(scores, players, playerId)),
              )}
            />
          </dl>

          <Section title="Rating" value={player.elo}>
            <RatingChart
              key={`${playerId}-${gamemode}`}
              ratings={stats.ratings}
            />
          </Section>

          <div className={gamemode === "2v2" ? "grid grid-cols-2 gap-6" : ""}>
            {gamemode === "2v2" && (
              <Section title="Teammates">
                <RecordList records={stats.teammates} gamemode={gamemode} />
              </Section>
            )}
            <Section title="Head-to-Head">
              <RecordList records={stats.headToHead} gamemode={gamemode} />
            </Section>
          </div>

          <Section title="Recent Games">
            <ShowMore
              // Start short again when switching player or mode.
              key={`${playerId}-${gamemode}`}
              initial={5}
              step={10}
            >
              {stats.games
                .toReversed()
                .map((g) => (
                  <li key={g.id}>
                    <Link
                      href={`/games/${g.id}?mode=${gamemode}&from=${playerId}`}
                      className="flex items-center gap-3 py-3 hover:bg-gray"
                    >
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                          g.won ? "bg-navy text-white" : "bg-gray text-navy/60"
                        }`}
                      >
                        {g.won ? "W" : "L"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">
                          vs {g.opponents.join(" & ")}
                        </div>
                        <div className="truncate text-xs text-navy/60">
                          {formatDate(g.playedOn)}
                          {g.teammates.length > 0 &&
                            ` · with ${g.teammates.join(" & ")}`}
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-bold">
                          {g.myScore}-{g.theirScore}
                        </div>
                        <div className="text-xs text-navy/60">
                          {signed(g.eloChange)}
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
            </ShowMore>
          </Section>
        </>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    // A quarter of the row each, so both rows are spaced the same.
    <div className="flex w-1/4 flex-col items-center whitespace-nowrap">
      <dt className="text-xs text-navy/60">{label}</dt>
      <dd className="text-2xl font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}

function RecordList({
  records,
  gamemode,
}: {
  records: PlayerRecord[];
  gamemode: string;
}) {
  return (
    <ul>
      {records.map((r) => (
        <li key={r.id}>
          <Link
            href={`/players/${r.id}?mode=${gamemode}`}
            className="block py-3 hover:opacity-60"
          >
            <div className="mb-1.5 flex justify-between gap-4">
              <span className="truncate font-semibold">{r.name}</span>
              <span className="font-bold tabular-nums">
                {r.wins}-{r.losses}
              </span>
            </div>
            <SplitBar percent={(r.wins / (r.wins + r.losses)) * 100} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Section({
  title,
  value,
  children,
}: {
  title: string;
  value?: number; // shown big, across from the title
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-lg font-bold">{title}</h2>
        {value !== undefined && (
          <span className="text-3xl font-extrabold tabular-nums">{value}</span>
        )}
      </div>
      {children}
    </section>
  );
}

export default function PlayerPage(props: Props) {
  return (
    <Suspense>
      <Player {...props} />
    </Suspense>
  );
}
