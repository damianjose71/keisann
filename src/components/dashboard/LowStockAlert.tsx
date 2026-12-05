"use client";

import { Card } from "@/components/ui/Card";

// SVG icons (16x16px)
const checkIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
    <circle cx="12" cy="12" r="10" />
  </svg>
);

const batteryIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
  </svg>
);

const deviceIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <line x1="3" y1="9" x2="21" y2="9" />
  </svg>
);

const warningIcon = (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path stroke="none" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM12 8v4"></path>
    <circle cx="12" cy="16" r="1"></circle>
  </svg>
);

interface LowStockAlertProps {
  store: any;
}

export function LowStockAlert({ store }: LowStockAlertProps) {
  const lowStockCases = store?.getLowestStockCases?.() || [];

  if (lowStockCases.length === 0) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-green-100">
            {checkIcon}
          </div>
          <div>
            <h3 className="text-sm font-medium text-secondary">Sin alertas de stock bajo</h3>
            <p className="text-xs text-secondary">Todos los productos tienen stock suficiente</p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-pink-200">
      <div className="p-4">
        <h3 className="text-sm font-medium text-pink-700 mb-3 flex items-center gap-2">
          {batteryIcon}
          Stock Bajo
        </h3>
        <div className="space-y-3">
          {lowStockCases.map((product: any) => (
            <div key={product.id} className="flex items-center gap-3 p-2 bg-pink-50 rounded-lg">
              <div className="p-2 rounded-lg bg-pink-100">
                {deviceIcon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-pink-800 truncate">
                  {product.name}
                </p>
                <p className="text-xs text-pink-600">
                  Stock: {product.stock} unidades
                </p>
              </div>
              <span className="text-xs font-medium text-pink-700">
                {warningIcon}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}