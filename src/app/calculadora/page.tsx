"use client";

import { useState } from "react";
import { PACKAGING_KIT_COSTS } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";

// Warning icon SVG
const warningIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path stroke="none" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM12 8v4"></path>
    <circle cx="12" cy="16" r="1"></circle>
  </svg>
);

export default function CalculadoraPage() {
  const [comboCost, setComboCost] = useState(8000);
  const [comboQuantity, setComboQuantity] = useState(3);
  const [packagingPerOrder, setPackagingPerOrder] = useState(PACKAGING_KIT_COSTS.stickers + PACKAGING_KIT_COSTS.card + PACKAGING_KIT_COSTS.bag);
  const [deliveryCost, setDeliveryCost] = useState(0);
  const [sellingPrice, setSellingPrice] = useState(15000);

  const unitProductCost = comboCost / comboQuantity;
  const totalPackagingCost = packagingPerOrder * comboQuantity;
  const totalDeliveryCost = deliveryCost * comboQuantity;
  const totalCostPerReadyUnit = unitProductCost + packagingPerOrder + deliveryCost;
  const totalCostForCombo = unitProductCost * comboQuantity + totalPackagingCost + totalDeliveryCost;
  const grossProfitPerUnit = sellingPrice - totalCostPerReadyUnit;
  const grossProfitTotal = grossProfitPerUnit * comboQuantity;
  const marginPercentage = sellingPrice > 0 ? ((grossProfitPerUnit / sellingPrice) * 100) : 0;

  const getMarginStatus = () => {
    if (marginPercentage >= 50) return "excelente";
    if (marginPercentage >= 30) return "bueno";
    if (marginPercentage >= 20) return "aceptable";
    return "bajo";
  };

  const marginColors = {
    excelente: "bg-green-100 text-green-800",
    bueno: "bg-blue-100 text-blue-800",
    aceptable: "bg-yellow-100 text-yellow-800",
    bajo: "bg-red-100 text-red-800",
  };

  const marginLabels = {
    excelente: "Excelente margen",
    bueno: "Buen margen",
    aceptable: "Margen aceptable",
    bajo: "Margen bajo, ¡revisa!",
  };

  return (
    <div className="flex-1 p-4 md:p-6 lg:p-8 pb-24 md:pb-6 bg-background">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-pink-700 mb-2">Calculadora de Precios</h1>
        <p className="text-secondary">Simula precios y calcula rentabilidad</p>
      </div>

      {/* Input Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <div className="bg-card rounded-xl p-4 border border-pink-100">
          <h3 className="text-sm font-medium text-secondary mb-3">Costos del Combo</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-secondary mb-1.5 block">
                Costo total del combo (COP)
              </label>
              <input
                type="number"
                value={comboCost}
                onChange={(e) => setComboCost(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
                min={0}
              />
            </div>
            <div>
              <label className="text-xs text-secondary mb-1.5 block">
                Cantidad de fundas
              </label>
              <input
                type="number"
                value={comboQuantity}
                onChange={(e) => setComboQuantity(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
                min={1}
              />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl p-4 border border-pink-100">
          <h3 className="text-sm font-medium text-secondary mb-3">Costos Operativos</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-secondary mb-1.5 block">
                Empaque por pedido (COP)
              </label>
              <input
                type="number"
                value={packagingPerOrder}
                onChange={(e) => setPackagingPerOrder(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
                min={0}
              />
            </div>
            <div>
              <label className="text-xs text-secondary mb-1.5 block">
                Domicilio (COP, asumido por Keisann)
              </label>
              <input
                type="number"
                value={deliveryCost}
                onChange={(e) => setDeliveryCost(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
                min={0}
              />
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl p-4 border border-pink-100">
          <h3 className="text-sm font-medium text-secondary mb-3">Venta</h3>
          <div>
            <label className="text-xs text-secondary mb-1.5 block">
              Precio de venta por unidad (COP)
            </label>
            <input
              type="number"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
              min={0}
            />
          </div>
        </div>
      </div>

      {/* Results Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <ResultCard
          title="Costo Unitario"
          value={formatCurrency(unitProductCost)}
          subtitle={`Stickers + tarjeta + bolsa`}
          color="pink"
        />
        <ResultCard
          title="Costo Total Preparado"
          value={formatCurrency(totalCostForCombo)}
          subtitle={`Costo unidad × ${comboQuantity} + empaque (${formatCurrency(totalPackagingCost)}) + domicilio (${formatCurrency(totalDeliveryCost)})`}
          color="blue"
        />
        <ResultCard
          title="Ganancia por Unidad"
          value={formatCurrency(grossProfitPerUnit)}
          subtitle={grossProfitPerUnit >= 0 ? "Positiva" : "Negativa"}
          color={grossProfitPerUnit >= 0 ? "green" : "red"}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <ResultCard
          title="Ganancia Total Combo"
          value={formatCurrency(grossProfitTotal)}
          subtitle="Si vendes todo el combo"
          color={grossProfitTotal >= 0 ? "green" : "red"}
        />
        <ResultCard
          title="Margen de Rentabilidad"
          value={`${marginPercentage.toFixed(1)}%`}
          subtitle={marginLabels[getMarginStatus()]}
          color={marginColors[getMarginStatus()] as any}
        />
      </div>

      {/* Summary */}
      <div className="bg-card rounded-xl p-4 border border-pink-100">
        <h3 className="text-sm font-medium text-secondary mb-3">Resumen</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-secondary mb-1">Costo por unidad lista</p>
            <p className="text-lg font-bold text-pink-700">{formatCurrency(totalCostPerReadyUnit)}</p>
          </div>
          <div>
            <p className="text-xs text-secondary mb-1">Precio de venta</p>
            <p className="text-lg font-bold text-pink-700">{formatCurrency(sellingPrice)}</p>
          </div>
          <div>
            <p className="text-xs text-secondary mb-1">Utilidad neta</p>
            <p className={`text-lg font-bold ${grossProfitPerUnit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {grossProfitPerUnit >= 0 ? '+' : ''}{formatCurrency(grossProfitPerUnit)}
            </p>
          </div>
        </div>
        
        {marginPercentage < 20 && (
          <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-lg">
            <p className="text-sm text-red-800">
              {warningIcon}
              <strong>Advertencia:</strong> El margen es bajo. Considera revisar precios o optimizar costos.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultCard({ 
  title, 
  value, 
  subtitle, 
  color 
}: { 
  title: string; 
  value: string; 
  subtitle?: string; 
  color: "pink" | "blue" | "green" | "red" | "yellow";
}) {
  const colors = {
    pink: "text-pink-700 bg-pink-50",
    blue: "text-blue-700 bg-blue-50",
    green: "text-green-700 bg-green-50",
    red: "text-red-700 bg-red-50",
    yellow: "text-yellow-700 bg-yellow-50",
  };

  return (
    <div className={`bg-card rounded-xl p-4 border ${colors[color]}`}>
      <h4 className="text-xs font-medium text-secondary mb-2">{title}</h4>
      <p className="text-lg font-bold mb-1">{value}</p>
      {subtitle && (
        <p className="text-xs opacity-80">{subtitle}</p>
      )}
    </div>
  );
}