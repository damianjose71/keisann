"use client";

import { Card } from "@/components/ui/Card";

// SVG icons (20x20px)
const revenueIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2" />
    <path d="M12 8v4l3 3" />
  </svg>
);

const costIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="12" x2="20" y2="12" />
    <path d="M4 12h16" />
  </svg>
);

const profitIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 3 12" />
  </svg>
);

const pendingIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M9 12h6" />
    <circle cx="12" cy="9" r="1" />
  </svg>
);

interface KPICardProps {
  title: string;
  value: string;
  icon: "revenue" | "cost" | "profit" | "pending";
  color: "pink" | "blue" | "green" | "orange";
  subtitle?: string;
  positive?: boolean;
  trend?: string;
}

const iconComponents = {
  revenue: revenueIcon,
  cost: costIcon,
  profit: profitIcon,
  pending: pendingIcon,
};

const colorMap = {
  pink: {
    bg: "bg-pink-50",
    icon: "text-pink-600",
    border: "border-pink-200",
    value: "text-pink-700",
  },
  blue: {
    bg: "bg-blue-50",
    icon: "text-blue-600",
    border: "border-blue-200",
    value: "text-blue-700",
  },
  green: {
    bg: "bg-green-50",
    icon: "text-green-600",
    border: "border-green-200",
    value: "text-green-700",
  },
  orange: {
    bg: "bg-orange-50",
    icon: "text-orange-600",
    border: "border-orange-200",
    value: "text-orange-700",
  },
};

export function KPICard({ title, value, icon, color, subtitle, positive, trend }: KPICardProps) {
  const colors = colorMap[color];
  const valueColor = positive === false ? "text-orange-600" : colors.value;

  return (
    <Card className={`border ${colors.border} hover:shadow-md transition-shadow`}>
      <div className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-xs font-medium text-secondary mb-1">{title}</p>
            <h3 className={`text-xl font-bold ${valueColor} mb-1`}>{value}</h3>
            {subtitle && (
              <p className="text-xs text-secondary">{subtitle}</p>
            )}
            {trend && (
              <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
                </svg>
                {trend}
              </p>
            )}
          </div>
          <div className={`flex-shrink-0 p-2 rounded-lg ${colors.bg}`}>
            <div className={colors.icon}>{iconComponents[icon]}</div>
          </div>
        </div>
      </div>
    </Card>
  );
}