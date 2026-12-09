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

type ColorEntry = {
  id: string;
  name: string;
  quantity: string;
};

const slugify = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const COLOR_OPTIONS = [
  "Negro",
  "Blanco",
  "Rosa",
  "Beige",
  "Azul",
  "Rojo",
  "Morado",
  "Verde",
  "Gris",
  "Café",
  "Vinotinto",
  "Lila",
  "Celeste",
  "Naranja",
  "Amarillo",
  "Dorado",
  "Plateado",
  "Transparente",
];

const makeUniqueSku = (
  baseSku: string,
  colorName: string,
  usedSkus: Set<string>
): string => {
  const base = `${baseSku}-${slugify(colorName) || "COLOR"}`;
  let candidate = base;
  let suffix = 2;

  while (usedSkus.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  usedSkus.add(candidate);
  return candidate;
};

export function PurchaseComboModal({ product, onClose, store }: PurchaseComboModalProps) {
  const [selectedProductId, setSelectedProductId] = useState(product?.id || "");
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
  const [colors, setColors] = useState<ColorEntry[]>([]);

  const selectedProduct = selectedProductId
    ? store?.getProductById?.(selectedProductId) ?? null
    : null;
  const isNewProduct = !selectedProduct?.id;
  const activeProducts = store?.getProducts?.() || [];
  const totalPrice = parseAmount(priceInput);
  const unitCost = totalPrice / (quantity || 1);
  const isValid = quantity > 0 && totalPrice > 0;
  const backendError = store?.getBackendError?.() ?? null;

  const currentBalance = !isNewProduct
    ? store?.getInventoryBalances?.().get(selectedProduct.id) || {
        quantity: 0,
        wacCostPerUnit: 0,
      }
    : { quantity: 0, wacCostPerUnit: 0 };

  const colorQuantity = colors.reduce(
    (sum, color) => sum + parseAmount(color.quantity),
    0
  );

  const handleQuantityChange = (value: number) => {
    const newQty = Math.max(1, value);
    setQuantity(newQty);
    setErrorMessage(null);
  };

  const handleProductSelection = (productId: string) => {
    setSelectedProductId(productId);
    setCreatedProduct(null);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const addColor = () => {
    const nextColorCount = colors.length + 1;
    const effectiveQuantity = Math.max(quantity, nextColorCount);

    // Every color needs at least one unit. If the total quantity is lower
    // than the number of colors, grow it automatically.
    if (quantity < nextColorCount) {
      setQuantity(nextColorCount);
    }

    setColors((current) => {
      const next = [
        ...current,
        {
          id: crypto.randomUUID(),
          name: "",
          quantity: current.length === 0 ? String(effectiveQuantity) : "1",
        },
      ];

      // When all units are already assigned, take one unit from the previous
      // color so the new row can be added without breaking the total.
      if (current.length > 0) {
        const currentTotal = current.reduce(
          (sum, color) => sum + parseAmount(color.quantity),
          0
        );
        if (currentTotal + 1 > effectiveQuantity) {
          for (let index = next.length - 2; index >= 0; index -= 1) {
            const rowQuantity = parseAmount(next[index].quantity);
            if (rowQuantity > 1) {
              next[index] = {
                ...next[index],
                quantity: String(rowQuantity - 1),
              };
              break;
            }
          }
        }
      }

      return next;
    });
    setErrorMessage(null);
  };

  const updateColor = (
    id: string,
    field: "name" | "quantity",
    value: string
  ) => {
    setColors((current) =>
      current.map((color) =>
        color.id === id ? { ...color, [field]: value } : color
      )
    );
    setErrorMessage(null);
  };

  const removeColor = (id: string) => {
    setColors((current) => current.filter((color) => color.id !== id));
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    if (isSaving) return;

    if (!store) {
      setErrorMessage("El inventario todavía no está disponible. Intenta de nuevo.");
      return;
    }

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

    const colorEntries = colors.map((color) => ({
      name: color.name.trim(),
      quantity: parseAmount(color.quantity),
    }));

    const usesColors = isNewProduct && colorEntries.length > 0;

    if (
      (isNewProduct || usesColors) &&
      (!newProductName.trim() || !newProductSku.trim())
    ) {
      setErrorMessage(
        "No se puede guardar: escribe el nombre y el SKU del producto nuevo."
      );
      return;
    }

    if (usesColors) {
      if (colorEntries.some((color) => !color.name || color.quantity <= 0)) {
        setErrorMessage(
          "Completa el nombre y la cantidad de cada color."
        );
        return;
      }

      const totalColors = colorEntries.reduce(
        (sum, color) => sum + color.quantity,
        0
      );
      if (totalColors !== quantity) {
        setErrorMessage(
          `La suma de los colores (${totalColors}) debe ser igual a la cantidad total (${quantity}).`
        );
        return;
      }

      const normalizedNames = colorEntries.map((color) =>
        color.name.toLowerCase()
      );
      if (new Set(normalizedNames).size !== normalizedNames.length) {
        setErrorMessage("Hay colores repetidos. Usa un nombre distinto para cada uno.");
        return;
      }
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const purchaseDate = new Date(`${date}T12:00:00`);

      if (usesColors) {
        const now = new Date();
        const salePrice =
          parseAmount(salePriceInput) || Math.round(unitCost * 2);
        const baseName = newProductName.trim();
        const baseSku = newProductSku.trim().toUpperCase();
        const usedSkus = new Set<string>(
          (store.getAllProducts?.() || activeProducts).map((existing: any) =>
            String(existing.sku).toUpperCase()
          )
        );

        let remainingTotal = totalPrice;
        const entries = colorEntries.map((color, index) => {
          const amount =
            index === colorEntries.length - 1
              ? remainingTotal
              : Math.round((totalPrice * color.quantity) / quantity);
          remainingTotal -= amount;

          return {
            product: {
              id: crypto.randomUUID(),
              sku: makeUniqueSku(baseSku, color.name, usedSkus),
              name: `${baseName} - ${color.name}`,
              type: "case",
              unitPrice: salePrice,
              costPerUnit: Math.round(unitCost),
              wacCostPerUnit: 0,
              description: `Color: ${color.name}`,
              isActive: true,
              createdAt: now,
              updatedAt: now,
            },
            quantity: color.quantity,
            totalPrice: amount,
          };
        });

        const order = await store.createComboPurchase(entries, purchaseDate);

        setSuccessMessage(
          `Compra registrada: ${quantity} unidades en ${entries.length} colores ` +
            `por ${formatCurrency(order.totalAmount)}.`
        );
        window.setTimeout(onClose, 1800);
        return;
      }

      let targetProduct = selectedProduct?.id ? selectedProduct : createdProduct;

      if (!targetProduct) {
        const now = new Date();
        const salePrice =
          parseAmount(salePriceInput) || Math.round(unitCost * 2);

        // The product is added locally first; createPurchaseOrder() then
        // upserts it to Supabase before writing the purchase order.
        targetProduct = {
          id: crypto.randomUUID(),
          sku: newProductSku.trim().toUpperCase(),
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
        purchaseDate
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
        className="bg-card rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 shadow-xl"
        style={{ maxWidth: "32rem" }}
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
          <label className="text-xs font-medium text-secondary mb-1.5 block">
            Registrar para
          </label>
          <select
            value={selectedProductId}
            onChange={(e) => handleProductSelection(e.target.value)}
            disabled={isSaving}
            className="w-full px-3 py-2 border border-pink-200 rounded-lg bg-white focus:ring-2 focus:ring-pink-400"
          >
            <option value="">Nuevo producto / combo</option>
            {activeProducts.map((existing: any) => {
              const existingBalance =
                store?.getInventoryBalances?.().get(existing.id);
              return (
                <option key={existing.id} value={existing.id}>
                  {existing.name} · Stock {existingBalance?.quantity ?? 0}
                </option>
              );
            })}
          </select>

          {isNewProduct ? (
            <div className="mt-3 rounded-lg bg-white/70 p-2.5">
              <p className="text-sm font-semibold text-pink-800">
                Producto nuevo
              </p>
              <p className="text-xs text-pink-600 mt-0.5">
                Define la cantidad y los colores abajo; luego completa nombre,
                SKU y precio.
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-3 mt-3">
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
                <h3 className="font-medium text-pink-800">
                  {selectedProduct.name}
                </h3>
                <p className="text-xs text-pink-600">
                  SKU: {selectedProduct.sku} · Stock actual:{" "}
                  {currentBalance.quantity}
                </p>
              </div>
            </div>
          )}
          {!isNewProduct && (
            <p className="mt-3 text-xs text-pink-600">
              Este producto ya existe. Para registrar otro color, elige “Nuevo
              producto / combo”.
            </p>
          )}
        </div>

        {/* Content */}
        <div className="space-y-4">
          {/* Quantity */}
          <div>
            <label className="text-xs font-medium text-secondary mb-1.5">
              {isNewProduct ? "Cantidad total del combo" : "Cantidad a agregar"}
            </label>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleQuantityChange(quantity - 1)}
                disabled={quantity <= 1}
                className="w-10 h-10 shrink-0 flex items-center justify-center border border-pink-200 rounded-lg hover:bg-pink-50 disabled:opacity-50 disabled:cursor-not-allowed"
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
                style={{ width: "4.25rem" }}
                className="shrink-0 text-center py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
              />
              <button
                onClick={() => handleQuantityChange(quantity + 1)}
                className="w-10 h-10 shrink-0 flex items-center justify-center border border-pink-200 rounded-lg hover:bg-pink-50"
                type="button"
              >
                +
              </button>
              <span className="ml-1 text-xs text-secondary">unidades</span>
            </div>
          </div>

          {/* Colors (new products only) */}
          {isNewProduct && (
            <div className="rounded-xl border border-pink-200 bg-white p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-pink-800">
                    Colores del combo
                  </p>
                  <p className="text-xs text-secondary mt-0.5">
                    Si el combo trae varios colores, agrégalos aquí. Ejemplo:
                    Negro 2, Rosa 4.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addColor}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-pink-300 px-2.5 py-1.5 text-xs font-medium text-pink-700 transition-colors hover:bg-pink-50"
                >
                  + Agregar color
                </button>
              </div>

              <datalist id="keisann-color-options">
                {COLOR_OPTIONS.map((colorOption) => (
                  <option key={colorOption} value={colorOption} />
                ))}
              </datalist>

              {colors.length === 0 ? (
                <p className="mt-3 text-xs text-secondary">
                  Sin colores: se registrará un solo producto. Si el combo trae
                  varios colores, pulsa “Agregar color”.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  <div className="grid grid-cols-[minmax(0,1fr)_52px_32px] items-center gap-2 px-1 text-[10px] font-medium uppercase tracking-wide text-secondary">
                    <span>Color</span>
                    <span className="text-center">Cant.</span>
                    <span />
                  </div>
                  {colors.map((color, index) => (
                    <div
                      key={color.id}
                      className="grid grid-cols-[minmax(0,1fr)_52px_32px] items-center gap-2"
                    >
                      <input
                        type="text"
                        list="keisann-color-options"
                        value={color.name}
                        onChange={(e) =>
                          updateColor(color.id, "name", e.target.value)
                        }
                        placeholder={`Elige o escribe el color ${index + 1}`}
                        className="w-full min-w-0 px-2.5 py-2.5 text-sm border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={color.quantity}
                        onChange={(e) =>
                          updateColor(
                            color.id,
                            "quantity",
                            e.target.value.replace(/\D/g, "")
                          )
                        }
                        aria-label={`Cantidad de ${color.name || `color ${index + 1}`}`}
                        className="w-full px-1 py-2.5 text-center text-sm border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
                      />
                      <button
                        type="button"
                        onClick={() => removeColor(color.id)}
                        aria-label="Quitar color"
                        className="flex w-8 h-8 items-center justify-center justify-self-center rounded-lg text-pink-600 transition-colors hover:bg-pink-50"
                      >
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <line x1="6" y1="18" x2="18" y2="6" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {colors.length > 0 && (
                <p
                  className={`mt-2 text-xs ${
                    colorQuantity === quantity
                      ? "text-emerald-700"
                      : "text-red-600"
                  }`}
                >
                  {colorQuantity === quantity
                    ? `Listo: ${colorQuantity} de ${quantity} unidades asignadas.`
                    : colorQuantity < quantity
                      ? `Faltan ${quantity - colorQuantity} unidades por asignar (${colorQuantity} de ${quantity}).`
                      : `Sobran ${colorQuantity - quantity} unidades (${colorQuantity} de ${quantity}).`}
                </p>
              )}
            </div>
          )}

          {/* New product details */}
          {isNewProduct && (
            <div className="rounded-xl border border-pink-200 bg-white p-3">
              <p className="text-sm font-semibold text-pink-800">
                Datos del producto nuevo
              </p>
              <div className="mt-3 space-y-3">
                <input
                  type="text"
                  value={newProductName}
                  onChange={(e) => {
                    setNewProductName(e.target.value);
                    setCreatedProduct(null);
                    setErrorMessage(null);
                  }}
                  placeholder="Nombre base (ej. Funda iPhone 15)"
                  className="w-full px-3 py-2 border border-pink-200 rounded-lg bg-white focus:ring-2 focus:ring-pink-400"
                />
                <input
                  type="text"
                  value={newProductSku}
                  onChange={(e) => {
                    setNewProductSku(e.target.value);
                    setCreatedProduct(null);
                    setErrorMessage(null);
                  }}
                  placeholder="SKU base (ej. CASE-I15)"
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
            </div>
          )}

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
