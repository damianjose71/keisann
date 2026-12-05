import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import "@/app/globals.css";
import "@/styles/theme.css";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { BottomNavigation } from "@/components/layout/BottomNavigation";
import { Providers } from "@/components/layout/Providers";
import { PinGate } from "@/components/auth/PinGate";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Keisann ERP",
  description: "Gestión de inventario, ventas y finanzas",
  applicationName: "Keisann",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Keisann",
  },
  icons: {
    icon: [
      {
        url: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#C53771",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={jakartaSans.variable}>
      <head />
      <body className="min-h-screen antialiased font-jakarta">
        <ServiceWorkerRegister />
        <Providers>
          <PinGate>
            {/* Mobile Header - visible on mobile only */}
            <MobileHeader />

            {/* Main Layout Container - flex for sidebar + content */}
            <div className="flex flex-col md:flex-row bg-background">
              {/* Desktop Sidebar - visible on md+ screens */}
              <Sidebar />
              
              {/* Main Content Area */}
              <main className="flex-1 overflow-y-auto p-4 pt-14 md:pt-0 md:p-6 lg:p-8 max-w-6xl mx-auto">
                {children}
              </main>
            </div>

            {/* Mobile Bottom Navigation - visible on mobile only */}
            <BottomNavigation />
          </PinGate>
        </Providers>
      </body>
    </html>
  );
}