"use client";

import { AnimatePresence, m } from "motion/react";
import { DUR } from "@/lib/motion";
import { useEffect, useRef, useState } from "react";

const EVENT = "deaa:toast";

/** Show a short confirmation message from anywhere in the client. */
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: message }));
}

export function Toaster() {
  const [message, setMessage] = useState<string | null>(null);
  const [key, setKey] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    function onToast(e: Event) {
      const text = (e as CustomEvent<string>).detail;
      setMessage(text);
      setKey((k) => k + 1);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setMessage(null), 2600);
    }
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {message && (
          <m.div
            key={key}
            className="toast"
            initial={{ opacity: 0, y: 16, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ duration: DUR.mid }}
          >
            {message}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
