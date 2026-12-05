"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/utils";

interface PurchaseComboModalProps {
  product: any | null;
  onClose: () => void;
  store: any;
}

// Accept values like "50000", "50.000" or "50,000" without relying on
// type="number" (which silently discards localized COP formatting).
const parseAmount = (value: string): number => {
  const digits = value.replace(/\D/g, "");
  return digits ? parseInt(digits, 10) : 0;
};

export function PurchaseComboModal({ product, onClose, store }: PurchaseComboModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [priceInput, setPriceInput] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Used when the inventory is empty and the user registers the first product.
  const [newProductName, setNewProductName] = useState("");
  const [newProductSku, setNewProductSku] = useState("");
  const [salePriceInput, setSalePriceInput] = useState("");
  const [createdProduct, setCreatedProduct] = useState<any | null>(null);

  const isNewProduct = !product?.id;
  const totalPrice = parseAmount(priceInput);
  const unitCost = totalPrice / (quantity || 1);
  const isValid = quantity > 0 && totalPrice > 0;
  const backendError = store?.getBackendError?.() ?? null;

  const currentBalance = !isNewProduct
    ? store?.getInventoryBalances?.().get(product.id) || {
        quantity: 0,
        wacCostPerUnit: 0,
      }
    : { quantity: 0, wacCostPerUnit: 0 };

  const handleQuantityChange = (value: number) => {
    const newQty = Math.max(1, value);
    setQuantity(newQty);
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    if (isSaving) return;

    if (backendError) {
      setErrorMessage(backendError);
      return;
    }

    if (!isValid) {
      setErrorMessage(
        "No se puede guardar: ingresa una cantidad y un valor total mayores a 0."
      );
      return;
    }

    if (isNewProduct && (!newProductName.trim() || !newProductSku.trim())) {
      setErrorMessage(
        "No se puede guardar: escribe el nombre y el SKU del producto nuevo."
      );
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      let targetProduct = product?.id ? product : createdProduct;

      if (!targetProduct) {
        const now = new Date();
        const salePrice =
          parseAmount(salePriceInput) || Math.round(unitCost * 2);

        // The product is added locally first; createPurchaseOrder() then
        // upserts it to Supabase before writing the purchase order.
        targetProduct = {
          id: crypto.randomUUID(),
          sku: newProductSku.trim(),
          name: newProductName.trim(),
          type: "case",
          unitPrice: salePrice,
          costPerUnit: Math.round(unitCost),
          wacCostPerUnit: 0,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        };
        store.addProduct(targetProduct, false);
        setCreatedProduct(targetProduct);
      }

      if (!targetProduct?.id) {
        setErrorMessage(
          "No se pudo registrar la compra: no hay un producto seleccionado."
        );
        return;
      }

      const order = await store.createPurchaseOrder(
        targetProduct.id,
        quantity,
        totalPrice,
        new Date(`${date}T12:00:00`)
      );

      if (!order) {
        setErrorMessage(
          "No se pudo registrar la compra: el producto no existe en el inventario."
        );
        return;
      }

      setSuccessMessage(
        `Compra registrada: ${quantity} unidades por ${formatCurrency(totalPrice)} ` +
          `(costo unitario ${formatCurrency(unitCost)}).`
      );
      window.setTimeout(onClose, 1400);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setErrorMessage(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={isSaving ? undefined : onClose}
    >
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
            disabled={isSaving}
            className="rounded-full p-2 hover:bg-pink-50 transition-colors disabled:opacity-50"
          >
            <svg
              className="h-5 w-5 text-pink-600"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="6" y1="18" x2="18" y2="6" />
            </svg>
          </button>
        </div>

        {/* Product Info / New product */}
        <div className="p-4 mb-4 bg-pink-50 rounded-xl border border-pink-200">
          {isNewProduct ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-pink-800">
                Producto nuevo
              </p>
              <p className="text-xs text-pink-600">
                El inventario está vacío o no seleccionaste un producto. Se
                creará al registrar la compra.
              </p>
              <input
                type="text"
                value={newProductName}
                onChange={(e) => {
                  setNewProductName(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="Nombre (ej. Funda iPhone 15)"
                className="w-full px-3 py-2 border border-pink-200 rounded-lg bg-white focus:ring-2 focus:ring-pink-400"
              />
              <input
                type="text"
                value={newProductSku}
                onChange={(e) => {
                  setNewProductSku(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder="SKU (ej. CASE-I15-NEG)"
                className="w-full px-3 py-2 border border-pink-200 rounded-lg bg-white focus:ring-2 focus:ring-pink-400"
              />
              <input
                type="text"
                inputMode="numeric"
                value={salePriceInput}
                onChange={(e) => setSalePriceInput(e.target.value)}
                placeholder="Precio de venta en COP (opcional)"
                className="w-full px-3 py-2 border border-pink-200 rounded-lg bg-white focus:ring-2 focus:ring-pink-400"
              />
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-pink-100">
                <svg
                  className="h-5 w-5 text-pink-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                </svg>
              </div>
              <div>
                <h3 className="font-medium text-pink-800">{product.name}</h3>
                <p className="text-xs text-pink-600">SKU: {product.sku}</p>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="space-y-4">
          {/* Date */}
          <div>
            <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
              <svg
                className="h-4 w-4 text-pink-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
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
                type="text"
                inputMode="numeric"
                value={quantity}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "");
                  handleQuantityChange(digits ? parseInt(digits, 10) : 1);
                }}
                className="flex-1 text-center py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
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
              type="text"
              inputMode="numeric"
              value={priceInput}
              onChange={(e) => {
                setPriceInput(e.target.value);
                setErrorMessage(null);
              }}
              className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
              placeholder="Ej. 50000 o 50.000"
            />
            <p className="mt-1 text-xs text-secondary">
              Puedes escribir puntos o comas de miles; solo se usan los dígitos.
            </p>
          </div>

          {/* Real-time Calculation */}
          {quantity > 0 && totalPrice > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-700 mb-2 flex items-center gap-2">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <path d="M12 15v-4m-2 1h4" />
                </svg>
                Cálculo en Vivo
              </h4>
              <div className="text-sm space-y-1">
                <p className="text-blue-800">
                  <span className="text-secondary">Costo unitario:</span>{" "}
                  <span className="font-medium text-blue-700">
                    {formatCurrency(unitCost)}
                  </span>
                </p>
                <p className="text-blue-800">
                  <span className="text-secondary">WAC actual:</span>{" "}
                  <span className="font-medium text-blue-700">
                    {formatCurrency(currentBalance.wacCostPerUnit)}
                  </span>
                </p>
                <p className="text-blue-800">
                  <span className="text-secondary">
                    Nueva cantidad en inventario:
                  </span>{" "}
                  <span className="font-medium text-blue-700">
                    {(currentBalance.quantity || 0) + quantity}
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Backend configuration warning */}
        {backendError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
          >
            <p className="font-semibold">Supabase no está disponible</p>
            <p className="mt-1 break-words">{backendError}</p>
          </div>
        )}

        {/* Error / success feedback */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <p className="font-semibold">No se pudo registrar la compra</p>
            <p className="mt-1 break-words">{errorMessage}</p>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            <p className="font-semibold">
              {store?.isUsingSupabase?.()
                ? "Compra guardada en Supabase"
                : "Compra registrada"}
            </p>
            <p className="mt-1 break-words">{successMessage}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-4">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="flex-1 px-4 py-2 border border-pink-300 rounded-lg text-pink-700 hover:bg-pink-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSaving}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
              !isSaving
                ? "bg-pink-500 hover:bg-pink-600 text-white"
                : "bg-pink-200 text-pink-400 cursor-not-allowed"
            }`}
          >
            {isSaving ? "Guardando..." : "Registrar Compra"}
          </button>
        </div>
      </div>
    </div>
  );
}
