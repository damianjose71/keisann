"use client";

import { Card } from "@/components/ui/Card";
import { formatCurrency, PACKAGING_KIT_COSTS } from "@/lib/utils";

// SVG icons (16x16px)
const paperclipIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11.59a2 2 0 0 1 2 2z" />
    <path d="M7 10l5 5 5-5" />
  </svg>
);

const heartIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0l-1.83-1.73a1 1 0 0 0-1.46 0L3.16 4.61a5.5 5.5 0 0 0 0 7.78l1.83 1.73a1 1 0 0 0 0 1.46l-1.22 1.22a5.5 5.5 0 0 0 0 7.78l1.83 1.73a1 1 0 0 0 1.46 0L12 14.91l1.73 1.83a1 1 0 0 0 1.46 0l1.22-1.22a5.5 5.5 0 0 0 7.78-7.78l-1.22-1.22a1 1 0 0 0 0-1.46l1.83-1.73z" />
  </svg>
);

const shoppingBagIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2l3.68 1.42a2 2 0 0 1 2.64 0L18 2v6l-2 1V5.5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1V7L4 7V2z" />
    <path d="M6 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8" />
    <rect x="8" y="1" width="8" height="4" />
  </svg>
);

interface PackagingItemsProps {
  store: any;
}

const PACKAGING_ITEMS = [
  {
    id: "stickers",
    name: "Stickers",
    icon: paperclipIcon,
    description: "Pegatinas para acompañar cada pedido",
  },
  {
    id: "cards",
    name: "Tarjetas",
    icon: heartIcon,
    description: "Tarjetas de agradecimiento",
  },
  {
    id: "bags",
    name: "Bolsitas",
    icon: shoppingBagIcon,
    description: "Bolsitas de empaquetado",
  },
];

export function PackagingItems({ store }: PackagingItemsProps) {
  const packagingCostPerUnit = PACKAGING_KIT_COSTS.stickers + PACKAGING_KIT_COSTS.card + PACKAGING_KIT_COSTS.bag; // 2300 COP

  // Count total packaging items used
  const getPackagingStats = () => {
    const saleOrders = store?.getSaleOrders?.() || [];
    const completedOrdersList = saleOrders.filter((o: any) => o.status === "completed" || o.status === "paid");
    
    return {
      stickersUsed: completedOrdersList.length,
      cardsUsed: completedOrdersList.length,
      bagsUsed: completedOrdersList.length,
      completedOrderCount: completedOrdersList.length,
    };
  };

  const stats = getPackagingStats();
  const totalPackagingCost = stats.completedOrderCount * packagingCostPerUnit;

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <h3 className="text-sm font-medium text-secondary mb-3">Resumen de Empaque</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-pink-700">{stats.stickersUsed}</p>
            <p className="text-xs text-secondary">Stickers usados</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-pink-700">{stats.cardsUsed}</p>
            <p className="text-xs text-secondary">Tarjetas usadas</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-pink-700">{stats.bagsUsed}</p>
            <p className="text-xs text-secondary">Bolsitas usadas</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PACKAGING_ITEMS.map((item) => {
          const usedKey = `${item.id}Used` as keyof typeof stats;
          const used = stats[usedKey] || 0;
          
          return (
            <Card key={item.id} className="p-4">
              <div className="text-center">
                <div className="text-2xl mb-3">{item.icon}</div>
                <h4 className="font-medium text-pink-700 mb-1">{item.name}</h4>
                <p className="text-xs text-secondary mb-3">{item.description}</p>
                <div className="bg-pink-50 rounded-lg p-3">
                  <p className="text-sm font-medium text-pink-700">
                    {used} usados
                  </p>
                  <p className="text-xs text-secondary">
                    Costo unitario: {formatCurrency(PACKAGING_KIT_COSTS[item.id as keyof typeof PACKAGING_KIT_COSTS])}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <h3 className="text-sm font-medium text-secondary mb-3">Costos de Empaque</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-secondary">Costo por kit:</span>
            <p className="font-bold text-pink-700">{formatCurrency(packagingCostPerUnit)}</p>
          </div>
          <div>
            <span className="text-secondary">Total usado:</span>
            <p className="font-bold text-pink-700">{formatCurrency(totalPackagingCost)}</p>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-pink-100">
          <p className="text-xs text-secondary">
            Cada pedido incluye: 1 sticker, 1 tarjeta, 1 bolsa
          </p>
        </div>
      </Card>
    </div>
  );
}