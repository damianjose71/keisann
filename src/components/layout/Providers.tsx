"use client";

import { useEffect, useState } from "react";
import { getStore } from "@/lib/store";

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Initialize store
    const store = getStore();
    // Dispatch event to notify components of store initialization
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("keisann-store-updated"));
      setInitialized(true);
    }
  }, []);

  return <>{children}</>;
}