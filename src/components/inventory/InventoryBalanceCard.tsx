"use client";

import { Card } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";

// SVG icons (16x16px)
const warningIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path stroke="none" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM12 8v4"></path>
    <circle cx="12" cy="16" r="1"></circle>
  </svg>
);

const checkIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"></polyline>
  </svg>
);

interface InventoryBalanceCardProps {
  product: any;
  balance: any;
}

export function InventoryBalanceCard({ product, balance }: InventoryBalanceCardProps) {
  const stock = balance?.quantity || 0;
  const wacCost = balance?.wacCostPerUnit || 0;
  const totalValue = stock * wacCost;
  const suggestedPrice = wacCost * 2;
  const isLowStock = stock <= 2;

  return (
    <Card className="p-4">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h3 className="font-medium text-pink-700 text-sm truncate">
            {product.name}
          </h3>
          <p className="text-xs text-secondary">
            SKU: {product.sku}
          </p>
        </div>
        {isLowStock && (
          <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full flex items-center gap-1">
            {warningIcon}
            Stock bajo
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm mb-3">
        <div>
          <span className="text-secondary text-xs">Stock</span>
          <p className="font-bold text-pink-700">{stock}</p>
        </div>
        <div>
          <span className="text-secondary text-xs">WAC</span>
          <p className="font-bold text-pink-700">{formatCurrency(wacCost)}</p>
        </div>
      </div>

      <div className="border-t border-pink-100 pt-3 mb-3">
        <p className="text-xs text-secondary mb-1">Valor total:</p>
        <p className="font-bold text-pink-700">{formatCurrency(totalValue)}</p>
        <p className="text-xs text-secondary mt-1">
          Precio sugerido: {formatCurrency(suggestedPrice)}
        </p>
      </div>

      <button className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-pink-200 rounded-lg text-pink-700 hover:bg-pink-50 text-sm">
        {checkIcon}
        Ver movimientos
      </button>
    </Card>
  );
}