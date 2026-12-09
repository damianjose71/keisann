import type {
  Product,
  InventoryMovement,
  InventoryBalance,
  PurchaseOrder,
  SaleOrder,
  SaleOrderItem,
  FinancialTransaction,
  Expense,
} from "@/types/inventory";

import { TenantId, ProductType, ExpenseType } from "@/types/inventory";
import { InventoryMovementType } from "@/types/inventory";
import {
  supabase,
  isSupabaseConfigured,
  supabaseConfigError,
} from "./supabase";

const STORAGE_KEY = "keisann_store_v1";

// Default packaging cost per case
const DEFAULT_PACKAGING_COST = 2000;

// Kit packaging costs
export const PACKAGING_KIT_COSTS = {
  stickers: 500,
  card: 1000,
  bag: 800,
};

// Supabase columns such as unit_cost, wac_cost_per_unit or total_value are
// bigint in supabase/schema.sql, so decimal values (unit cost / WAC) must be
// rounded before insertion or Postgres rejects them (22P02).
const toInt = (value: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
};

type SupabaseErrorLike = {
  message?: string;
  details?: string;
  hint?: string;
  code?: string;
};

// Supabase returns { error } instead of throwing. Without this check the UI
// reports success even when nothing was written to the database.
const throwIfSupabaseError = (
  error: SupabaseErrorLike | null,
  context: string
): void => {
  if (!error) return;
  const details = [error.message, error.details, error.hint]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(" — ");
  const code = error.code ? ` [${error.code}]` : "";
  throw new Error(`${context}: ${details || "error desconocido de Supabase"}${code}`);
};

// Helper to convert DB row to domain type
const mapProductFromDB = (row: any): Product => ({
  id: row.id,
  sku: row.sku,
  name: row.name,
  type: row.type,
  unitPrice: Number(row.unit_price),
  costPerUnit: Number(row.cost_per_unit),
  wacCostPerUnit: Number(row.wac_cost_per_unit),
  barcode: row.barcode,
  description: row.description,
  isActive: row.is_active,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
});

const mapInventoryBalanceFromDB = (row: any): InventoryBalance => ({
  productId: row.product_id,
  quantity: Number(row.quantity),
  wacCostPerUnit: Number(row.wac_cost_per_unit),
  totalValue: Number(row.total_value),
  lastMovementAt: new Date(row.last_movement_at),
});

const mapPurchaseOrderFromDB = (row: any, items: any[] = []): PurchaseOrder => ({
  id: row.id,
  supplierId: row.supplier_id,
  items,
  subtotal: Number(row.subtotal),
  taxAmount: Number(row.tax_amount),
  totalAmount: Number(row.total_amount),
  status: row.status,
  receivedDate: row.received_date ? new Date(row.received_date) : undefined,
  userId: row.user_id,
  tenantId: row.tenant_id as TenantId,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
});

const mapSaleOrderFromDB = (row: any, items: any[] = []): SaleOrder => ({
  id: row.id,
  date: new Date(row.date),
  customerName: row.customer_name,
  customerId: row.customer_id,
  items,
  subtotal: Number(row.subtotal),
  taxAmount: Number(row.tax_amount),
  totalAmount: Number(row.total_amount),
  paymentAmount: Number(row.payment_amount),
  shippingCost: Number(row.shipping_cost),
  shippingType: row.shipping_type,
  paymentMethod: row.payment_method,
  status: row.status,
  netProfit: Number(row.net_profit),
  userId: row.user_id,
  tenantId: row.tenant_id as TenantId,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
});

const mapSaleOrderItemFromDB = (row: any): SaleOrderItem => ({
  id: row.id,
  saleOrderId: row.sale_order_id,
  productId: row.product_id,
  quantity: Number(row.quantity),
  unitPrice: Number(row.unit_price),
  totalPrice: Number(row.total_price),
  packagingCost: Number(row.packaging_cost),
});

const mapInventoryMovementFromDB = (row: any): InventoryMovement => ({
  id: row.id,
  productId: row.product_id,
  type: row.type,
  quantity: Number(row.quantity),
  costPerUnit: Number(row.cost_per_unit),
  totalCost: Number(row.total_cost),
  wacBefore: row.wac_before ? Number(row.wac_before) : undefined,
  wacAfter: row.wac_after ? Number(row.wac_after) : undefined,
  referenceId: row.reference_id,
  referenceType: row.reference_type,
  userId: row.user_id,
  tenantId: row.tenant_id as TenantId,
  createdAt: new Date(row.created_at),
});

const mapFinancialTransactionFromDB = (row: any): FinancialTransaction => ({
  id: row.id,
  type: row.type,
  amount: Number(row.amount),
  relatedId: row.related_id,
  relatedType: row.related_type,
  description: row.description,
  userId: row.user_id,
  tenantId: row.tenant_id as TenantId,
  createdAt: new Date(row.created_at),
});

const mapExpenseFromDB = (row: any): Expense => ({
  id: row.id,
  type: row.type,
  amount: Number(row.amount),
  description: row.description,
  createdAt: new Date(row.created_at),
  userId: row.user_id,
  tenantId: row.tenant_id as TenantId,
});

export interface AppState {
  products: Product[];
  inventoryMovements: InventoryMovement[];
  inventoryBalances: Map<string, InventoryBalance>;
  purchaseOrders: PurchaseOrder[];
  saleOrders: SaleOrder[];
  financialTransactions: FinancialTransaction[];
  currentTenant: TenantId;
  initialCapital: number;
  expenses: Expense[];
}

interface StorageState {
  products: Product[];
  inventoryMovements: InventoryMovement[];
  inventoryBalances: Record<string, InventoryBalance>;
  purchaseOrders: PurchaseOrder[];
  saleOrders: SaleOrder[];
  financialTransactions: FinancialTransaction[];
  currentTenant: TenantId;
  initialCapital: number;
  expenses: Expense[];
  updatedAt: string;
}

const defaultState: AppState = {
  products: [],
  inventoryMovements: [],
  inventoryBalances: new Map(),
  purchaseOrders: [],
  saleOrders: [],
  financialTransactions: [],
  currentTenant: TenantId.DEFAULT,
  initialCapital: 245000,
  expenses: [],
};

// Singleton store instance
let storeInstance: Store | null = null;

export const getStore = (): Store => {
  if (!storeInstance) {
    storeInstance = new Store();
  }
  return storeInstance;
};

export const createStore = (): Store => {
  if (!storeInstance) {
    storeInstance = new Store();
  }
  return storeInstance;
};

class Store {
  private state: AppState = { ...defaultState };
  private useSupabase: boolean;
  private isPersistingPurchase = false;

  constructor() {
    // Use Supabase if configured, otherwise fallback to localStorage
    this.useSupabase = isSupabaseConfigured && typeof window !== "undefined";
    if (typeof window !== "undefined") {
      // The initial load is async. Notify React once it finishes so the UI
      // renders the products/balances that came from Supabase instead of
      // keeping the initial empty state.
      void this.loadFromStorage().finally(() => {
        window.dispatchEvent(new Event("keisann-store-updated"));
      });
    }
  }

  getBackendError(): string | null {
    if (this.useSupabase) return null;
    return (
      supabaseConfigError ??
      "Supabase no está disponible en este navegador. Los cambios no se guardarán en el inventario."
    );
  }

  getState(): AppState {
    return this.state;
  }

  setState(updater: (state: AppState) => AppState): void {
    this.state = updater(this.state);
    this.saveToStorage();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("keisann-store-updated"));
    }
  }

  // Check if using Supabase backend
  isUsingSupabase(): boolean {
    return this.useSupabase;
  }

  getProducts(): Product[] {
    return this.state.products.filter((product) => product.isActive);
  }

  getAllProducts(): Product[] {
    return this.state.products;
  }

  getProductById(id: string): Product | undefined {
    return this.state.products.find((p) => p.id === id);
  }

  getCasesByModel(): Map<string, Product[]> {
    const cases = this.getProducts().filter(p => p.type === ProductType.CASE);
    const modelMap = new Map<string, Product[]>();
    
    cases.forEach(product => {
      const modelMatch = product.name.match(/iPhone\s*(\d+)/i);
      if (modelMatch) {
        const model = `iPhone ${modelMatch[1]}`;
        const existing = modelMap.get(model) || [];
        existing.push(product);
        modelMap.set(model, existing);
      }
    });
    
    return modelMap;
  }

  getLowestStockCases(): Product[] {
    return this.getProducts()
      .filter(p => p.type === ProductType.CASE)
      .map(p => {
        const balance = this.state.inventoryBalances.get(p.id);
        return {
          ...p,
          stock: balance?.quantity ?? 0,
        };
      })
      .filter(p => (p as any).stock <= 2)
      .sort((a, b) => ((a as any).stock ?? 0) - ((b as any).stock ?? 0));
  }

  addProduct(product: Product, sync = true): Product {
    // `sync: false` is used by the purchase modal: createPurchaseOrder()
    // persists the product together with the purchase in a single flow.
    if (!sync) this.isPersistingPurchase = true;
    try {
      this.setState((state) => ({
        ...state,
        products: [...state.products, product],
      }));
    } finally {
      if (!sync) this.isPersistingPurchase = false;
    }
    return product;
  }

  async updateProductDetails(
    id: string,
    updates: { name: string; sku: string; unitPrice: number }
  ): Promise<Product> {
    const current = this.getProductById(id);
    if (!current) {
      throw new Error("No se encontró el producto que quieres editar.");
    }

    const name = updates.name.trim();
    const sku = updates.sku.trim().toUpperCase();
    const unitPrice = Math.max(0, Math.round(updates.unitPrice));

    if (!name || !sku) {
      throw new Error("El nombre y el SKU son obligatorios.");
    }

    const duplicate = this.state.products.find(
      (product) =>
        product.id !== id && product.sku.toUpperCase() === sku
    );
    if (duplicate) {
      throw new Error(`Ya existe un producto con el SKU ${sku}.`);
    }

    const updated: Product = {
      ...current,
      name,
      sku,
      unitPrice,
      updatedAt: new Date(),
    };

    if (this.useSupabase) {
      await this.syncProduct(updated);
    }

    this.setState((state) => ({
      ...state,
      products: state.products.map((product) =>
        product.id === id ? updated : product
      ),
    }));

    return updated;
  }

  async deleteProductRecord(id: string): Promise<void> {
    const current = this.getProductById(id);
    if (!current) {
      throw new Error("No se encontró el producto que quieres eliminar.");
    }
    if (!current.isActive) return;

    // Archive instead of a hard delete: purchase/sale history stays valid and
    // the original SKU can be used again for a corrected registration.
    const updated: Product = {
      ...current,
      sku: `${current.sku}-DEL-${Date.now().toString(36).slice(-4).toUpperCase()}`,
      isActive: false,
      updatedAt: new Date(),
    };

    if (this.useSupabase) {
      await this.syncProduct(updated);
    }

    this.setState((state) => ({
      ...state,
      products: state.products.map((product) =>
        product.id === id ? updated : product
      ),
    }));
  }

  getPurchaseOrders(): PurchaseOrder[] {
    return this.state.purchaseOrders;
  }

  addPurchaseOrder(order: PurchaseOrder): PurchaseOrder {
    this.setState((state) => ({
      ...state,
      purchaseOrders: [...state.purchaseOrders, order],
    }));
    return order;
  }

  updatePurchaseOrder(id: string, updater: (order: PurchaseOrder) => PurchaseOrder): void {
    this.setState((state) => ({
      ...state,
      purchaseOrders: state.purchaseOrders.map((o) =>
        o.id === id ? updater(o) : o
      ),
    }));
  }

  async createPurchaseOrder(
    productId: string,
    quantity: number,
    totalPrice: number,
    date: Date
  ): Promise<PurchaseOrder | null> {
    if (!this.useSupabase) {
      throw new Error(
        this.getBackendError() ??
          "Supabase no está configurado; la compra no se guardó."
      );
    }

    const product = this.getProductById(productId);
    if (!product) {
      throw new Error(
        "No se encontró el producto seleccionado en el inventario. Recarga la página o crea el producto antes de comprar."
      );
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error("La cantidad debe ser mayor a 0.");
    }
    if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
      throw new Error("El valor total pagado debe ser mayor a 0.");
    }

    const previousState = this.state;
    const safeQuantity = Math.max(1, Math.floor(quantity));
    const safeTotalPrice = Math.max(0, Math.round(totalPrice));
    const unitCost = safeTotalPrice / safeQuantity;
    const orderId = crypto.randomUUID();

    const order: PurchaseOrder = {
      id: orderId,
      supplierId: "1", // Default supplier
      items: [
        {
          id: crypto.randomUUID(),
          purchaseOrderId: orderId,
          productId,
          quantity: safeQuantity,
          unitCost,
          totalPrice: safeTotalPrice,
          receivedQuantity: safeQuantity,
        },
      ],
      subtotal: safeTotalPrice,
      taxAmount: 0,
      totalAmount: safeTotalPrice,
      status: "received",
      receivedDate: date,
      userId: crypto.randomUUID(),
      tenantId: this.state.currentTenant,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.isPersistingPurchase = true;
    try {
      // Create the inventory movement using the actual purchase unit cost so
      // the WAC and stock are updated with this purchase.
      const movement = this.createInventoryMovement(
        productId,
        InventoryMovementType.PURCHASE_IN,
        safeQuantity,
        "purchase_order",
        order.id,
        unitCost
      );
      if (!movement) {
        throw new Error("No se pudo calcular el movimiento de inventario.");
      }

      const balance = this.state.inventoryBalances.get(productId);
      if (!balance) {
        throw new Error("No se pudo calcular el nuevo stock del producto.");
      }

      this.setState((state) => ({
        ...state,
        purchaseOrders: [...state.purchaseOrders, order],
      }));

      // Add financial transaction
      const transaction = this.addFinancialTransaction(
        "purchase",
        safeTotalPrice,
        order.id,
        `COMPRA ${product.name}: ${safeQuantity} uds`
      );

      // Persist everything and wait for Supabase. Any error is thrown so the
      // modal can show the real database error instead of a fake success.
      const updatedProduct = this.getProductById(productId) || product;
      await this.persistPurchase(
        order,
        updatedProduct,
        balance,
        movement,
        transaction
      );

      return order;
    } catch (error) {
      // Roll back the optimistic local changes so the UI does not show a
      // purchase/stock that was never written to Supabase.
      this.state = previousState;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("keisann-store-updated"));
      }
      throw error;
    } finally {
      this.isPersistingPurchase = false;
    }
  }

  async createComboPurchase(
    entries: { product: Product; quantity: number; totalPrice: number }[],
    date: Date
  ): Promise<PurchaseOrder> {
    if (!this.useSupabase) {
      throw new Error(
        this.getBackendError() ??
          "Supabase no está configurado; la compra no se guardó."
      );
    }

    if (!entries.length) {
      throw new Error("Agrega al menos un producto al combo.");
    }

    const safeEntries = entries.map((entry) => {
      const quantity = Math.floor(entry.quantity);
      const totalPrice = Math.round(entry.totalPrice);
      if (!entry.product?.id) {
        throw new Error("Cada color debe tener un producto válido.");
      }
      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error("La cantidad de cada color debe ser mayor a 0.");
      }
      if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
        throw new Error("El valor de cada color debe ser mayor a 0.");
      }
      return { ...entry, quantity, totalPrice };
    });

    const previousState = this.state;
    const orderId = crypto.randomUUID();
    const totalAmount = safeEntries.reduce(
      (sum, entry) => sum + entry.totalPrice,
      0
    );

    const orderItems: PurchaseOrder["items"] = safeEntries.map((entry) => ({
      id: crypto.randomUUID(),
      purchaseOrderId: orderId,
      productId: entry.product.id,
      quantity: entry.quantity,
      unitCost: entry.totalPrice / entry.quantity,
      totalPrice: entry.totalPrice,
      receivedQuantity: entry.quantity,
    }));

    const order: PurchaseOrder = {
      id: orderId,
      supplierId: "1",
      items: orderItems,
      subtotal: totalAmount,
      taxAmount: 0,
      totalAmount,
      status: "received",
      receivedDate: date,
      userId: crypto.randomUUID(),
      tenantId: this.state.currentTenant,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.isPersistingPurchase = true;
    try {
      // Register every color as its own product before calculating movements.
      this.state = {
        ...this.state,
        products: [
          ...this.state.products,
          ...safeEntries.map((entry) => entry.product),
        ],
      };

      const movements: InventoryMovement[] = [];
      const balances: { productId: string; balance: InventoryBalance }[] = [];

      for (const entry of safeEntries) {
        const unitCost = entry.totalPrice / entry.quantity;
        const movement = this.createInventoryMovement(
          entry.product.id,
          InventoryMovementType.PURCHASE_IN,
          entry.quantity,
          "purchase_order",
          order.id,
          unitCost
        );
        if (!movement) {
          throw new Error(
            `No se pudo calcular el inventario de ${entry.product.name}.`
          );
        }

        const balance = this.state.inventoryBalances.get(entry.product.id);
        if (!balance) {
          throw new Error(
            `No se pudo calcular el nuevo stock de ${entry.product.name}.`
          );
        }

        movements.push(movement);
        balances.push({ productId: entry.product.id, balance });
      }

      this.setState((state) => ({
        ...state,
        purchaseOrders: [...state.purchaseOrders, order],
      }));

      const transaction = this.addFinancialTransaction(
        "purchase",
        totalAmount,
        order.id,
        `COMPRA COMBO: ${safeEntries
          .map((entry) => `${entry.product.name} x${entry.quantity}`)
          .join(", ")}`
      );

      for (const entry of safeEntries) {
        const updatedProduct = this.getProductById(entry.product.id);
        if (!updatedProduct) {
          throw new Error(
            `No se encontró ${entry.product.name} después de registrar la compra.`
          );
        }
        await this.syncProduct(updatedProduct);
      }

      await this.syncPurchaseOrder(order);

      for (const { productId, balance } of balances) {
        await this.syncInventoryBalance(productId, balance);
      }
      for (const movement of movements) {
        await this.syncInventoryMovement(movement);
      }
      await this.syncFinancialTransaction(transaction);

      return order;
    } catch (error) {
      this.state = previousState;
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("keisann-store-updated"));
      }
      throw error;
    } finally {
      this.isPersistingPurchase = false;
    }
  }

  private async persistPurchase(
    order: PurchaseOrder,
    product: Product,
    balance: InventoryBalance,
    movement: InventoryMovement,
    transaction: FinancialTransaction
  ): Promise<void> {
    // Product first: purchase_order_items.product_id has a foreign key to it.
    await this.syncProduct(product);
    await this.syncPurchaseOrder(order);
    await this.syncInventoryBalance(product.id, balance);
    await this.syncInventoryMovement(movement);
    await this.syncFinancialTransaction(transaction);
  }

  getSaleOrders(): SaleOrder[] {
    return this.state.saleOrders;
  }

  addSaleOrder(order: SaleOrder): SaleOrder {
    this.setState((state) => ({
      ...state,
      saleOrders: [...state.saleOrders, order],
    }));
    return order;
  }

  updateSaleOrder(id: string, updater: (order: SaleOrder) => SaleOrder): void {
    this.setState((state) => ({
      ...state,
      saleOrders: state.saleOrders.map((o) =>
        o.id === id ? updater(o) : o
      ),
    }));
  }

  getExpesnses(): Expense[] {
    return this.state.expenses;
  }

  addExpense(expense: Omit<Expense, "id" | "userId" | "tenantId">): Expense {
    const newExpense: Expense = {
      id: crypto.randomUUID(),
      userId: crypto.randomUUID(),
      tenantId: this.state.currentTenant,
      ...expense,
    };
    this.setState((state) => ({
      ...state,
      expenses: [...state.expenses, newExpense],
    }));
    return newExpense;
  }

  updateExpense(id: string, updater: (expense: Expense) => Expense): void {
    this.setState((state) => ({
      ...state,
      expenses: state.expenses.map((e) =>
        e.id === id ? updater(e) : e
      ),
    }));
  }

  getInitialCapital(): number {
    return this.state.initialCapital;
  }

  setInitialCapital(amount: number): void {
    this.setState((state) => ({
      ...state,
      initialCapital: amount,
    }));
  }

  getFinancialSummary(): {
    totalRevenue: number;
    totalCostOfGoods: number;
    totalExpenses: number;
    netProfit: number;
    amountPending: number;
    roiProgress: number;
  } {
    const saleOrders = this.state.saleOrders;
    const expenses = this.state.expenses;
    const balances = this.state.inventoryBalances;
    
    const totalRevenue = saleOrders
      .filter(o => o.status === "completed" || o.status === "paid")
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    
    const totalCostOfGoods = saleOrders
      .filter(o => o.status === "completed" || o.status === "paid")
      .reduce((sum, o) => {
        const itemCost = o.items.reduce((itemSum, item) => {
          const product = this.getProductById(item.productId);
          const balance = balances.get(item.productId);
          return itemSum + (balance?.wacCostPerUnit || 0) * item.quantity;
        }, 0);
        return sum + itemCost + (o.shippingCost * (o.shippingType === "keisann_paid" ? 1 : 0));
      }, 0);
    
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    
    const amountPending = saleOrders
      .filter(o => o.status === "delivered_pending_payment")
      .reduce((sum, o) => sum + o.totalAmount, 0);
    
    const netProfit = totalRevenue - totalCostOfGoods - totalExpenses;
    const roiProgress = this.state.initialCapital > 0 
      ? Math.min(100, (netProfit / this.state.initialCapital) * 100)
      : 0;
    
    return {
      totalRevenue,
      totalCostOfGoods,
      totalExpenses,
      netProfit,
      amountPending,
      roiProgress,
    };
  }

  addFinancialTransaction(
    type: FinancialTransaction["type"],
    amount: number,
    relatedId?: string,
    description?: string
  ): FinancialTransaction {
    const transaction: FinancialTransaction = {
      id: crypto.randomUUID(),
      type,
      amount,
      relatedId,
      relatedType: description?.startsWith("VENTA")
        ? "sale"
        : description?.startsWith("COMPRA")
          ? "purchase"
          : description?.startsWith("GASTO")
            ? "expense"
            : undefined,
      description,
      userId: crypto.randomUUID(),
      tenantId: this.state.currentTenant,
      createdAt: new Date(),
    };

    this.setState((state) => ({
      ...state,
      financialTransactions: [...state.financialTransactions, transaction],
    }));

    return transaction;
  }

  createSaleOrder(
    date: Date,
    customerName: string,
    items: {
      productId: string;
      quantity: number;
      unitPrice: number;
    }[],
    shippingCost: number,
    shippingType: "customer_paid" | "keisann_paid",
    paymentMethod: "nequi" | "bancolombia" | "cash" | "cash_on_delivery",
    status: "pending_delivery" | "delivered_pending_payment" | "completed" | "paid"
  ): SaleOrder | null {
    // Validate stock for all items
    for (const item of items) {
      const balance = this.state.inventoryBalances.get(item.productId);
      if (!balance || balance.quantity < item.quantity) {
        return null; // Not enough stock
      }
    }

    const totalAmount = items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    
    // Calculate packaging cost based on number of items
    const packagingCost = items.length * DEFAULT_PACKAGING_COST;
    
    // Create sale order items
    const saleItems: SaleOrderItem[] = items.map(item => ({
      id: crypto.randomUUID(),
      saleOrderId: crypto.randomUUID(),
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.unitPrice * item.quantity,
      packagingCost: DEFAULT_PACKAGING_COST,
    }));

    const now = new Date();
    const order: SaleOrder = {
      id: crypto.randomUUID(),
      date,
      customerName,
      items: saleItems,
      subtotal: totalAmount,
      taxAmount: 0,
      totalAmount,
      paymentAmount: 0,
      shippingCost,
      shippingType,
      paymentMethod,
      status,
      netProfit: 0, // Will be calculated later
      userId: crypto.randomUUID(),
      tenantId: this.state.currentTenant,
      createdAt: now,
      updatedAt: now,
    };

    // Create inventory movements for sale
    items.forEach(item => {
      this.createInventoryMovement(
        item.productId,
        InventoryMovementType.SALE_OUT,
        item.quantity,
        "sale_order",
        order.id
      );
    });

    this.setState((state) => ({
      ...state,
      saleOrders: [...state.saleOrders, order],
    }));

    // Add financial transaction
    this.addFinancialTransaction(
      "sale",
      totalAmount,
      order.id,
      `VENTA #${order.id.substring(0, 8)}`
    );

    return order;
  }

  createInventoryMovement(
    productId: string,
    type: InventoryMovement["type"],
    quantity: number,
    referenceType?: InventoryMovement["referenceType"],
    referenceId?: string,
    costPerUnitOverride?: number
  ): InventoryMovement | null {
    const product = this.getProductById(productId);
    if (!product) return null;

    const balance = this.state.inventoryBalances.get(productId) || null;
    const isInbound = ["purchase_in", "adjustment_in", "return_in"].includes(type);
    
    const costPerUnit = isInbound 
      ? (costPerUnitOverride ?? product.costPerUnit)
      : (balance?.wacCostPerUnit ?? product.costPerUnit);
    
    const totalCost = Math.abs(quantity) * costPerUnit;

    const newBalance = this.calculateNewBalance(balance, type, Math.abs(quantity), costPerUnit);

    const movement: InventoryMovement = {
      id: crypto.randomUUID(),
      productId,
      type,
      quantity,
      costPerUnit,
      totalCost,
      wacBefore: balance?.wacCostPerUnit,
      wacAfter: newBalance.wacCostPerUnit,
      referenceType,
      referenceId,
      userId: crypto.randomUUID(),
      tenantId: this.state.currentTenant,
      createdAt: new Date(),
    };

    const updatedState: AppState = {
      products: this.state.products.map((p) =>
        p.id === productId ? { ...p, wacCostPerUnit: newBalance.wacCostPerUnit } : p
      ),
      inventoryMovements: [...this.state.inventoryMovements, movement],
      inventoryBalances: new Map([
        ...this.state.inventoryBalances,
        [productId, { ...newBalance, productId }],
      ]),
      purchaseOrders: this.state.purchaseOrders,
      saleOrders: this.state.saleOrders,
      financialTransactions: this.state.financialTransactions,
      expenses: this.state.expenses,
      currentTenant: this.state.currentTenant,
      initialCapital: this.state.initialCapital,
    };

    this.setState(() => updatedState);

    return movement;
  }

  private calculateNewBalance(
    currentBalance: InventoryBalance | null,
    type: InventoryMovement["type"],
    quantity: number,
    costPerUnit: number
  ): InventoryBalance {
    const isInbound = [
      "purchase_in",
      "adjustment_in",
      "return_in",
    ].includes(type);

    const currentQuantity = currentBalance?.quantity ?? 0;
    const currentWac = currentBalance?.wacCostPerUnit ?? 0;

    const newQuantity = isInbound 
      ? currentQuantity + quantity 
      : Math.max(0, currentQuantity - quantity);

    let newWac = currentWac;
    let newTotalValue = 0;

    if (isInbound && (currentQuantity === 0 || !currentBalance)) {
      newWac = costPerUnit;
    } else if (isInbound && currentWac > 0) {
      const totalQuantity = currentQuantity + quantity;
      const totalCost = (currentWac * currentQuantity) + (costPerUnit * quantity);
      newWac = totalCost / totalQuantity;
    }

    newTotalValue = newQuantity * newWac;

    return {
      productId: currentBalance?.productId ?? "",
      quantity: newQuantity,
      wacCostPerUnit: newWac,
      totalValue: newTotalValue,
      lastMovementAt: new Date(),
    };
  }

  getInventoryBalances(): Map<string, InventoryBalance> {
    return new Map(this.state.inventoryBalances);
  }

  getMovementsByProduct(productId: string): InventoryMovement[] {
    return this.state.inventoryMovements
      .filter((m) => m.productId === productId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getCurrentTenant(): TenantId {
    return this.state.currentTenant;
  }

  searchOrdersByDate(date: Date): { today: SaleOrder[]; tomorrow: SaleOrder[] } {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

    const todayOrders = this.state.saleOrders.filter(o => {
      const orderDate = new Date(o.date);
      orderDate.setHours(0, 0, 0, 0);
      return orderDate.getTime() === today.getTime();
    });

    const tomorrowOrders = this.state.saleOrders.filter(o => {
      const orderDate = new Date(o.date);
      orderDate.setHours(0, 0, 0, 0);
      return orderDate.getTime() === tomorrow.getTime();
    });

    return { today: todayOrders, tomorrow: tomorrowOrders };
  }

  // Search orders within a specific month and year
  searchOrdersByMonth(month: number, year: number): SaleOrder[] {
    return this.state.saleOrders.filter(o => {
      const orderDate = new Date(o.date);
      return orderDate.getMonth() === month && orderDate.getFullYear() === year;
    });
  }

  // Get orders for a specific day (date string format: YYYY-MM-DD)
  getOrdersForDay(dateString: string): SaleOrder[] {
    return this.state.saleOrders.filter(o => {
      const orderDate = new Date(o.date);
      const orderDateStr = orderDate.toISOString().split('T')[0];
      return orderDateStr === dateString;
    });
  }

  private async loadFromStorage(): Promise<void> {
    try {
      if (this.useSupabase) {
        // Load from Supabase
        await this.loadFromSupabase();
      } else {
        // Load from localStorage
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as StorageState;
          this.state = {
            ...parsed,
            inventoryBalances: new Map(Object.entries(parsed.inventoryBalances)),
          };
        }
      }
    } catch (e) {
      console.warn("Error al cargar datos:", e);
      this.state = { ...defaultState };
    }
  }

  private async loadFromSupabase(): Promise<void> {
    if (!this.useSupabase) return;

    try {
      // Load products
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("*")
        .eq("tenant_id", "default");
      
      if (productsError) {
        console.warn("Error loading products from Supabase:", productsError.message);
      } else if (products) {
        this.state = {
          ...this.state,
          products: products.map(mapProductFromDB),
        };
      }

      // Load inventory balances
      const { data: balances, error: balancesError } = await supabase
        .from("inventory_balances")
        .select("product_id, quantity, wac_cost_per_unit, total_value, last_movement_at")
        .in("product_id", products?.map((p: any) => p.id) || []);
      
      if (balancesError) {
        console.warn("Error loading inventory balances from Supabase:", balancesError.message);
      } else if (balances) {
        const balanceMap = new Map(
          balances.map((b: any) => [b.product_id, mapInventoryBalanceFromDB(b)])
        );
        this.state.inventoryBalances = balanceMap;
      }

      // Load purchase orders
      const { data: purchaseOrders, error: poError } = await supabase
        .from("purchase_orders")
        .select("*, purchase_order_items(*)")
        .eq("tenant_id", "default")
        .order("created_at", { ascending: false });
      
      if (poError) {
        console.warn("Error loading purchase orders from Supabase:", poError.message);
      } else if (purchaseOrders) {
        const enrichedPOs = purchaseOrders.map((po: any) => {
          const items = (po.purchase_order_items || []).map((item: any) => ({
            id: item.id,
            purchaseOrderId: po.id,
            productId: item.product_id,
            quantity: Number(item.quantity),
            unitCost: Number(item.unit_cost),
            totalPrice: Number(item.total_price),
            receivedQuantity: Number(item.received_quantity),
          }));
          return mapPurchaseOrderFromDB(po, items);
        });
        this.state.purchaseOrders = enrichedPOs as PurchaseOrder[];
      }

      // Load sale orders
      const { data: saleOrders, error: soError } = await supabase
        .from("sale_orders")
        .select("*, sale_order_items(*)")
        .eq("tenant_id", "default")
        .order("date", { ascending: false });
      
      if (soError) {
        console.warn("Error loading sale orders from Supabase:", soError.message);
      } else if (saleOrders) {
        const enrichedSOs = saleOrders.map((so: any) => {
          const items = (so.sale_order_items || []).map((item: any) => 
            mapSaleOrderItemFromDB(item)
          );
          return mapSaleOrderFromDB(so, items);
        });
        this.state.saleOrders = enrichedSOs as SaleOrder[];
      }

      // Load expenses
      const { data: expenses, error: expError } = await supabase
        .from("expenses")
        .select("*")
        .eq("tenant_id", "default")
        .order("created_at", { ascending: false });
      
      if (expError) {
        console.warn("Error loading expenses from Supabase:", expError.message);
      } else if (expenses) {
        this.state.expenses = expenses.map(mapExpenseFromDB);
      }

      // Load financial transactions
      const { data: transactions, error: txError } = await supabase
        .from("financial_transactions")
        .select("*")
        .eq("tenant_id", "default")
        .order("created_at", { ascending: false });
      
      if (txError) {
        console.warn("Error loading financial transactions from Supabase:", txError.message);
      } else if (transactions) {
        this.state.financialTransactions = transactions.map(mapFinancialTransactionFromDB);
      }

      // Load initial capital
      const { data: settings, error: settingsError } = await supabase
        .from("app_settings")
        .select("initial_capital")
        .eq("id", "default")
        .single();
      
      if (settingsError) {
        console.warn("Error loading settings from Supabase:", settingsError.message);
      } else if (settings) {
        this.state.initialCapital = Number(settings.initial_capital);
      }

    } catch (e) {
      console.warn("Error en loadFromSupabase:", e);
    }
  }

  private saveToStorage(): void {
    try {
      if (this.useSupabase) {
        // During a purchase the explicit persistPurchase() call is the source
        // of truth. Skipping the fire-and-forget save avoids racing writes and
        // partial rows if one of the inserts fails.
        if (this.isPersistingPurchase) return;

        // Save to Supabase (fire-and-forget)
        this.saveToSupabase().catch((e) => {
          console.warn("Error saving to Supabase:", e);
        });
        return;
      }

      // Save to localStorage
      const toStore: StorageState = {
        ...this.state,
        inventoryBalances: Object.fromEntries(this.state.inventoryBalances),
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch (e) {
      console.warn("Error al guardar localStorage:", e);
    }
  }

  private async saveToSupabase(): Promise<void> {
    if (!this.useSupabase) return;

    try {
      // Upsert products
      for (const product of this.state.products) {
        try {
          await this.syncProduct(product);
        } catch (e) {
          console.error("Error upserting product", product.id, ":", e);
        }
      }

      // Upsert inventory balances
      for (const [productId, balance] of this.state.inventoryBalances.entries()) {
        try {
          await this.syncInventoryBalance(productId, balance);
        } catch (e) {
          console.error("Error upserting inventory balance for", productId, ":", e);
        }
      }

      // Sync purchase orders
      for (const po of this.state.purchaseOrders) {
        try {
          await this.syncPurchaseOrder(po);
        } catch (e) {
          console.error("Error syncing purchase order", po.id, ":", e);
        }
      }

      // Sync sale orders
      for (const so of this.state.saleOrders) {
        try {
          await this.syncSaleOrder(so);
        } catch (e) {
          console.error("Error syncing sale order", so.id, ":", e);
        }
      }

      // Sync expenses
      for (const expense of this.state.expenses) {
        try {
          await this.syncExpense(expense);
        } catch (e) {
          console.error("Error syncing expense", expense.id, ":", e);
        }
      }

      // Sync financial transactions
      for (const tx of this.state.financialTransactions) {
        try {
          await this.syncFinancialTransaction(tx);
        } catch (e) {
          console.error("Error syncing financial transaction", tx.id, ":", e);
        }
      }

      // Sync inventory movements
      for (const movement of this.state.inventoryMovements) {
        try {
          await this.syncInventoryMovement(movement);
        } catch (e) {
          console.error("Error syncing inventory movement", movement.id, ":", e);
        }
      }

      // Upsert initial capital
      await supabase.from("app_settings").upsert({
        id: "default",
        initial_capital: this.state.initialCapital,
        updated_at: new Date(),
      });

    } catch (e) {
      console.error("Error en saveToSupabase:", e);
    }
  }

  // Force refresh from Supabase
  async refreshFromServer(): Promise<void> {
    await this.loadFromSupabase();
  }

  // Sync specific item to Supabase after local change
  async syncProduct(product: Product): Promise<void> {
    if (!this.useSupabase) return;
    
    const { error } = await supabase.from("products").upsert({
      id: product.id,
      sku: product.sku,
      name: product.name,
      type: product.type,
      unit_price: toInt(product.unitPrice),
      cost_per_unit: toInt(product.costPerUnit),
      wac_cost_per_unit: toInt(product.wacCostPerUnit),
      barcode: product.barcode,
      description: product.description,
      is_active: product.isActive,
      tenant_id: this.state.currentTenant,
      created_at: product.createdAt,
      updated_at: product.updatedAt,
    });
    throwIfSupabaseError(error, "No se pudo guardar el producto");
  }

  async syncSaleOrder(order: SaleOrder): Promise<void> {
    if (!this.useSupabase) return;

    await supabase.from("sale_orders").upsert({
      id: order.id,
      date: order.date,
      customer_name: order.customerName,
      customer_id: order.customerId,
      subtotal: order.subtotal,
      tax_amount: order.taxAmount,
      total_amount: order.totalAmount,
      payment_amount: order.paymentAmount,
      shipping_cost: order.shippingCost,
      shipping_type: order.shippingType,
      payment_method: order.paymentMethod,
      status: order.status,
      net_profit: order.netProfit,
      tenant_id: this.state.currentTenant,
      created_at: order.createdAt,
      updated_at: order.updatedAt,
    });

    // Sync items
    for (const item of order.items) {
      await supabase.from("sale_order_items").upsert({
        id: item.id,
        sale_order_id: order.id,
        product_id: item.productId,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        total_price: item.totalPrice,
        packaging_cost: item.packagingCost,
      });
    }
  }

  async syncPurchaseOrder(order: PurchaseOrder): Promise<void> {
    if (!this.useSupabase) return;

    const { error: orderError } = await supabase.from("purchase_orders").upsert({
      id: order.id,
      supplier_id: order.supplierId,
      status: order.status,
      subtotal: toInt(order.subtotal),
      tax_amount: toInt(order.taxAmount),
      total_amount: toInt(order.totalAmount),
      received_date: order.receivedDate
        ? order.receivedDate.toISOString()
        : null,
      tenant_id: this.state.currentTenant,
      created_at: order.createdAt,
      updated_at: order.updatedAt,
    });
    throwIfSupabaseError(orderError, "No se pudo guardar la orden de compra");

    // Sync items
    for (const item of order.items) {
      const { error: itemError } = await supabase
        .from("purchase_order_items")
        .upsert({
          id: item.id,
          purchase_order_id: order.id,
          product_id: item.productId,
          quantity: toInt(item.quantity),
          unit_cost: toInt(item.unitCost),
          total_price: toInt(item.totalPrice),
          received_quantity: toInt(item.receivedQuantity),
        });
      throwIfSupabaseError(
        itemError,
        "No se pudo guardar el detalle de la compra"
      );
    }
  }

  private async syncInventoryBalance(
    productId: string,
    balance: InventoryBalance
  ): Promise<void> {
    if (!this.useSupabase) return;

    const { error } = await supabase.from("inventory_balances").upsert({
      product_id: productId,
      quantity: toInt(balance.quantity),
      wac_cost_per_unit: toInt(balance.wacCostPerUnit),
      total_value: toInt(balance.totalValue),
      last_movement_at: balance.lastMovementAt,
    });
    throwIfSupabaseError(error, "No se pudo actualizar el stock");
  }

  private async syncInventoryMovement(
    movement: InventoryMovement
  ): Promise<void> {
    if (!this.useSupabase) return;

    const { error } = await supabase.from("inventory_movements").upsert({
      id: movement.id,
      product_id: movement.productId,
      type: movement.type,
      quantity: toInt(movement.quantity),
      cost_per_unit: toInt(movement.costPerUnit),
      total_cost: toInt(movement.totalCost),
      wac_before:
        movement.wacBefore !== undefined ? toInt(movement.wacBefore) : null,
      wac_after:
        movement.wacAfter !== undefined ? toInt(movement.wacAfter) : null,
      reference_id: movement.referenceId ?? null,
      reference_type: movement.referenceType ?? null,
      // user_id is intentionally omitted: local ids are not rows in public.users
      // (the column is a nullable FK), so sending them causes a 23503 error.
      tenant_id: movement.tenantId,
      created_at: movement.createdAt,
    });
    throwIfSupabaseError(
      error,
      "No se pudo guardar el movimiento de inventario"
    );
  }

  private async syncFinancialTransaction(
    transaction: FinancialTransaction
  ): Promise<void> {
    if (!this.useSupabase) return;

    const { error } = await supabase.from("financial_transactions").upsert({
      id: transaction.id,
      type: transaction.type,
      amount: toInt(transaction.amount),
      related_id: transaction.relatedId ?? null,
      related_type: transaction.relatedType ?? null,
      description: transaction.description ?? null,
      // user_id omitted for the same reason as inventory_movements.
      tenant_id: transaction.tenantId,
      created_at: transaction.createdAt,
    });
    throwIfSupabaseError(
      error,
      "No se pudo registrar el movimiento financiero"
    );
  }

  async syncExpense(expense: Expense): Promise<void> {
    if (!this.useSupabase) return;

    await supabase.from("expenses").upsert({
      id: expense.id,
      type: expense.type,
      amount: expense.amount,
      description: expense.description,
      created_at: expense.createdAt,
      user_id: expense.userId,
      tenant_id: expense.tenantId,
    });
  }
}

export { Store };
