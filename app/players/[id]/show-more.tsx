"use client";

import { Children, useState, type ReactNode } from "react";

// A list that starts short and shows `step` more items per tap.
export default function ShowMore({
  initial,
  step,
  children,
}: {
  initial: number;
  step: number;
  children: ReactNode;
}) {
  const [count, setCount] = useState(initial);
  const items = Children.toArray(children);

  return (
    <>
      <ul className="divide-y divide-gray">{items.slice(0, count)}</ul>
      {count < items.length && (
        <button
          type="button"
          onClick={() => setCount(count + step)}
          className="w-full cursor-pointer py-3 text-sm font-semibold text-navy/60 hover:text-navy"
        >
          See more
        </button>
      )}
    </>
  );
}
