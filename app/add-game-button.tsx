"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export default function AddGameButton() {
  const mode = useSearchParams().get("mode") === "2v2" ? "2v2" : "1v1";
  if (usePathname() === "/games/new") return null;

  return (
    <Link
      href={`/games/new?mode=${mode}`}
      aria-label="Add game"
      className="fixed bottom-6 right-6 flex size-14 items-center justify-center rounded-full bg-blue text-3xl text-white shadow-lg"
    >
      +
    </Link>
  );
}
