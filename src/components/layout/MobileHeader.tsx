"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LockButton } from "@/components/auth/LockButton";

const menuItems = [
  { href: "/dashboard", label: "Principal", icon: "dashboard" },
  { href: "/calendario", label: "Calendario", icon: "calendar" },
  { href: "/inventario", label: "Inventario", icon: "inventory" },
  { href: "/calculadora", label: "Calculadora", icon: "calculator" },
  { href: "/movimientos", label: "Movimientos", icon: "movements" },
];

// SVG icons (16x16px)
const icons = {
  dashboard: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9v9a2 2 0 002 2h14a2 2 0 002-2V9M3 9l2-2V4a2 2 0 012-2h14a2 2 0 012 2v3l2 2" />
      <path d="M9 22v-4H7v-4h2v-4h2v4h2v4h2v4H9z" />
    </svg>
  ),
  calendar: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="3" y1="8" x2="21" y2="8" />
    </svg>
  ),
  inventory: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
    </svg>
  ),
  calculator: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="2" y1="9" x2="22" y2="9" />
      <path d="M10 15l4-4 4 4" />
    </svg>
  ),
  movements: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 12H2" />
      <path d="M12 2l0 20" />
    </svg>
  ),
};

export function MobileHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const isMobileOpen = mobileOpen && typeof window !== "undefined";
  const [logoError, setLogoError] = useState(false);

  return (
    <>
      {/* Mobile Header */}
      <header className="fixed top-0 z-40 flex h-14 items-center justify-between border-b border-pink-200 bg-card px-4 md:hidden">
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-full p-2 hover:bg-pink-50"
        >
          {mobileOpen ? (
            <svg className="h-6 w-6 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="h-6 w-6 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
        {/* Logo - shown when no error */}
        {!logoError && (
          <img 
            src="/logo-keisann.png" 
            alt="Keisann Logo"
            className="logo-image"
            onError={() => setLogoError(true)}
          />
        )}
        {/* Fallback text only when logo fails */}
        {logoError && (
          <span className="text-lg font-bold text-pink-700">Keisann</span>
        )}
      </header>

      {/* Mobile Sidebar */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" onClick={() => setMobileOpen(false)}>
          <aside className="absolute left-0 top-0 flex h-screen w-64 flex-col items-stretch bg-card border-r border-pink-200">
            <div className="flex h-14 items-center justify-between border-b border-pink-200 px-4">
              {/* Logo - shown when no error */}
              {!logoError && (
                <img 
                  src="/logo-keisann.png" 
                  alt="Keisann Logo"
                  className="logo-image"
                  onError={() => setLogoError(true)}
                />
              )}
              {/* Fallback text only when logo fails */}
              {logoError && (
                <h1 className="text-xl font-bold text-pink-700">Keisann</h1>
              )}
              <button 
                onClick={() => setMobileOpen(false)}
                className="rounded-full p-2 hover:bg-pink-100"
              >
                <svg className="h-5 w-5 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <nav className="flex-1 p-2">
              <ul className="space-y-1">
                {menuItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                        pathname === item.href
                          ? "text-pink-700 bg-pink-50"
                          : "text-secondary hover:text-pink-700 hover:bg-pink-50"
                      }`}
                      onClick={() => setMobileOpen(false)}
                    >
                      <span className="flex-shrink-0" aria-hidden="true">{icons[item.icon as keyof typeof icons]}</span>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="border-t border-pink-200 p-3">
              <LockButton className="w-full justify-start" />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}