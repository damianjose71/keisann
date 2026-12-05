"use client";

import { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";

interface NewOrderModalProps {
  onClose: () => void;
  store: any;
}

const PAYMENT_METHODS = [
  { value: "nequi", label: "Nequi" },
  { value: "bancolombia", label: "Bancolombia" },
  { value: "cash", label: "Efectivo" },
  { value: "cash_on_delivery", label: "Contraentrega" },
];

const STATUS_OPTIONS = [
  { value: "pending_delivery", label: "Pendiente de entrega" },
  { value: "delivered_pending_payment", label: "Entregado - Por cobrar" },
  { value: "completed", label: "Completado" },
  { value: "paid", label: "Pagado" },
];

export function NewOrderModal({ onClose, store }: NewOrderModalProps) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [customerName, setCustomerName] = useState("");
  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [shippingType, setShippingType] = useState<"customer_paid" | "keisann_paid">("customer_paid");
  const [paymentMethod, setPaymentMethod] = useState<"nequi" | "bancolombia" | "cash" | "cash_on_delivery">("cash");
  const [status, setStatus] = useState<"pending_delivery" | "delivered_pending_payment" | "completed" | "paid">("pending_delivery");
  
  const [availableCases, setAvailableCases] = useState<any[]>([]);
  const packagingCostPerUnit = 2000;

  useEffect(() => {
    const cases = store?.getProducts?.().filter((p: any) => p.type === "case") || [];
    setAvailableCases(cases);
  }, [store]);

  // Calculate suggested price (2x cost)
  const calculateSuggestedPrice = (wacCost: number) => wacCost * 2;

  const handleCaseSelect = (product: any) => {
    setSelectedCase(product);
    setQuantity(1);
    const wacCost = product.wacCostPerUnit || product.costPerUnit || 0;
    const suggestedPrice = calculateSuggestedPrice(wacCost);
    setUnitPrice(suggestedPrice);
  };

  // Get current inventory balance
  const getInventoryBalance = (productId: string) => {
    if (!store) return { quantity: 0, wacCostPerUnit: 0 };
    const balances = store.getInventoryBalances();
    return balances.get(productId) || { quantity: 0, wacCostPerUnit: 0 };
  };

  const balance = selectedCase ? getInventoryBalance(selectedCase.id) : { quantity: 0, wacCostPerUnit: 0 };

  // Calculate net profit
  const calculateNetProfit = () => {
    if (!selectedCase || unitPrice <= 0) return 0;
    
    const costWac = balance.wacCostPerUnit || 0;
    const costPackaging = packagingCostPerUnit; // Packaging cost per unit
    const shippingCostValue = shippingType === "keisann_paid" ? shippingCost : 0;
    
    const revenue = unitPrice * quantity;
    const totalCost = costWac * quantity + costPackaging + shippingCostValue;
    
    return revenue - totalCost;
  };

  const netProfit = calculateNetProfit();
  const totalRevenue = selectedCase ? unitPrice * quantity : 0;
  const totalCost = selectedCase ? (balance.wacCostPerUnit || 0) * quantity + packagingCostPerUnit : 0;

  const handleSubmit = () => {
    if (!selectedCase || !customerName) {
      alert("Por favor completa todos los campos requeridos");
      return;
    }

    const items = [{
      productId: selectedCase.id,
      quantity,
      unitPrice,
    }];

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

    const order = store.createSaleOrder(
      new Date(date),
      customerName,
      items,
      shippingCost,
      shippingType,
      paymentMethod,
      status
    );

    if (order) {
      alert(`${checkIcon} Pedido creado exitosamente\nID: ${order.id.substring(0, 8)}`);
      onClose();
    } else {
      alert(`${xIcon} Error: Stock insuficiente`);
    }
  };

  const validStock = balance.quantity >= quantity;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="bg-card rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-card border-b border-pink-200 p-4 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-pink-700">Nuevo Pedido</h2>
            <button
              onClick={onClose}
              className="rounded-full p-2 hover:bg-pink-100 transition-colors"
            >
              <svg className="h-5 w-5 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="6" y1="18" x2="18" y2="6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Date and Customer */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
                <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="3" y1="8" x2="21" y2="8" />
                </svg>
                Fecha
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
                <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v16" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                Nombre de la clienta
              </label>
              <input
                type="text"
                placeholder="Ej: María García"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400"
              />
            </div>
          </div>

          {/* Product Selection */}
          <div>
            <label className="text-xs font-medium text-secondary mb-2 flex items-center gap-2">
              <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="3" y1="9" x2="21" y2="9" />
              </svg>
              Funda a vender
            </label>
            <select
              value={selectedCase?.id || ""}
              onChange={(e) => {
                const selected = availableCases.find(c => c.id === e.target.value);
                handleCaseSelect(selected);
              }}
              className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400 bg-card"
            >
              <option value="">Seleccionar funda...</option>
              {availableCases.map((product: any) => (
                <option key={product.id} value={product.id}>
                  {product.name} - Stock: {getInventoryBalance(product.id).quantity}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity and Price */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-secondary mb-1.5">
                Cantidad
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={balance.quantity}
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-secondary">
                  uds
                </div>
              </div>
              <p className="text-xs text-secondary mt-1">
                Stock disponible: {balance.quantity}
              </p>
            </div>

            <div>
              <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
                <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M6 12h12" />
                </svg>
                Precio de venta
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={unitPrice}
                onChange={(e) => setUnitPrice(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400"
              />
              {selectedCase && (
                <p className="text-xs text-secondary mt-1">
                  Sugerido: ~{formatCurrency(calculateSuggestedPrice(selectedCase.wacCostPerUnit))}
                </p>
              )}
            </div>
          </div>

          {/* Shipping Options */}
          <div>
            <label className="text-xs font-medium text-secondary mb-2 flex items-center gap-2">
              <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12h20z" />
                <polygon points="9 16 11 12 15 16 15 10 11 6 9 10" />
              </svg>
              Valor de domicilio
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 p-3 border border-pink-200 rounded-lg cursor-pointer bg-card hover:bg-pink-50">
                <input
                  type="radio"
                  name="shipping"
                  checked={shippingType === "customer_paid"}
                  onChange={() => setShippingType("customer_paid")}
                  className="w-4 h-4 text-pink-600"
                />
                <span className="text-sm">Pagado por el cliente</span>
              </label>
              <label className="flex items-center gap-2 p-3 border border-pink-200 rounded-lg cursor-pointer bg-card hover:bg-pink-50">
                <input
                  type="radio"
                  name="shipping"
                  checked={shippingType === "keisann_paid"}
                  onChange={() => setShippingType("keisann_paid")}
                  className="w-4 h-4 text-pink-600"
                />
                <span className="text-sm">Asumido por Keisann</span>
              </label>
            </div>
            {shippingType === "keisann_paid" && (
              <div className="mt-2">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={shippingCost}
                  onChange={(e) => setShippingCost(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
                  placeholder="Valor del domicilio"
                />
              </div>
            )}
          </div>

          {/* Payment Method and Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
                <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <path d="M12 15v-4m-2 1h4" />
                </svg>
                Método de pago
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400 bg-card"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
                <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
                Estado
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400 bg-card"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Net Profit Calculation */}
          {selectedCase && (
            <div className="bg-pink-50 border border-pink-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-pink-700 mb-2">Resumen del pedido</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-secondary">Ingresos:</span>
                  <p className="font-medium text-pink-700">{formatCurrency(totalRevenue)}</p>
                </div>
                <div>
                  <span className="text-secondary">Costos:</span>
                  <p className="font-medium text-pink-700">-{formatCurrency(totalCost)}</p>
                </div>
              </div>
              <div className="border-t border-pink-200 pt-2 mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-secondary">Ganancia neta:</span>
                  <span className={`font-bold text-sm ${netProfit >= 0 ? 'text-green-600' : 'text-orange-600'}`}>
                    {netProfit >= 0 ? '+' : ''}{formatCurrency(netProfit)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="sticky bottom-0 bg-card border-t border-pink-200 p-4 rounded-b-2xl">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-pink-300 rounded-lg text-pink-700 hover:bg-pink-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={!validStock || !customerName}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                validStock && customerName
                  ? 'bg-pink-500 hover:bg-pink-600 text-white'
                  : 'bg-pink-200 text-pink-400 cursor-not-allowed'
              }`}
            >
              Crear Pedido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}