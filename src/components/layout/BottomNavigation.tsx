"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

export function BottomNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-0 z-50 grid w-full grid-cols-5 items-stretch border-t border-pink-200 bg-card md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {menuItems.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center justify-center px-0.5 py-2 text-[10px] font-medium leading-tight no-underline transition-colors ${
              isActive
                ? "text-pink-700 bg-pink-50"
                : "text-secondary hover:text-pink-700 hover:bg-pink-50"
            }`}
          >
            <span className="shrink-0" aria-hidden="true">
              {icons[item.icon as keyof typeof icons]}
            </span>
            <span className="mt-1 w-full truncate text-center">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
