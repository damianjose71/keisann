"use client";

import { useState } from "react";
import { LockButton } from "@/components/auth/LockButton";

export function MobileHeader() {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="fixed top-0 z-40 flex h-14 items-center justify-between border-b border-pink-200 bg-card px-4 md:hidden">
      <div className="flex min-w-0 items-center">
        {!logoError ? (
          <img
            src="/logo-keisann.png"
            alt="Keisann Logo"
            className="logo-image"
            onError={() => setLogoError(true)}
          />
        ) : (
          <span className="text-lg font-bold text-pink-700">Keisann</span>
        )}
      </div>
      <LockButton
        showLabel={false}
        className="shrink-0 px-2 hover:bg-pink-50"
      />
    </header>
  );
}
