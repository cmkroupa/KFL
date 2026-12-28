import {
  integer,
  primaryKey,
  pgTable,
  pgEnum,
  varchar,
  timestamp,
} from "drizzle-orm/pg-core";
import { STARTING_ELO } from "./elo.ts";

export const usersTable = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull().unique(),
  elo_1v1: integer().notNull().default(STARTING_ELO),
  win_1v1: integer().notNull().default(0),
  loss_1v1: integer().notNull().default(0),
  elo_2v2: integer().notNull().default(STARTING_ELO),
  win_2v2: integer().notNull().default(0),
  loss_2v2: integer().notNull().default(0),
});

export const gamemodeEnum = pgEnum("gamemode", ["1v1", "2v2"]);

export const gameTable = pgTable("game", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  gamemode: gamemodeEnum(),
  playedOn: timestamp().notNull().defaultNow(),
  won: integer().notNull(),
});

export const scoreTable = pgTable(
  "score",
  {
    game_id: integer()
      .notNull()
      .references(() => gameTable.id),
    user_id: integer()
      .notNull()
      .references(() => usersTable.id),
    team: integer().notNull(),
    goals: integer().notNull().default(0),
    eloChange: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.game_id, t.user_id] })],
);
