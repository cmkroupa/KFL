"use client";

import { useState, useTransition } from "react";
import { signIn } from "./actions";

const LENGTH = 4;

export default function CodeForm() {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, startChecking] = useTransition();

  function change(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, LENGTH);
    setCode(digits);
    setError(null);
    if (digits.length < LENGTH) return;

    // The last digit submits it.
    startChecking(async () => {
      try {
        if (await signIn(digits)) return; // the page shows the game form now
        setError("Wrong code");
      } catch {
        setError("Something went wrong. Try again.");
      }
      setCode("");
    });
  }

  return (
    <div className="pt-6 text-center">
      <label htmlFor="league-code" className="font-semibold">
        Enter the league code
      </label>
      {/* One invisible input on top of four boxes that show its digits. */}
      <div className="group relative mx-auto mt-4 w-fit">
        <div
          className={`flex gap-3 ${checking ? "opacity-40" : ""}`}
          aria-hidden="true"
        >
          {Array.from({ length: LENGTH }, (_, i) => (
            <div
              key={i}
              className={`flex h-16 w-14 items-center justify-center rounded-xl border-2 bg-gray text-3xl font-extrabold ${
                i === code.length
                  ? "border-gray group-focus-within:border-navy"
                  : "border-gray"
              }`}
            >
              {code[i]}
            </div>
          ))}
        </div>
        <input
          id="league-code"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          value={code}
          readOnly={checking}
          onChange={(e) => change(e.target.value)}
          aria-describedby="league-code-error"
          className="absolute inset-0 cursor-pointer text-base opacity-0"
        />
      </div>
      <p
        id="league-code-error"
        role="alert"
        className="mt-4 h-5 text-sm text-red"
      >
        {error}
      </p>
    </div>
  );
}
