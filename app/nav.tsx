"use client";

import Link from "next/link";
import Image from "next/image";
import KFL from "./assets/kfl-icon.svg";
import { usePathname, useSearchParams } from "next/navigation";
import { gamemodeEnum } from "@/db/schema";

export default function Nav() {
  const current = useSearchParams().get("mode") === "2v2" ? "2v2" : "1v1";
  const pathname = usePathname();
  // Switching mode stays on the same player, or on the add game page.
  const page =
    pathname.startsWith("/players/") || pathname === "/games/new"
      ? pathname
      : "/leaderboard";
  return (
    <nav className="flex items-center justify-between gap-4 p-5">
      <Link href="/leaderboard?mode=1v1" className="shrink-0">
        <Image src={KFL} alt="KFL leaderboard" width={98} height={40} />
      </Link>
      {/* Hovering the other mode colors the whole track, so no lighter gaps
          show behind the current mode's rounded corners. */}
      <div className="flex w-full max-w-80 h-10 rounded-2xl bg-gray hover:has-[a:not([aria-current]):hover]:bg-dark-gray">
        {gamemodeEnum.enumValues.map((mode) => (
          <Link
            key={mode}
            href={`${page}?mode=${mode}`}
            aria-current={mode == current ? "page" : undefined}
            className={
              "flex flex-1 rounded-lg text-center items-center justify-center text-2xl font-extrabold " +
              (mode == current ? "bg-navy text-white" : "text-navy")
            }
          >
            {mode}
          </Link>
        ))}
      </div>
    </nav>
  );
}
