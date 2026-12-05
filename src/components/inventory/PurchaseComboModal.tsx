"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/utils";

// SVG icons (16x16px)
const checkIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);

const xIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="6" y1="18" x2="18" y2="6"></line>
  </svg>
);

interface PurchaseComboModalProps {
  product: any;
  onClose: () => void;
  store: any;
}

export function PurchaseComboModal({ product, onClose, store }: PurchaseComboModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [totalPrice, setTotalPrice] = useState<number>(0);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Calculate unit cost in real time
  const unitCost = totalPrice / (quantity || 1);
  const isValid = quantity > 0 && totalPrice > 0;

  const handleQuantityChange = (value: number) => {
    const newQty = Math.max(1, value);
    setQuantity(newQty);
  };

  const handleSubmit = () => {
    if (!isValid) {
      alert("Por favor ingresa la cantidad y el valor total");
      return;
    }

    const now = new Date();
    
    // Use the store's createPurchaseOrder method
    const order = store.createPurchaseOrder(
      product.id,
      quantity,
      totalPrice,
      new Date(date)
    );

    const successIcon = (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      );

      const errorIcon = (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="6" y1="18" x2="18" y2="6"></line>
        </svg>
      );

    if (order) {
      alert(`${successIcon} Compra registrada\nCantidad: ${quantity} unidades\nCosto unitario: ${formatCurrency(unitCost)}\nTotal: ${formatCurrency(totalPrice)}`);
      onClose();
    } else {
      alert(`${errorIcon} Error al registrar la compra`);
    }
  };

  const currentBalance = store?.getInventoryBalances?.().get(product.id) || { quantity: 0, wacCostPerUnit: 0 };

  return (
    <div className="fixed inset-0 z-50 bg-black\/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="bg-card rounded-xl w-full max-w-md p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-pink-700">
            Registrar Nueva Compra
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 hover:bg-pink-50 transition-colors"
          >
            <svg className="h-5 w-5 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="6" y1="18" x2="18" y2="6" />
            </svg>
          </button>
        </div>

        {/* Product Info */}
        <div className="p-4 mb-4 bg-pink-50 rounded-xl border border-pink-200">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-pink-100">
              <svg className="h-5 w-5 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="3" y1="9" x2="21" y2="9" />
              </svg>
            </div>
            <div>
              <h3 className="font-medium text-pink-800">{product.name}</h3>
              <p className="text-xs text-pink-600">SKU: {product.sku}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-4">
          {/* Date */}
          <div>
            <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
              <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="3" y1="8" x2="21" y2="8" />
              </svg>
              Fecha de compra
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400"
            />
          </div>

          {/* Quantity */}
          <div>
            <label className="text-xs font-medium text-secondary mb-1.5">
              Cantidad total del combo
            </label>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleQuantityChange(quantity - 1)}
                disabled={quantity <= 1}
                className="w-10 h-10 flex items-center justify-center border border-pink-200 rounded-lg hover:bg-pink-50 disabled:opacity-50 disabled:cursor-not-allowed"
                type="button"
              >
                -
              </button>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
                className="flex-1 text-center py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
                dir="numeric"
              />
              <button
                onClick={() => handleQuantityChange(quantity + 1)}
                className="w-10 h-10 flex items-center justify-center border border-pink-200 rounded-lg hover:bg-pink-50"
                type="button"
              >
                +
              </button>
            </div>
          </div>

          {/* Total Price */}
          <div>
            <label className="text-xs font-medium text-secondary mb-1.5">
              Valor pagado por combo (COP)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={totalPrice || ""}
              onChange={(e) => setTotalPrice(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
              placeholder="0"
            />
          </div>

          {/* Real-time Calculation */}
          {quantity > 0 && totalPrice > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-700 mb-2 flex items-center gap-2">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <path d="M12 15v-4m-2 1h4" />
                </svg>
                Cálculo en Vivo
              </h4>
              <div className="text-sm space-y-1">
                <p className="text-blue-800">
                  <span className="text-secondary">Costo unitario:</span>{" "}
                  <span className="font-medium text-blue-700">{formatCurrency(unitCost)}</span>
                </p>
                <p className="text-blue-800">
                  <span className="text-secondary">WAC actual:</span>{" "}
                  <span className="font-medium text-blue-700">{formatCurrency(currentBalance.wacCostPerUnit)}</span>
                </p>
                <p className="text-blue-800">
                  <span className="text-secondary">Nueva cantidad en inventario:</span>{" "}
                  <span className="font-medium text-blue-700">
                    {(currentBalance.quantity || 0) + quantity}
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-pink-300 rounded-lg text-pink-700 hover:bg-pink-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={!isValid}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
              isValid
                ? "bg-pink-500 hover:bg-pink-600 text-white"
                : "bg-pink-200 text-pink-400 cursor-not-allowed"
            }`}
          >
            Registrar Compra
          </button>
        </div>
      </div>
    </div>
  );
}