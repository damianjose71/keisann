"use client";

import { useState, useEffect } from "react";
import { getStore } from "@/lib/store";
import { formatCurrency, ExpenseType } from "@/lib/utils";

type MovementType = "sale" | "purchase" | "expense" | "all";

interface Movement {
  id: string;
  type: MovementType;
  date: Date;
  description: string;
  amount: number;
  relatedId?: string;
  category?: string;
}

// SVG icons (20x20px)
const saleIcon = (
  <svg className="movement-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" ry="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
    <path d="M6 16h12" />
  </svg>
);

const purchaseIcon = (
  <svg className="movement-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 12 14 4 6" />
  </svg>
);

const expenseIcon = (
  <svg className="movement-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <path d="M5 12h14" />
  </svg>
);

const chartIcon = (
  <svg className="movement-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 3v7h7" />
    <path d="M3 10v7h7" />
    <path d="M14 3v7h7" />
    <path d="M14 10v7h7" />
  </svg>
);

// Empty state icon
const emptyStateIcon = (
  <svg className="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 12H2" />
    <path d="M12 2l0 20" />
  </svg>
);

export default function MovimientosPage() {
  const [store, setStore] = useState<any>(null);
  const [filterType, setFilterType] = useState<MovementType>("all");
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth());
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const storeInstance = getStore();
    setStore(storeInstance);

    const handleStoreUpdate = () => {
      setStore(storeInstance);
    };

    window.addEventListener("keisann-store-updated", handleStoreUpdate);
    return () => window.removeEventListener("keisann-store-updated", handleStoreUpdate);
  }, []);

  const getMovements = (): Movement[] => {
    if (!store) return [];

    const movements: Movement[] = [];

    // Sales
    const saleOrders = store.getSaleOrders?.() || [];
    saleOrders.forEach((order: any) => {
      const orderDate = new Date(order.date);
      if (isInFilteredPeriod(orderDate)) {
        movements.push({
          id: order.id,
          type: "sale",
          date: orderDate,
          description: `Venta #${order.id.substring(0, 8)} - ${order.customerName || "Cliente"}`,
          amount: order.totalAmount,
          relatedId: order.id,
          category: "Venta"
        });
      }
    });

    // Purchases
    const purchaseOrders = store.getPurchaseOrders?.() || [];
    purchaseOrders.forEach((order: any) => {
      const orderDate = new Date(order.createdAt || order.receivedDate);
      if (isInFilteredPeriod(orderDate)) {
        const supplier = getSupplierName(order.supplierId);
        movements.push({
          id: order.id,
          type: "purchase",
          date: orderDate,
          description: `Compra - ${supplier}`,
          amount: -order.totalAmount,
          relatedId: order.id,
          category: "Compra"
        });
      }
    });

    // Expenses
    const expenses = store.getExpesnses?.() || [];
    expenses.forEach((expense: any) => {
      const expenseDate = new Date(expense.createdAt);
      if (isInFilteredPeriod(expenseDate)) {
        movements.push({
          id: expense.id,
          type: "expense",
          date: expenseDate,
          description: `Gasto - ${expense.description}`,
          amount: -expense.amount,
          relatedId: expense.id,
          category: "Gasto"
        });
      }
    });

    return movements.sort((a, b) => b.date.getTime() - a.date.getTime());
  };

  const getMovementTypeLabel = (type: MovementType): string => {
    switch (type) {
      case "sale": return "(Ventas)";
      case "purchase": return "(Compras)";
      case "expense": return "(Gastos)";
      default: return "";
    }
  };

  const getSupplierName = (supplierId: string) => {
    const suppliers: Record<string, string> = {
      "1": "Proveedor 1",
      "2": "Proveedor 2",
      "3": "Proveedor 3",
    };
    return suppliers[supplierId] || "Proveedor";
  };

  const isInFilteredPeriod = (date: Date) => {
    return date.getMonth() === filterMonth && date.getFullYear() === filterYear;
  };

  const filteredMovements = getMovements()
    .filter(m => filterType === "all" || m.type === filterType)
    .filter(m => {
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return m.description.toLowerCase().includes(searchLower) ||
             m.category?.toLowerCase().includes(searchLower);
    });

  const totalIncome = filteredMovements
    .filter(m => m.amount > 0)
    .reduce((sum, m) => sum + m.amount, 0);

  const totalExpenses = Math.abs(filteredMovements
    .filter(m => m.amount < 0)
    .reduce((sum, m) => sum + m.amount, 0));

  const netBalance = totalIncome - totalExpenses;

  const getMovementIcon = (type: MovementType) => {
    switch (type) {
      case "sale": return saleIcon;
      case "purchase": return purchaseIcon;
      case "expense": return expenseIcon;
      default: return chartIcon;
    }
  };

  const getTypeColor = (amount: number) => {
    if (amount > 0) return "text-green-600";
    return "text-red-600";
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  return (
    <div className="flex-1 p-4 md:p-6 lg:p-8 pb-24 md:pb-6 bg-background">
      {/* Add Movement FAB */}
      <button className="add-button" aria-label="Agregar movimiento">
        <svg className="add-button-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-pink-700 mb-2">Movimientos</h1>
        <p className="text-secondary">Historial de ingresos y egresos</p>
      </div>

      {/* Filters */}
      <div className="bg-card rounded-xl p-4 border border-pink-100 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="input-group">
            <label className="text-xs font-medium text-secondary mb-1.5 block">
              Tipo de movimiento
            </label>
            <div className="select-wrapper-with-arrow">
              <select
                className="custom-select"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as MovementType)}>
                <option value="all">Todos</option>
                <option value="sale">Ventas</option>
                <option value="purchase">Compras</option>
                <option value="expense">Gastos</option>
              </select>
              <svg className="select-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>

          <div className="input-group">
            <label className="text-xs font-medium text-secondary mb-1.5 block">
              Mes
            </label>
            <div className="select-wrapper-with-arrow">
              <select
                className="custom-select"
                value={filterMonth}
                onChange={(e) => setFilterMonth(parseInt(e.target.value))}>
                {monthNames.map((month, index) => (
                  <option key={index} value={index}>{month}</option>
                ))}
              </select>
              <svg className="select-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>

          <div className="input-group">
            <label className="text-xs font-medium text-secondary mb-1.5 block">
              Año
            </label>
            <div className="select-wrapper-with-arrow">
              <select
                className="custom-select"
                value={filterYear}
                onChange={(e) => setFilterYear(parseInt(e.target.value))}>
                {[2024, 2025, 2026, 2027].map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
              <svg className="select-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label className="text-xs font-medium text-secondary mb-1.5 block">
            Buscar
          </label>
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-pink-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Buscar por descripción o cliente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="custom-input"
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <SummaryCard
          title="Total Ingresos"
          value={formatCurrency(totalIncome)}
          color="green"
          icon={saleIcon}
        />
        <SummaryCard
          title="Total Egresos"
          value={`-${formatCurrency(totalExpenses)}`}
          color="red"
          icon={expenseIcon}
        />
        <SummaryCard
          title="Balance Neto"
          value={formatCurrency(netBalance)}
          color={netBalance >= 0 ? "green" : "red"}
          icon={netBalance >= 0 ? chartIcon : chartIcon}
        />
      </div>

      {/* Movements List */}
      <div className="bg-card rounded-xl border border-pink-100 overflow-hidden">
        <div className="p-4 border-b border-pink-100">
          <h3 className="font-medium text-pink-700">
            Movimientos de {monthNames[filterMonth]} {filterYear} 
            {filterType !== "all" && ` ${getMovementTypeLabel(filterType)}`}
          </h3>
        </div>

        {filteredMovements.length === 0 ? (
          <div className="p-8 text-center">
            {emptyStateIcon}
            <h4 className="text-lg font-medium text-secondary mb-2">No hay movimientos</h4>
            <p className="text-sm text-secondary">
              No se encontraron movimientos para el período seleccionado
            </p>
          </div>
        ) : (
          <div className="divide-y divide-pink-50">
            {filteredMovements.map((movement) => (
              <div key={movement.id} className="p-4 hover:bg-pink-50/50">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="movement-icon-container">{getMovementIcon(movement.type)}</span>
                      <h4 className="font-medium text-pink-700">{movement.description}</h4>
                    </div>
                    <p className="text-xs text-secondary">
                      {formatDate(movement.date)}
                    </p>
                  </div>
                  <div className={`font-bold ${getTypeColor(movement.amount)}`}>
                    {formatCurrency(movement.amount > 0 ? movement.amount : movement.amount)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ 
  title, 
  value, 
  color, 
  icon 
}: { 
  title: string; 
  value: string; 
  color: "green" | "red" | "blue" | "pink" | "gray";
  icon: React.ReactNode;
}) {
  const colors = {
    green: "bg-green-50 border-green-200",
    red: "bg-red-50 border-red-200",
    blue: "bg-blue-50 border-blue-200",
    pink: "bg-pink-50 border-pink-200",
    gray: "bg-gray-50 border-gray-200",
  };

  const textColors = {
    green: "text-green-700",
    red: "text-red-700",
    blue: "text-blue-700",
    pink: "text-pink-700",
    gray: "text-gray-700",
  };

  return (
    <div className={`bg-card rounded-xl p-4 border ${colors[color]}`}>
      <div className="movements-summary-card flex items-center gap-3">
        <div className="movements-summary-icon flex items-center justify-center rounded-full bg-white/50">
          {icon}
        </div>
        <div>
          <h4 className="text-xs font-medium text-secondary">{title}</h4>
          <p className={`text-lg font-bold ${textColors[color]}`}>{value}</p>
        </div>
      </div>
    </div>
  );
}