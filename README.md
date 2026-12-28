# KFL

The Kensi Foosball League: a leaderboard with player stats and ratings for 1v1 and 2v2 games.

Built with Next.js, Drizzle and Postgres.

## Setup

1. Install packages:

   ```bash
   npm install
   ```

2. Create a `.env` file:

   ```bash
   DATABASE_URL=   # a Postgres database
   LEAGUE_CODE=    # 4 digits, needed to add games
   AUTH_SECRET=    # a long random string, e.g. from `openssl rand -hex 32`
   ```

3. Create the tables, and add fake players and games if you want some:

   ```bash
   npx drizzle-kit push
   npm run db:seed
   ```

4. Start it and open http://localhost:3000:

   ```bash
   npm run dev
   ```

## Ratings

Everyone starts at 1000. Beating a better team earns more points, and so does winning by more goals. The rules are in `db/elo.ts`.
