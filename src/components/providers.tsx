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

export function Providers({ children, dir, nonce }: { children: React.ReactNode; dir: "rtl" | "ltr"; nonce?: string }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange nonce={nonce}>
      {children}
      <Toaster position={dir === "rtl" ? "top-left" : "top-right"} dir={dir} richColors closeButton />
      <ServiceWorker />
    </ThemeProvider>
  );
}
