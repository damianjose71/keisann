"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PIN_LOCK_EVENT,
  PIN_STORAGE_KEY,
  isSessionUnlocked,
  unlockSession,
  verifyPin,
} from "@/lib/pin";

type GateStatus = "checking" | "locked" | "unlocked";

const KEYPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<GateStatus>("checking");
  const [pin, setPin] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setStatus(isSessionUnlocked() ? "unlocked" : "locked");

    const handleLock = () => {
      setStatus("locked");
      setPin("");
      setErrorMessage(null);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== PIN_STORAGE_KEY) return;
      if (event.newValue === "1") {
        setStatus("unlocked");
      } else {
        handleLock();
      }
    };

    window.addEventListener(PIN_LOCK_EVENT, handleLock);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(PIN_LOCK_EVENT, handleLock);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const appendDigit = useCallback((digit: string) => {
    setErrorMessage(null);
    setPin((current) =>
      current.length >= 4 ? current : `${current}${digit}`.slice(0, 4)
    );
  }, []);

  const removeDigit = useCallback(() => {
    setErrorMessage(null);
    setPin((current) => current.slice(0, -1));
  }, []);

  const submitPin = useCallback(() => {
    if (pin.length !== 4) {
      setErrorMessage("Ingresa los 4 dígitos del PIN.");
      return;
    }

    if (verifyPin(pin)) {
      unlockSession();
      setPin("");
      setErrorMessage(null);
      setStatus("unlocked");
      return;
    }

    setPin("");
    setErrorMessage("PIN incorrecto. Intenta de nuevo.");
  }, [pin]);

  useEffect(() => {
    if (status !== "locked") return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        appendDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        removeDigit();
      } else if (event.key === "Enter") {
        event.preventDefault();
        submitPin();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status, appendDigit, removeDigit, submitPin]);

  if (status === "unlocked") {
    return <>{children}</>;
  }

  if (status === "checking") {
    return (
      <div
        className="flex min-h-screen items-center justify-center px-4"
        style={{ backgroundColor: "#FBFECF" }}
      >
        {logoError ? (
          <span className="text-lg font-semibold text-pink-700">Keisann</span>
        ) : (
          <img
            src="/logo-keisann.png"
            alt="Keisann"
            className="h-12 w-auto object-contain opacity-80"
            onError={() => setLogoError(true)}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4 py-10"
      style={{
        background:
          "radial-gradient(circle at 50% 0%, #fffdf0 0%, #FBFECF 48%, #f7f5c4 100%)",
      }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          {logoError ? (
            <span className="text-2xl font-bold text-pink-700">Keisann</span>
          ) : (
            <img
              src="/logo-keisann.png"
              alt="Keisann"
              className="h-14 w-auto object-contain"
              onError={() => setLogoError(true)}
            />
          )}
        </div>

        <div className="rounded-3xl border border-pink-100 bg-white/95 p-6 shadow-[0_28px_70px_-38px_rgba(197,55,113,0.55)] sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-xl font-semibold text-pink-700">
              Acceso privado
            </h1>
            <p className="mt-1 text-sm text-secondary">
              Ingresa tu PIN de 4 dígitos
            </p>
          </div>

          <div
            key={errorMessage ? "error" : "idle"}
            className={`mb-2 flex justify-center gap-3 ${
              errorMessage ? "pin-shake" : ""
            }`}
            aria-hidden="true"
          >
            {[0, 1, 2, 3].map((index) => (
              <span
                key={index}
                className={`h-3.5 w-3.5 rounded-full border transition-all ${
                  index < pin.length
                    ? "scale-110 border-[#C53771] bg-[#C53771]"
                    : "border-[#e8b7c9] bg-white"
                }`}
              />
            ))}
          </div>

          <p
            className={`mb-5 min-h-[20px] text-center text-xs ${
              errorMessage ? "text-red-600" : "text-secondary/70"
            }`}
            role="alert"
            aria-live="polite"
          >
            {errorMessage || "Usa el teclado o tu teclado físico"}
          </p>

          <div className="grid grid-cols-3 gap-3">
            {KEYPAD.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => appendDigit(digit)}
                className="h-14 rounded-2xl border border-pink-100 bg-white text-lg font-medium text-foreground transition-all hover:border-pink-200 hover:bg-pink-50 active:scale-[0.97]"
              >
                {digit}
              </button>
            ))}

            <div aria-hidden="true" />

            <button
              type="button"
              onClick={() => appendDigit("0")}
              className="h-14 rounded-2xl border border-pink-100 bg-white text-lg font-medium text-foreground transition-all hover:border-pink-200 hover:bg-pink-50 active:scale-[0.97]"
            >
              0
            </button>

            <button
              type="button"
              onClick={removeDigit}
              aria-label="Borrar último dígito"
              className="flex h-14 items-center justify-center rounded-2xl border border-pink-100 bg-white text-secondary transition-all hover:border-pink-200 hover:bg-pink-50 active:scale-[0.97]"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
                <line x1="18" y1="9" x2="12" y2="15" />
                <line x1="12" y1="9" x2="18" y2="15" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            onClick={submitPin}
            className="mt-5 w-full rounded-xl bg-[#C53771] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#a32b5a]"
          >
            Desbloquear
          </button>
        </div>

        <p className="mt-6 text-center text-[11px] font-medium uppercase tracking-[0.18em] text-secondary/70">
          Keisann
        </p>
      </div>
    </div>
  );
}
