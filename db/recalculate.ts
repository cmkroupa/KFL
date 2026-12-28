import { and, asc, eq } from "drizzle-orm";
import type { db } from "./index.ts";
import { chanceToWin, pointsForWin, STARTING_ELO } from "./elo.ts";
import { gamemodeEnum, gameTable, scoreTable, usersTable } from "./schema.ts";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Gamemode = (typeof gamemodeEnum.enumValues)[number];

// Replays every game in a mode from the start, then saves each player's rating,
// wins and losses, and each score's eloChange. Call it in the same transaction
// as any change to a game.
export async function recalculate(tx: Transaction, gamemode: Gamemode) {
  const users = await tx.select({ id: usersTable.id }).from(usersTable);
  const players = new Map(
    users.map((u) => [u.id, { elo: STARTING_ELO, wins: 0, losses: 0 }]),
  );

  const scores = await tx
    .select({
      gameId: gameTable.id,
      winningTeam: gameTable.won,
      userId: scoreTable.user_id,
      team: scoreTable.team,
      goals: scoreTable.goals,
      eloChange: scoreTable.eloChange,
    })
    .from(scoreTable)
    .innerJoin(gameTable, eq(gameTable.id, scoreTable.game_id))
    .where(eq(gameTable.gamemode, gamemode))
    .orderBy(asc(gameTable.playedOn), asc(gameTable.id));

  const games = new Map<number, typeof scores>();
  for (const score of scores) {
    games.set(score.gameId, [...(games.get(score.gameId) ?? []), score]);
  }

  for (const game of games.values()) {
    const winner = game[0].winningTeam;
    const winners = game.filter((s) => s.team === winner);
    const losers = game.filter((s) => s.team !== winner);
    const elos = (team: typeof game) =>
      team.map((s) => players.get(s.userId)!.elo);
    const goals = (team: typeof game) => team.reduce((n, s) => n + s.goals, 0);
    const points = pointsForWin(
      chanceToWin(elos(winners), elos(losers)),
      goals(winners) - goals(losers),
    );

    for (const score of game) {
      const won = score.team === winner;
      const eloChange = won ? points : -points;
      const player = players.get(score.userId)!;
      player.elo += eloChange;
      if (won) player.wins++;
      else player.losses++;

      if (score.eloChange !== eloChange) {
        await tx
          .update(scoreTable)
          .set({ eloChange })
          .where(
            and(
              eq(scoreTable.game_id, score.gameId),
              eq(scoreTable.user_id, score.userId),
            ),
          );
      }
    }
  }

  for (const [id, { elo, wins, losses }] of players) {
    await tx
      .update(usersTable)
      .set(
        gamemode === "2v2"
          ? { elo_2v2: elo, win_2v2: wins, loss_2v2: losses }
          : { elo_1v1: elo, win_1v1: wins, loss_1v1: losses },
      )
      .where(eq(usersTable.id, id));
  }
}
