"use client";

import { useState, useEffect } from "react";
import { getStore } from "@/lib/store";
import { formatCurrency, ProductType } from "@/lib/utils";

const DAYS_OF_WEEK = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

interface DayOrder {
  id: string;
  customerName: string;
  items: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  shippingType?: string;
  netProfit?: number;
}

// SVG icons (16x16px)
const leftArrowIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6"></polyline>
  </svg>
);

const rightArrowIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"></polyline>
  </svg>
);

export default function CalendarioPage() {
  const [store, setStore] = useState<any>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [ordersByDate, setOrdersByDate] = useState<Record<string, DayOrder[]>>({});

  const daysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const startDayOfWeek = (date: Date) => {
    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
    return firstDay.getDay();
  };

  const goToMonth = (offset: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + offset);
    setCurrentDate(newDate);
    if (selectedDay) {
      if (newDate.getMonth() !== selectedDay.getMonth() || newDate.getFullYear() !== selectedDay.getFullYear()) {
        setSelectedDay(null);
      }
    }
  };

  useEffect(() => {
    const storeInstance = getStore();
    setStore(storeInstance);

    const allOrders = storeInstance.getSaleOrders?.() || [];
    const ordersMap: Record<string, DayOrder[]> = {};

    allOrders.forEach((order: any) => {
      const orderDate = new Date(order.date);
      const dateKey = orderDate.toISOString().split('T')[0];
      
      if (!ordersMap[dateKey]) {
        ordersMap[dateKey] = [];
      }
      
      const productMap = new Map(
        storeInstance.getProducts?.().map((p: any) => [p.id, p]) || []
      );

      ordersMap[dateKey].push({
        id: order.id,
        customerName: order.customerName,
        items: order.items?.map((item: any) => ({
          ...item,
          product: productMap.get(item.productId) || null
        })) || [],
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        status: order.status,
        shippingType: order.shippingType,
        netProfit: order.netProfit
      });
    });

    setOrdersByDate(ordersMap);
  }, []);

  const getOrdersForDay = (day: number) => {
    const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toISOString().split('T')[0];
    return ordersByDate[dateStr] || [];
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, { text: string; color: string }> = {
      pending: { text: "Pendiente de entrega", color: "bg-yellow-100 text-yellow-800" },
      delivered: { text: "Entregado", color: "bg-blue-100 text-blue-800" },
      completed: { text: "Completado / Pagado", color: "bg-green-100 text-green-800" },
      paid: { text: "Pagado", color: "bg-green-100 text-green-800" },
    };
    return labels[status] || { text: status, color: "bg-gray-100 text-gray-800" };
  };

  const handleStatusChange = (orderId: string, currentStatus: string) => {
    if (!store) return;
    
    const newStatus = currentStatus === "pending" ? "paid" : 
                      currentStatus === "paid" ? "completed" : "pending";
    
    store.updateSaleOrder(orderId, (order: any) => ({
      ...order,
      status: newStatus
    }));

    window.dispatchEvent(new CustomEvent("keisann-store-updated"));
  };

  const renderCalendar = () => {
    const totalDays = daysInMonth(currentDate);
    const startDay = startDayOfWeek(currentDate);
    const dates: (number | null)[] = [];

    // Fill previous days
    for (let i = 0; i < startDay; i++) {
      dates.push(null);
    }

    // Fill current month days
    for (let day = 1; day <= totalDays; day++) {
      dates.push(day);
    }

    return dates.map((day, index) => {
      if (day === null) {
        return <div key={`empty-${index}`} className="calendar-empty-cell"></div>;
      }

      const dayOrders = getOrdersForDay(day);
      const hasOrders = dayOrders.length > 0;
      const totalSales = dayOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      const isSelected = selectedDay && selectedDay.getDate() === day && selectedDay.getMonth() === currentDate.getMonth() && selectedDay.getFullYear() === currentDate.getFullYear();

      return (
        <button
          key={day}
          onClick={() => setSelectedDay(hasOrders ? new Date(currentDate.getFullYear(), currentDate.getMonth(), day) : null)}
          className={`calendar-day ${hasOrders ? 'calendar-day-has-orders' : ''} ${isSelected ? 'calendar-day-selected' : ''}`}>
          <span className={`calendar-day-number ${hasOrders ? 'has-orders' : ''}`}>{day}</span>
          {hasOrders && (
            <div className="calendar-order-indicator">
              <span className="calendar-order-dot"></span>
              <span className="calendar-order-count">{dayOrders.length}</span>
            </div>
          )}
        </button>
      );
    });
  };

  const isSelectedDay = selectedDay !== null;
  const selectedOrders = isSelectedDay ? getOrdersForDay(selectedDay.getDate()) : [];
  const selectedDateStr = selectedDay ? selectedDay.toISOString().split('T')[0] : "";

  return (
    <div className="flex-1 p-4 md:p-6 lg:p-8 pb-24 md:pb-6 bg-background">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-pink-700 mb-2">Calendario de Pedidos</h1>
        <p className="text-secondary">Visualiza y gestiona tus pedidos por día</p>
      </div>

      {/* Calendar Header */}
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={() => goToMonth(-1)}
          className="calendar-nav-btn">
          {leftArrowIcon}
          Mes Anterior
        </button>
        <h2 className="text-xl font-bold text-pink-700">
          {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
        </h2>
        <button
          onClick={() => goToMonth(1)}
          className="calendar-nav-btn">
          Mes Siguiente
          {rightArrowIcon}
        </button>
      </div>

      {/* Day Names - Header */}
      <div className="calendar-days-header">
        {DAYS_OF_WEEK.map((day) => (
          <div key={day} className="calendar-day-name">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="calendar-grid">
        {renderCalendar()}
      </div>

      {/* Selected Day Details */}
      {isSelectedDay && (
        <div className="border-t border-pink-100 pt-4">
          <h3 className="text-lg font-medium text-pink-700 mb-3">
            Pedidos del {selectedDateStr}
          </h3>
          
          {selectedOrders.length === 0 ? (
            <p className="text-secondary">No hay pedidos registrados para este día</p>
          ) : (
            <div className="space-y-3">
              {selectedOrders.map((order) => {
                const statusInfo = getStatusLabel(order.status);
                const totalItems = order.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
                const firstItem = order.items[0];
                const productId = firstItem?.productId || "";
                const product = store?.getProductById?.(productId);
                const dominantItem = product || { name: "Funda desconocida" };
                
                return (
                  <div key={order.id} className="bg-card rounded-xl p-4 border border-pink-100 shadow-sm">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-medium text-pink-700">{order.customerName}</h4>
                        <p className="text-sm text-secondary">
                          {dominantItem.name} - {totalItems} uds
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}>
                        {statusInfo.text}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <p className="text-xs text-secondary">Valor total</p>
                        <p className="font-bold text-pink-700">{formatCurrency(order.totalAmount)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-secondary">Método</p>
                        <p className="font-medium text-pink-700">
                          {order.paymentMethod === "cash" ? "Efectivo" : "Transferencia"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-secondary">Domicilio</p>
                        <p className="font-medium text-pink-700">
                          {order.shippingType === "delivery" ? "Sí" : "No"}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleStatusChange(order.id, order.status)}
                      className="w-full px-3 py-1.5 rounded-lg bg-pink-500 hover:bg-pink-600 text-white text-sm font-medium transition-colors">
                      Cambiar a {order.status === "pending" ? "Pagado" : order.status === "paid" ? "Completado" : "Pendiente"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}