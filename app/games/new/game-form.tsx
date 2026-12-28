"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Crown } from "../../icons";
import { saveGame } from "./actions";

type Spot = { team: number; userId: number | null; goals: number };

const emptySpots = (teamSize: number): Spot[] =>
  [1, 2].flatMap((team) =>
    Array.from({ length: teamSize }, () => ({ team, userId: null, goals: 0 })),
  );

export default function GameForm({
  gamemode,
  players,
}: {
  gamemode: "1v1" | "2v2";
  players: { id: number; name: string }[];
}) {
  const teamSize = gamemode === "2v2" ? 2 : 1;
  const [spots, setSpots] = useState(() => emptySpots(teamSize));
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  const router = useRouter();

  const total = (team: number) =>
    spots.filter((s) => s.team === team).reduce((n, s) => n + s.goals, 0);
  const update = (index: number, change: Partial<Spot>) =>
    setSpots(spots.map((s, i) => (i === index ? { ...s, ...change } : s)));

  const picked = spots.flatMap((s) =>
    s.userId === null ? [] : [{ ...s, userId: s.userId }],
  );
  // Whoever has more goals wins, so it can't be a tie.
  const ready = picked.length === spots.length && total(1) !== total(2);

  function save() {
    setFailed(false);
    startSaving(async () => {
      try {
        const gameId = await saveGame(gamemode, picked);
        // Next keeps this page's state, so clear it for the next game.
        setSpots(emptySpots(teamSize));
        router.replace(`/games/${gameId}?mode=${gamemode}`);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && !saving) save();
      }}
    >
      {[1, 2].map((team) => (
        <fieldset key={team} disabled={saving} className="mb-8">
          <legend className="sr-only">Team {team}</legend>
          <div className="flex items-end justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              Team {team}
              {total(team) > total(team === 1 ? 2 : 1) && <Crown />}
            </h2>
            <output
              aria-label={`Team ${team} score`}
              className="w-32 text-center text-4xl font-extrabold leading-none tabular-nums"
            >
              {total(team)}
            </output>
          </div>
          <ul className="mt-2 divide-y divide-gray">
            {spots.map((spot, i) => {
              if (spot.team !== team) return null;
              const name =
                players.find((p) => p.id === spot.userId)?.name ??
                `team ${team} player ${(i % teamSize) + 1}`;
              return (
                <li key={i} className="flex items-center gap-4 py-3">
                  <select
                    aria-label={`Team ${team} player ${(i % teamSize) + 1}`}
                    value={spot.userId ?? ""}
                    onChange={(e) =>
                      update(i, {
                        userId: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className={`h-11 min-w-0 flex-1 cursor-pointer truncate bg-transparent text-lg font-semibold ${spot.userId === null ? "text-navy/60" : ""}`}
                  >
                    <option value="">Pick player</option>
                    {players.map((p) => (
                      <option
                        key={p.id}
                        value={p.id}
                        disabled={spots.some(
                          (s, j) => j !== i && s.userId === p.id,
                        )}
                      >
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex w-32 shrink-0 items-center justify-between">
                    <GoalButton
                      label={`Remove goal from ${name}`}
                      disabled={spot.goals === 0}
                      onClick={() => update(i, { goals: spot.goals - 1 })}
                    >
                      −
                    </GoalButton>
                    <span className="text-xl font-bold tabular-nums">
                      {spot.goals}
                    </span>
                    <GoalButton
                      label={`Add goal for ${name}`}
                      disabled={spot.goals >= 99}
                      onClick={() => update(i, { goals: spot.goals + 1 })}
                    >
                      +
                    </GoalButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </fieldset>
      ))}

      {failed && (
        <p role="alert" className="mb-3 text-center text-sm text-red">
          Couldn&apos;t save the game. Try again.
        </p>
      )}
      <button
        type="submit"
        disabled={!ready || saving}
        className="h-12 w-full cursor-pointer rounded-xl bg-blue text-lg font-bold text-white disabled:cursor-default disabled:bg-gray disabled:text-navy/60"
      >
        {saving ? "Saving…" : "Save game"}
      </button>
    </form>
  );
}

function GoalButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-gray text-2xl font-semibold hover:bg-dark-gray disabled:cursor-default disabled:opacity-40 disabled:hover:bg-gray"
    >
      {children}
    </button>
  );
}
