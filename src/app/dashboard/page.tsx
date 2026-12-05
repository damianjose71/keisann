"use client";

import { useState, useEffect } from "react";
import { getStore } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";

import { KPICard } from "@/components/dashboard/KPICard";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { LowStockAlert } from "@/components/dashboard/LowStockAlert";
import { UpcomingOrders } from "@/components/dashboard/UpcomingOrders";
import { ROIBar } from "@/components/dashboard/ROIBar";
import { NewOrderModal } from "@/components/dashboard/NewOrderModal";
import { RegisterExpenseModal } from "@/components/dashboard/RegisterExpenseModal";

export default function DashboardPage() {
  const [store, setStore] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  useEffect(() => {
    const storeInstance = getStore();
    setStore(storeInstance);
    
    const handleStoreUpdate = () => {
      setSummary(storeInstance.getFinancialSummary());
    };
    
    handleStoreUpdate();
    
    window.addEventListener("keisann-store-updated", handleStoreUpdate);
    return () => window.removeEventListener("keisann-store-updated", handleStoreUpdate);
  }, []);

  const handleNewOrder = () => {
    if (showNewOrderModal) return;
    setShowNewOrderModal(true);
  };

  const handleRegisterExpense = () => {
    setShowExpenseModal(true);
  };

  if (!summary) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-pink-100 rounded w-1/3"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-pink-50 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24 md:pb-6 bg-background">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-pink-700 mb-2">Panel de Control</h1>
        <p className="text-secondary">Bienvenido a Keisann ERP</p>
      </div>

      {/* Quick Actions */}
      <div className="mb-6">
        <QuickActions
          onNewOrder={handleNewOrder}
          onRegisterExpense={handleRegisterExpense}
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <KPICard
          title="Ingresos Totales"
          value={formatCurrency(summary.totalRevenue)}
          icon="revenue"
          color="pink"
          trend={summary.totalRevenue > 0 ? formatCurrency(summary.totalRevenue) : "0"}
        />
        <KPICard
          title="Costos y Gastos"
          value={formatCurrency(summary.totalCostOfGoods + summary.totalExpenses)}
          icon="cost"
          color="blue"
          subtitle="COG + Gastos operativos"
        />
        <KPICard
          title="Ganancia Neta"
          value={formatCurrency(summary.netProfit)}
          icon="profit"
          color="green"
          positive={summary.netProfit >= 0}
        />
        <KPICard
          title="Por Cobrar"
          value={formatCurrency(summary.amountPending)}
          icon="pending"
          color="orange"
          subtitle="Contraentregas pendientes"
        />
      </div>

      {/* ROI Progress Bar */}
      <div className="mb-6">
        <ROIBar
          netProfit={summary.netProfit}
          initialCapital={store?.getInitialCapital?.() || 245000}
          progress={summary.roiProgress}
        />
      </div>

      {/* Alerts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <LowStockAlert store={store} />
        <UpcomingOrders store={store} />
      </div>

      {/* Modals */}
      {showNewOrderModal && (
        <NewOrderModal 
          onClose={() => setShowNewOrderModal(false)} 
          store={store}
        />
      )}
      {showExpenseModal && (
        <RegisterExpenseModal 
          onClose={() => setShowExpenseModal(false)} 
          store={store}
        />
      )}
    </div>
  );
}