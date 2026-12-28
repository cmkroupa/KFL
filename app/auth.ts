import { createHmac } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "league";
const YEAR = 365 * 24 * 60 * 60; // in seconds

function env(name: "LEAGUE_CODE" | "AUTH_SECRET") {
  const value = process.env[name];
  // Never fall back to a default, or anyone could sign in.
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

// Only this server can make this value, since it needs the secret. It depends
// on the league code too, so changing the code signs everyone out.
const sign = (code: string) =>
  createHmac("sha256", env("AUTH_SECRET")).update(code).digest("hex");

export const isLeagueCode = (code: string) => code === env("LEAGUE_CODE");

// Check this first in every action that changes data.
export async function isSignedIn() {
  return (await cookies()).get(COOKIE)?.value === sign(env("LEAGUE_CODE"));
}

// Remembers this device. Only call it after checking the code.
export async function rememberDevice() {
  (await cookies()).set(COOKIE, sign(env("LEAGUE_CODE")), {
    httpOnly: true, // scripts on the page can't read it
    secure: process.env.NODE_ENV === "production", // only sent over https
    sameSite: "lax", // not sent when another site submits a form here
    maxAge: YEAR,
  });
}
