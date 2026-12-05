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

import { TenantId, ProductType } from "@/types/inventory";
import { InventoryMovementType } from "@/types/inventory";

const STORAGE_KEY = "keisann_store_v1";

// Default packaging cost per case
const DEFAULT_PACKAGING_COST = 2000;

// Kit packaging costs
export const PACKAGING_KIT_COSTS = {
  stickers: 500,
  card: 1000,
  bag: 800,
};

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

  constructor() {
    if (typeof window !== "undefined") {
      this.loadFromStorage();
    }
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

  getProducts(): Product[] {
    return this.state.products;
  }

  getProductById(id: string): Product | undefined {
    return this.state.products.find((p) => p.id === id);
  }

  getCasesByModel(): Map<string, Product[]> {
    const cases = this.state.products.filter(p => p.type === ProductType.CASE);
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
    return this.state.products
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

  addProduct(product: Product): Product {
    this.setState((state) => ({
      ...state,
      products: [...state.products, product],
    }));
    return product;
  }

  updateProduct(id: string, updater: (product: Product) => Product): void {
    this.setState((state) => ({
      ...state,
      products: state.products.map((p) =>
        p.id === id ? updater(p) : p
      ),
    }));
  }

  deleteProduct(id: string): void {
    this.setState((state) => ({
      ...state,
      products: state.products.filter((p) => p.id !== id),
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

  createPurchaseOrder(
    productId: string,
    quantity: number,
    totalPrice: number,
    date: Date
  ): PurchaseOrder | null {
    const product = this.getProductById(productId);
    if (!product) return null;

    const unitCost = totalPrice / quantity;

    const order: PurchaseOrder = {
      id: crypto.randomUUID(),
      supplierId: "1", // Default supplier
      items: [
        {
          id: crypto.randomUUID(),
          purchaseOrderId: crypto.randomUUID(),
          productId,
          quantity,
          unitCost,
          totalPrice,
          receivedQuantity: quantity,
        },
      ],
      subtotal: totalPrice,
      taxAmount: 0,
      totalAmount: totalPrice,
      status: "received",
      receivedDate: date,
      userId: crypto.randomUUID(),
      tenantId: this.state.currentTenant,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Create inventory movement for purchase
    this.createInventoryMovement(
      productId,
      InventoryMovementType.PURCHASE_IN,
      quantity,
      "purchase_order",
      order.id
    );

    this.setState((state) => ({
      ...state,
      purchaseOrders: [...state.purchaseOrders, order],
    }));

    // Add financial transaction
    this.addFinancialTransaction(
      "purchase",
      totalPrice,
      order.id,
      `COMPRA ${product.name}: ${quantity} uds`
    );

    return order;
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
    referenceId?: string
  ): InventoryMovement | null {
    const product = this.getProductById(productId);
    if (!product) return null;

    const balance = this.state.inventoryBalances.get(productId) || null;
    const isInbound = ["purchase_in", "adjustment_in", "return_in"].includes(type);
    
    const costPerUnit = isInbound 
      ? product.costPerUnit 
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
      products: this.state.products,
      inventoryMovements: [...this.state.inventoryMovements, movement],
      inventoryBalances: new Map([
        ...this.state.inventoryBalances,
        [productId, newBalance],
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

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as StorageState;
        this.state = {
          ...parsed,
          inventoryBalances: new Map(Object.entries(parsed.inventoryBalances)),
        };
      }
    } catch {
      this.state = { ...defaultState };
    }
  }

  private saveToStorage(): void {
    try {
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
}

export { Store };