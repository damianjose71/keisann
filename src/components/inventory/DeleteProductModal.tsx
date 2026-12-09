"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface DeleteProductModalProps {
  product: any;
  store: any;
  onClose: () => void;
}

export function DeleteProductModal({
  product,
  store,
  onClose,
}: DeleteProductModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDelete = async () => {
    if (isDeleting) return;

    setIsDeleting(true);
    setErrorMessage(null);

    try {
      await store.deleteProductRecord(product.id);
      onClose();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : String(error)
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={isDeleting ? undefined : onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-card p-4 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-pink-700">Eliminar producto</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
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

        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p className="font-semibold">{product?.name}</p>
          <p className="mt-1 text-xs">SKU: {product?.sku}</p>
          <p className="mt-3">
            Dejará de aparecer en el inventario. El historial de ventas y
            compras se conserva.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <p className="font-semibold">No se pudo eliminar</p>
            <p className="mt-1 break-words">{errorMessage}</p>
          </div>
        )}

        <div className="mt-4 flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleDelete}
            disabled={isDeleting}
            className="flex-1"
          >
            {isDeleting ? "Eliminando..." : "Eliminar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
