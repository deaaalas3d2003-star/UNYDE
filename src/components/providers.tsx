"use client";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { useEffect } from "react";

function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}

export function Providers({ children, dir }: { children: React.ReactNode; dir: "rtl" | "ltr" }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <Toaster position={dir === "rtl" ? "top-left" : "top-right"} dir={dir} richColors closeButton />
      <ServiceWorker />
    </ThemeProvider>
  );
}
