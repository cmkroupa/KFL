import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { usersTable } from "@/db/schema";
import { isSignedIn } from "../../auth";
import BackLink from "../../back-link";
import CodeForm from "./code-form";
import GameForm from "./game-form";

type Props = { searchParams: Promise<{ mode?: string }> };

async function NewGame({ searchParams }: Props) {
  const { mode } = await searchParams;
  const gamemode = mode === "2v2" ? "2v2" : "1v1";
  const signedIn = await isSignedIn();

  return (
    <main className="mx-auto w-full max-w-md px-5">
      <BackLink href={`/leaderboard?mode=${gamemode}`} />
      <h1 className="mt-3 mb-6 text-3xl font-extrabold">Add game</h1>
      {signedIn ? <SignedIn gamemode={gamemode} /> : <CodeForm />}
    </main>
  );
}

async function SignedIn({ gamemode }: { gamemode: "1v1" | "2v2" }) {
  const players = await db
    .select({ id: usersTable.id, name: usersTable.name })
    .from(usersTable)
    .orderBy(asc(usersTable.name));

  // The key starts a new form when the mode changes.
  return <GameForm key={gamemode} gamemode={gamemode} players={players} />;
}

export default function NewGamePage(props: Props) {
  return (
    <Suspense>
      <NewGame {...props} />
    </Suspense>
  );
}
