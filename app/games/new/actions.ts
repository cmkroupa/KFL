"use server";

import { revalidatePath } from "next/cache";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { recalculate } from "@/db/recalculate";
import { gameTable, scoreTable } from "@/db/schema";
import { isLeagueCode, isSignedIn, rememberDevice } from "../../auth";

// Remembers this device if the code is right, and returns whether it was.
export async function signIn(code: string) {
  if (!isLeagueCode(code)) return false;
  // Setting the cookie also reloads the page's data, which shows the form.
  await rememberDevice();
  return true;
}

type Gamemode = "1v1" | "2v2";
export type NewScore = { userId: number; team: number; goals: number };

const teamGoals = (scores: NewScore[], team: number) =>
  scores.filter((s) => s.team === team).reduce((n, s) => n + s.goals, 0);

// The form checks all this too, but requests can come from outside the form.
function isValid(gamemode: Gamemode, scores: NewScore[]) {
  if (gamemode !== "1v1" && gamemode !== "2v2") return false;
  if (!Array.isArray(scores)) return false;
  const teamSize = gamemode === "2v2" ? 2 : 1;
  return (
    scores.length === teamSize * 2 &&
    [1, 2].every(
      (team) => scores.filter((s) => s?.team === team).length === teamSize,
    ) &&
    scores.every(
      (s) =>
        Number.isInteger(s.userId) &&
        Number.isInteger(s.goals) &&
        s.goals >= 0 &&
        s.goals <= 99,
    ) &&
    new Set(scores.map((s) => s.userId)).size === scores.length &&
    teamGoals(scores, 1) !== teamGoals(scores, 2)
  );
}

// Saves a game, updates everyone's rating, and returns the game's id.
export async function saveGame(gamemode: Gamemode, scores: NewScore[]) {
  if (!(await isSignedIn())) throw new Error("Not signed in");
  if (!isValid(gamemode, scores)) throw new Error("Invalid game");

  const gameId = await db.transaction(async (tx) => {
    // If two people save at once, the second waits so ratings stay right.
    await tx.execute(sql`lock table ${gameTable} in share row exclusive mode`);

    const [game] = await tx
      .insert(gameTable)
      .values({
        gamemode,
        playedOn: new Date(),
        won: teamGoals(scores, 1) > teamGoals(scores, 2) ? 1 : 2,
      })
      .returning({ id: gameTable.id });

    await tx.insert(scoreTable).values(
      scores.map(({ userId, team, goals }) => ({
        game_id: game.id,
        user_id: userId,
        team,
        goals,
        eloChange: 0, // filled in by recalculate
      })),
    );
    await recalculate(tx, gamemode);
    return game.id;
  });

  // Every page shows ratings, so none of them should use an older copy.
  revalidatePath("/", "layout");
  return gameId;
}
