"use client";

import { useState, useEffect } from "react";
import { getStore } from "@/lib/store";
import { formatCurrency, ProductType } from "@/lib/utils";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PurchaseComboModal } from "@/components/inventory/PurchaseComboModal";
import { EditProductModal } from "@/components/inventory/EditProductModal";
import { DeleteProductModal } from "@/components/inventory/DeleteProductModal";
import { PackagingItems } from "@/components/inventory/PackagingItems";

// Warning icon SVG
const warningIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path stroke="none" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM12 8v4"></path>
    <circle cx="12" cy="16" r="1"></circle>
  </svg>
);

export default function InventarioPage() {
  const [store, setStore] = useState<any>(null);
  const [, setStoreVersion] = useState(0);
  const [activeTab, setActiveTab] = useState<"cases" | "packaging">("cases");
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [deletingProduct, setDeletingProduct] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const storeInstance = getStore();
    setStore(storeInstance);

    const handleStoreUpdate = () => {
      // The store instance is a singleton, so setting the same object does
      // not re-render. Bump a version to force the page to read fresh data.
      setStoreVersion((version) => version + 1);
    };

    window.addEventListener("keisann-store-updated", handleStoreUpdate);
    return () => window.removeEventListener("keisann-store-updated", handleStoreUpdate);
  }, []);

  const handlePurchaseClick = () => {
    setSelectedProduct(null);
    setShowPurchaseModal(true);
  };

  const getFilteredProducts = () => {
    const products = store?.getProducts?.() || [];
    let filtered = products.filter((p: any) => p.type === ProductType.CASE);
    
    if (searchTerm) {
      filtered = filtered.filter((p: any) => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return filtered;
  };

  const filteredProducts = getFilteredProducts();

  return (
    <div className="flex-1 p-4 md:p-6 lg:p-8 pb-24 md:pb-6 bg-background">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-pink-700 mb-2">Inventario</h1>
          <p className="text-secondary">Gestión de fundas y empaques</p>
        </div>
        <Button
          onClick={handlePurchaseClick}
          className="w-full sm:w-auto"
          size="md"
        >
          <svg
            className="h-4 w-4 mr-2"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Registrar compra
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab("cases")}
          className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === "cases"
              ? "bg-pink-500 text-white"
              : "border border-pink-200 text-pink-700 hover:bg-pink-50"
          }`}>
          Fundas disponibles
        </button>
        <button
          onClick={() => setActiveTab("packaging")}
          className={`flex-1 px-4 py-2 rounded-lg font-medium transition-all ${
            activeTab === "packaging"
              ? "bg-pink-500 text-white"
              : "border border-pink-200 text-pink-700 hover:bg-pink-50"
          }`}>
          Empaque e insumos
        </button>
      </div>

      {activeTab === "cases" && (
        <div>
          {/* Search */}
          <div className="mb-4">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-pink-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder="Buscar fundas por nombre o SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400"
              />
            </div>
          </div>

          {/* Products Grid */}
          {filteredProducts.length === 0 ? (
            <Card className="p-8 text-center">
              <svg className="h-12 w-12 text-pink-200 mx-auto mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="3" y1="9" x2="21" y2="9" />
              </svg>
              <h3 className="text-lg font-medium text-secondary mb-2">No hay fundas registradas</h3>
              <p className="text-sm text-secondary mb-4">
                Agrega fundas al inventario para empezar
              </p>
              <Button onClick={handlePurchaseClick}>
                + Registrar compra
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProducts.map((product: any) => {
                const balance = store?.getInventoryBalances?.().get(product.id) || { quantity: 0, wacCostPerUnit: 0 };
                const stock = balance.quantity;
                const wacCost = balance.wacCostPerUnit;
                const suggestedPrice = wacCost * 2;
                const isLowStock = stock <= 2;
                
                return (
                  <Card key={product.id} className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="font-medium text-pink-700 text-sm truncate">
                          {product.name}
                        </h3>
                        <p className="text-xs text-secondary">
                          SKU: {product.sku}
                        </p>
                      </div>
                      {isLowStock && (
                        <span className="status-badge-low-stock flex items-center gap-1">
                          {warningIcon}
                          <span>Stock bajo</span>
                        </span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                      <div>
                        <span className="text-secondary text-xs">Stock</span>
                        <p className="font-bold text-pink-700">{stock}</p>
                      </div>
                      <div>
                        <span className="text-secondary text-xs">WAC</span>
                        <p className="font-bold text-pink-700">{formatCurrency(wacCost)}</p>
                      </div>
                    </div>
                    
                    <div className="border-t border-pink-100 pt-3 mb-3">
                      <p className="text-xs text-secondary mb-1">Precio sugerido:</p>
                      <p className="font-bold text-pink-700">{formatCurrency(suggestedPrice)}</p>
                      <p className="text-xs text-secondary mt-1">
                        Ganancia: ~{formatCurrency(suggestedPrice - wacCost - 2000)}
                      </p>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingProduct(product)}
                        className="flex-1"
                      >
                        Editar
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeletingProduct(product)}
                        className="flex-1"
                      >
                        Eliminar
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "packaging" && (
        <PackagingItems store={store} />
      )}

      {/* Purchase Modal */}
      {showPurchaseModal && (
        <PurchaseComboModal
          product={selectedProduct}
          onClose={() => {
            setShowPurchaseModal(false);
            setSelectedProduct(null);
          }}
          store={store}
        />
      )}

      {editingProduct && (
        <EditProductModal
          product={editingProduct}
          store={store}
          onClose={() => setEditingProduct(null)}
        />
      )}

      {deletingProduct && (
        <DeleteProductModal
          product={deletingProduct}
          store={store}
          onClose={() => setDeletingProduct(null)}
        />
      )}
    </div>
  );
}
