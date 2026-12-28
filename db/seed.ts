import "dotenv/config";
import { db } from "./index.ts";
import { recalculate } from "./recalculate.ts";
import { gamemodeEnum, gameTable, scoreTable, usersTable } from "./schema.ts";

// `skill` only decides how often they win here. It isn't saved.
const players = [
  { name: "Alice", skill: 9 },
  { name: "Bob", skill: 8 },
  { name: "Charlie", skill: 7 },
  { name: "Dana", skill: 8.5 },
  { name: "Eli", skill: 6.5 },
  { name: "Frankie", skill: 7.5 },
];

const GAMES = 60;
const GOALS_TO_WIN = 6; // only for these fake games
const HOUR = 60 * 60 * 1000;

// Random, but the same games every time you seed.
let state = 7;
function random() {
  state = (state * 48271) % 2147483647;
  return state / 2147483647;
}

function shuffle<T>(items: T[]) {
  return items
    .map((item) => ({ item, sort: random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ item }) => item);
}

function playGame(teamSize: number) {
  const scores = shuffle(players)
    .slice(0, teamSize * 2)
    .map((p, i) => ({ ...p, team: i < teamSize ? 1 : 2, goals: 0 }));
  const total = (team: number) =>
    scores.filter((s) => s.team === team).reduce((n, s) => n + s.goals, 0);

  // Each goal goes to someone at random, favoring the better players.
  while (total(1) < GOALS_TO_WIN && total(2) < GOALS_TO_WIN) {
    let pick = random() * scores.reduce((n, s) => n + s.skill, 0);
    const scorer = scores.find((s) => (pick -= s.skill) < 0) ?? scores[0];
    scorer.goals++;
  }

  return { scores, won: total(1) > total(2) ? 1 : 2 };
}

async function seed() {
  // Don't mix fake data into a database that already has players.
  if ((await db.$count(usersTable)) > 0) {
    console.log("Users already exist, skipping seed.");
    return;
  }

  // All or nothing: if any insert fails, none of them are kept.
  await db.transaction(async (tx) => {
    const users = await tx
      .insert(usersTable)
      .values(players.map(({ name }) => ({ name })))
      .returning({ id: usersTable.id, name: usersTable.name });
    const idByName = new Map(users.map((u) => [u.name, u.id]));

    for (let i = 0; i < GAMES; i++) {
      const gamemode = random() < 0.5 ? "1v1" : "2v2";
      const { scores, won } = playGame(gamemode === "1v1" ? 1 : 2);
      // One game every 13 hours or so, ending an hour ago.
      const hoursAgo = 1 + (GAMES - 1 - i) * 13 + (i < GAMES - 1 ? random() * 6 : 0);
      const playedOn = new Date(Date.now() - hoursAgo * HOUR);

      const [game] = await tx
        .insert(gameTable)
        .values({ gamemode, playedOn, won })
        .returning({ id: gameTable.id });

      await tx.insert(scoreTable).values(
        scores.map(({ name, team, goals }) => ({
          game_id: game.id,
          user_id: idByName.get(name)!,
          team,
          goals,
          eloChange: 0, // filled in by recalculate
        })),
      );
    }

    for (const gamemode of gamemodeEnum.enumValues) {
      await recalculate(tx, gamemode);
    }
  });

  console.log(`Seeded ${players.length} players and ${GAMES} games.`);
}

seed()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  // Close the connection so the script can exit.
  .finally(() => db.$client.end());
