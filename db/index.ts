import { drizzle } from "drizzle-orm/postgres-js";

export const db = drizzle({
  connection: {
    url: process.env.DATABASE_URL!,
    prepare: false, // needed for Neon's connection pooling
  },
});
