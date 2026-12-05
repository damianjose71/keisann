"use client";

import { Card } from "@/components/ui/Card";

interface UpcomingOrdersProps {
  store: any;
}

export function UpcomingOrders({ store }: UpcomingOrdersProps) {
  const orders = store?.searchOrdersByDate?.(new Date()) || { today: [], tomorrow: [] };
  const todayOrders = orders.today || [];
  const tomorrowOrders = orders.tomorrow || [];
  const totalUpcoming = todayOrders.length + tomorrowOrders.length;

  return (
    <Card className="p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 rounded-lg bg-blue-100">
          <svg className="h-5 w-5 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="3" y1="8" x2="21" y2="8" />
          </svg>
        </div>
        <div>
          <h3 className="text-sm font-medium text-secondary">Pedidos Próximos</h3>
          <p className="text-xs text-secondary">{totalUpcoming} pedidos esta semana</p>
        </div>
      </div>

      <div className="space-y-3">
        {todayOrders.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-pink-600 mb-2">Hoy</h4>
            {todayOrders.slice(0, 2).map((order: any) => (
              <div key={order.id} className="flex items-center gap-2 p-2 bg-pink-50 rounded-lg">
                <svg className="h-4 w-4 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-pink-800 truncate">
                    {order.customerName}
                  </p>
                  <p className="text-xs text-pink-600">
                    {order.items?.length || 0} artículos
                  </p>
                </div>
                <span className="text-xs text-pink-700">
                  {order.totalAmount?.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '0 COP'}
                </span>
              </div>
            ))}
          </div>
        )}

        {tomorrowOrders.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-blue-600 mb-2">Mañana</h4>
            {tomorrowOrders.slice(0, 2).map((order: any) => (
              <div key={order.id} className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg">
                <svg className="h-4 w-4 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-blue-800 truncate">
                    {order.customerName}
                  </p>
                  <p className="text-xs text-blue-600">
                    {order.items?.length || 0} artículos
                  </p>
                </div>
                <span className="text-xs text-blue-700">
                  {order.totalAmount?.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0, maximumFractionDigits: 0 }) || '0 COP'}
                </span>
              </div>
            ))}
          </div>
        )}

        {totalUpcoming === 0 && (
          <p className="text-xs text-secondary text-center py-2">
            No hay pedidos próximos
          </p>
        )}
      </div>
    </Card>
  );
}