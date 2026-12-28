export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
  });

export const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

// "3:45 PM", in Eastern time.
export const formatTime = (date: Date) =>
  date.toLocaleTimeString("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
  });
