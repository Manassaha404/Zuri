"use client";

import { useEffect, useState } from "react";
import { useUIStore } from "@/store/uiStore";
import { ZuriLogo } from "@/components/ui/avatar-logo/ZuriLogo";

interface AppLoadingStateProps {
  label?: string;
}

export function AppLoadingState({
  label = "Loading Zuri…",
}: AppLoadingStateProps) {
  const darkMode = useUIStore((s) => s.darkMode);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const themeClass = mounted && darkMode ? "D dark" : "L";

  return (
    <div
      className={`app ${themeClass} fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg)] text-[var(--i)] select-none`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="relative flex items-center justify-center">
        <div className="h-16 w-16 rounded-full border-2 border-[var(--h)] border-t-[var(--i)] animate-spin" />
        <div className="absolute h-11 w-11 rounded-full overflow-hidden border border-[var(--h)] bg-[var(--s)] shadow-xs">
          <ZuriLogo size={44} priority />
        </div>
      </div>
      <p className="mt-4 text-xs font-medium tracking-wide text-[var(--m)] animate-pulse">
        {label}
      </p>
    </div>
  );
}
