"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

interface EditProductModalProps {
  product: any;
  store: any;
  onClose: () => void;
}

const parseAmount = (value: string): number => {
  const digits = value.replace(/\D/g, "");
  return digits ? parseInt(digits, 10) : 0;
};

export function EditProductModal({
  product,
  store,
  onClose,
}: EditProductModalProps) {
  const [name, setName] = useState(product?.name ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [priceInput, setPriceInput] = useState(
    String(product?.unitPrice ?? "")
  );
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const balance = store?.getInventoryBalances?.().get(product?.id);

  const handleSubmit = async () => {
    if (isSaving) return;

    if (!name.trim() || !sku.trim()) {
      setErrorMessage("El nombre y el SKU son obligatorios.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      await store.updateProductDetails(product.id, {
        name,
        sku,
        unitPrice: parseAmount(priceInput),
      });
      onClose();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : String(error)
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={isSaving ? undefined : onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-card p-4 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-pink-700">Editar producto</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Cerrar"
            className="rounded-full p-2 transition-colors hover:bg-pink-50 disabled:opacity-50"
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
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="mb-4 rounded-xl border border-pink-200 bg-pink-50 p-3 text-xs text-pink-700">
          <p>
            Stock actual: <span className="font-semibold">{balance?.quantity ?? 0}</span>
          </p>
          <p className="mt-1">
            Costo promedio:{" "}
            <span className="font-semibold">
              {formatCurrency(balance?.wacCostPerUnit ?? 0)}
            </span>
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-secondary">
              Nombre
            </label>
            <input
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setErrorMessage(null);
              }}
              className="w-full rounded-lg border border-pink-200 px-3 py-2 focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-secondary">
              SKU
            </label>
            <input
              type="text"
              value={sku}
              onChange={(event) => {
                setSku(event.target.value.toUpperCase());
                setErrorMessage(null);
              }}
              className="w-full rounded-lg border border-pink-200 px-3 py-2 focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-secondary">
              Precio de venta (COP)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={priceInput}
              onChange={(event) => {
                setPriceInput(event.target.value);
                setErrorMessage(null);
              }}
              className="w-full rounded-lg border border-pink-200 px-3 py-2 focus:ring-2 focus:ring-pink-400"
            />
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <p className="font-semibold">No se pudo guardar</p>
            <p className="mt-1 break-words">{errorMessage}</p>
          </div>
        )}

        <div className="mt-4 flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving}
            className="flex-1"
          >
            {isSaving ? "Guardando..." : "Guardar cambios"}
          </Button>
        </div>
      </div>
    </div>
  );
}
