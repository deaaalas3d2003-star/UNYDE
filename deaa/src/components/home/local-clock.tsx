"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 10_000);
  return () => window.clearInterval(id);
}

/** Live time in a time zone, to the minute. Empty on the server, so it never mismatches. */
export function LocalClock({ timeZone, city, label }: { timeZone: string; city: string; label: string }) {
  const time = useSyncExternalStore(
    subscribe,
    () =>
      new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()),
    () => "",
  );
  return (
    <span className="clock">
      <span className="sr-only">{time ? `${label}: ${time}` : label}</span>
      <span className="clock__dot" aria-hidden="true" />
      <span aria-hidden="true">{city}</span>{" "}
      <time className="latin clock__time" aria-hidden="true">
        {time || "--:--"}
      </time>
    </span>
  );
}
