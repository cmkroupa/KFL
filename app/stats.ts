import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { average } from "@/db/elo";
import { gameTable, scoreTable, usersTable } from "@/db/schema";

// Every score in a gamemode, oldest game first.
export function getScores(gamemode: "1v1" | "2v2") {
  return db
    .select({
      gameId: gameTable.id,
      playedOn: gameTable.playedOn,
      winningTeam: gameTable.won,
      userId: usersTable.id,
      name: usersTable.name,
      team: scoreTable.team,
      goals: scoreTable.goals,
      eloChange: scoreTable.eloChange,
    })
    .from(scoreTable)
    .innerJoin(gameTable, eq(gameTable.id, scoreTable.game_id))
    .innerJoin(usersTable, eq(usersTable.id, scoreTable.user_id))
    .where(eq(gameTable.gamemode, gamemode))
    .orderBy(asc(gameTable.playedOn), asc(gameTable.id));
}

export type ScoreRow = Awaited<ReturnType<typeof getScores>>[number];

export type PlayerRecord = {
  id: number;
  name: string;
  wins: number;
  losses: number;
};

function addResult(
  records: Map<number, PlayerRecord>,
  { userId, name }: ScoreRow,
  won: boolean,
) {
  const record = records.get(userId) ?? { id: userId, name, wins: 0, losses: 0 };
  if (won) record.wins++;
  else record.losses++;
  records.set(userId, record);
}

const sumGoals = (rows: ScoreRow[]) => rows.reduce((n, r) => n + r.goals, 0);

function groupByGame(rows: ScoreRow[]) {
  const games = new Map<number, ScoreRow[]>();
  for (const row of rows) {
    games.set(row.gameId, [...(games.get(row.gameId) ?? []), row]);
  }
  return [...games.values()];
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

// `rows` is every score in the gamemode, oldest first.
export function getStats(rows: ScoreRow[], playerId: number, elo: number) {
  const theirGames = groupByGame(rows).filter((scores) =>
    scores.some((s) => s.userId === playerId),
  );

  const opponents = new Map<number, PlayerRecord>();
  const teammates = new Map<number, PlayerRecord>();
  let wins = 0;
  let streak = 0; // positive = wins in a row, negative = losses in a row


  const games = theirGames.map((scores) => {
    const me = scores.find((s) => s.userId === playerId)!;
    const with_ = scores.filter((s) => s.team === me.team && s !== me);
    const against = scores.filter((s) => s.team !== me.team);
    const won = me.winningTeam === me.team;

    with_.forEach((s) => addResult(teammates, s, won));
    against.forEach((s) => addResult(opponents, s, won));

    if (won) wins++;
    streak = won ? Math.max(streak, 0) + 1 : Math.min(streak, 0) - 1;

    return {
      id: me.gameId,
      playedOn: me.playedOn,
      won,
      teammates: with_.map((s) => s.name),
      opponents: against.map((s) => s.name),
      goals: me.goals,
      myScore: me.goals + sumGoals(with_),
      theirScore: sumGoals(against),
      eloChange: me.eloChange,
    };
  });

  // Work back from the current rating to where they started, then replay.
  let rating = elo - games.reduce((n, g) => n + g.eloChange, 0);
  const ratings = [rating, ...games.map((g) => (rating += g.eloChange))];

  const played = (r: PlayerRecord) => r.wins + r.losses;
  const headToHead = [...opponents.values()].sort(
    (a, b) => played(b) - played(a),
  );
  // Best win rate first.
  const teammateRecords = [...teammates.values()].sort(
    (a, b) =>
      b.wins / played(b) - a.wins / played(a) || played(b) - played(a),
  );

  const goals = games.reduce((n, g) => n + g.goals, 0);
  const teamGoals = games.reduce((n, g) => n + g.myScore, 0);
  const goalsAgainst = games.reduce((n, g) => n + g.theirScore, 0);

  const weekAgo = Date.now() - WEEK;
  const thisWeek = games.filter((g) => g.playedOn.getTime() >= weekAgo);
  const weekWins = thisWeek.filter((g) => g.won).length;

  return {
    games,
    ratings,
    wins,
    losses: games.length - wins,
    goals,
    teamGoals,
    goalsAgainst,
    weekWins,
    weekLosses: thisWeek.length - weekWins,
    avgMargin: average(games.map((g) => g.myScore - g.theirScore)),
    streak,
    headToHead,
    teammates: teammateRecords,
  };
}

// How much higher their teammate was rated than the opponents, on average, going
// into each game. Positive means they usually get the better teammate. In 1v1
// there's no teammate, so it compares them to their opponent instead.
export function getAvgEdge(
  rows: ScoreRow[],
  players: { id: number; elo: number }[],
  playerId: number,
) {
  // Start from everyone's first rating, then replay each game.
  const elos = new Map(players.map((p) => [p.id, p.elo]));
  for (const { userId, eloChange } of rows) {
    elos.set(userId, elos.get(userId)! - eloChange);
  }

  const edges: number[] = [];
  for (const scores of groupByGame(rows)) {
    const me = scores.find((s) => s.userId === playerId);
    if (me) {
      const elo = (team: ScoreRow[]) =>
        average(team.map((s) => elos.get(s.userId)!));
      const teammates = scores.filter((s) => s.team === me.team && s !== me);
      const opponents = scores.filter((s) => s.team !== me.team);
      edges.push(elo(teammates.length > 0 ? teammates : [me]) - elo(opponents));
    }
    for (const { userId, eloChange } of scores) {
      elos.set(userId, elos.get(userId)! + eloChange);
    }
  }
  return average(edges);
}

// Player ids from 1st to last: highest rating first, then best win rate, then
// whoever joined first. Every page uses this, so ranks always match.
export function getRanking(
  players: { id: number; elo: number }[],
  rows: ScoreRow[],
) {
  const winRate = new Map(
    players.map(({ id }) => {
      const theirs = rows.filter((r) => r.userId === id);
      const wins = theirs.filter((r) => r.team === r.winningTeam).length;
      return [id, theirs.length === 0 ? 0 : wins / theirs.length];
    }),
  );
  return players
    .toSorted(
      (a, b) =>
        b.elo - a.elo ||
        winRate.get(b.id)! - winRate.get(a.id)! ||
        a.id - b.id,
    )
    .map((p) => p.id);
}

// What one game did to everyone in it. `rows` is every score in the gamemode,
// oldest first, and `players` is everyone with their current rating.
export function getGameResults(
  rows: ScoreRow[],
  players: { id: number; elo: number }[],
  gameId: number,
) {
  const scores = rows.filter((r) => r.gameId === gameId);
  const start = rows.findIndex((r) => r.gameId === gameId);
  const end = start + scores.length;

  // Undo every later game to get the ratings right after this one, then undo
  // this one too to get the ratings before it.
  const undo = (elos: Map<number, number>, undone: ScoreRow[]) => {
    const result = new Map(elos);
    for (const { userId, eloChange } of undone) {
      result.set(userId, result.get(userId)! - eloChange);
    }
    return result;
  };
  const after = undo(new Map(players.map((p) => [p.id, p.elo])), rows.slice(end));
  const before = undo(after, scores);
  const ranking = (elos: Map<number, number>, played: ScoreRow[]) =>
    getRanking(
      players.map(({ id }) => ({ id, elo: elos.get(id)! })),
      played,
    );
  const rankingBefore = ranking(before, rows.slice(0, start));
  const rankingAfter = ranking(after, rows.slice(0, end));

  return scores.map((s) => ({
    ...s,
    won: s.team === s.winningTeam,
    eloBefore: before.get(s.userId)!,
    eloAfter: after.get(s.userId)!,
    rankBefore: rankingBefore.indexOf(s.userId) + 1,
    rankAfter: rankingAfter.indexOf(s.userId) + 1,
  }));
}
