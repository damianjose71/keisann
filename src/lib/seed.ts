import { Product, InventoryMovement, InventoryBalance, PurchaseOrder, SaleOrder, FinancialTransaction, Expense, TenantId, ProductType, InventoryMovementType, ExpenseType } from "@/types/inventory";

const SUPPLIERS = [
  { id: "1", name: "Apple Distribution Center", email: "orders@apple.com", phone: "+1-800-MY-APPLE" },
  { id: "2", name: "Samsung Electronics", email: "sales@samsung.com", phone: "+82-2-6973-2234" },
  { id: "3", name: "Spigen Inc.", email: "info@spigen.com", phone: "+82-2-3295-3311" },
];

const CUSTOMERS = [
  { id: "1", name: "María García", email: "maria@email.com", phone: "+34 634 567 890", tenantId: "default" },
  { id: "2", name: "Carlos López", email: "carlos@email.com", phone: "+34 612 345 678", tenantId: "default" },
  { id: "3", name: "Ana Martinez", email: "ana@email.com", phone: "+34 623 456 789", tenantId: "default" },
];

export function generateId(): string {
  return crypto.randomUUID();
}

const INITIAL_PRODUCTS: Omit<Product, "id" | "createdAt" | "updatedAt" | "isActive">[] = [
  {
    sku: "CASE-I12-AV",
    name: "ProCase Premium iPhone 12",
    type: ProductType.CASE,
    unitPrice: 29.99,
    costPerUnit: 8.50,
    wacCostPerUnit: 8.50,
  },
  {
    sku: "CASE-I12-RO",
    name: "Rugged Armor iPhone 12",
    type: ProductType.CASE,
    unitPrice: 34.99,
    costPerUnit: 9.80,
    wacCostPerUnit: 9.80,
  },
  {
    sku: "CASE-I5-CL",
    name: "ClearGuard iPhone 14",
    type: ProductType.CASE,
    unitPrice: 39.99,
    costPerUnit: 11.50,
    wacCostPerUnit: 11.50,
  },
  {
    sku: "CASE-I5-TX",
    name: "Texturizado Tactical iPhone 14",
    type: ProductType.CASE,
    unitPrice: 44.99,
    costPerUnit: 12.80,
    wacCostPerUnit: 12.80,
  },
  {
    sku: "CASE-I13-FL",
    name: "Floral Rose iPhone 13",
    type: ProductType.CASE,
    unitPrice: 32.99,
    costPerUnit: 9.20,
    wacCostPerUnit: 9.20,
  },
];

export function seedProducts(): Product[] {
  return INITIAL_PRODUCTS.map((p, index) => ({
    ...p,
    id: generateId(),
    isActive: true,
    createdAt: new Date(Date.now() - index * 86400000),
    updatedAt: new Date(Date.now() - index * 86400000),
  }));
}

export function seedInventoryMovements(
  products: Product[],
  suppliers: typeof SUPPLIERS
): InventoryMovement[] {
  const movements: InventoryMovement[] = [];

  products.forEach((product, index) => {
    const supplier = suppliers[index % suppliers.length];
    const incomingQty = [50, 40, 30, 25, 35][index % 5];
    
    movements.push({
      id: generateId(),
      productId: product.id,
      type: InventoryMovementType.PURCHASE_IN,
      quantity: incomingQty,
      costPerUnit: product.costPerUnit,
      totalCost: incomingQty * product.costPerUnit,
      userId: "1",
      tenantId: TenantId.DEFAULT,
      createdAt: new Date(),
      referenceId: `${supplier.id}-PO-${index + 1}`,
      referenceType: "purchase_order",
    });
  });

  return movements;
}

export function seedInventoryBalances(
  products: Product[],
  movements: InventoryMovement[]
): Map<string, InventoryBalance> {
  const balances = new Map<string, InventoryBalance>();

  products.forEach((product) => {
    const purchaseMovements = movements.filter(
      m => m.productId === product.id && m.type === InventoryMovementType.PURCHASE_IN
    );

    const totalQuantity = purchaseMovements.reduce((sum, m) => sum + m.quantity, 0);
    const totalCost = purchaseMovements.reduce((sum, m) => sum + (m.costPerUnit * m.quantity), 0);
    const wacCostPerUnit = totalQuantity > 0 ? totalCost / totalQuantity : product.costPerUnit;

    balances.set(product.id, {
      productId: product.id,
      quantity: totalQuantity,
      wacCostPerUnit: wacCostPerUnit,
      totalValue: totalQuantity * wacCostPerUnit,
      lastMovementAt: new Date(),
    });
  });

  return balances;
}

export function seedPurchaseOrders(products: Product[], suppliers: typeof SUPPLIERS): PurchaseOrder[] {
  const orders: PurchaseOrder[] = [];

  products.slice(0, 3).forEach((product, index) => {
    const supplier = suppliers[index % suppliers.length];
    const qty = [50, 40, 30][index % 3];

    orders.push({
      id: generateId(),
      supplierId: supplier.id,
      items: [
        {
          id: generateId(),
          purchaseOrderId: generateId(),
          productId: product.id,
          quantity: qty,
          unitCost: product.costPerUnit,
          totalPrice: qty * product.costPerUnit,
          receivedQuantity: qty,
        },
      ],
      subtotal: qty * product.costPerUnit,
      taxAmount: 0,
      totalAmount: qty * product.costPerUnit,
      status: "received" as const,
      receivedDate: new Date(),
      userId: "1",
      tenantId: TenantId.DEFAULT,
      createdAt: new Date(Date.now() - index * 86400000),
      updatedAt: new Date(Date.now() - index * 86400000),
    });
  });

  return orders;
}

export function seedSaleOrders(products: Product[], customers: typeof CUSTOMERS): SaleOrder[] {
  const orders: SaleOrder[] = [];

  products.slice(0, 3).forEach((product, index) => {
    const customer = customers[index % customers.length];
    const qty = 1;
    const unitPrice = product.unitPrice;
    
    const costWac = product.wacCostPerUnit;
    const packagingCost = 2000; // COP
    const shippingCost = 0;

    const items = [
      {
        id: generateId(),
        saleOrderId: "",
        productId: product.id,
        quantity: qty,
        unitPrice: unitPrice,
        totalPrice: unitPrice * qty,
        packagingCost: packagingCost,
      }
    ];

    const subtotal = items.reduce((s, i) => s + i.totalPrice, 0);
    const netProfit = subtotal - (costWac * qty) - packagingCost - shippingCost;

    orders.push({
      id: generateId(),
      date: new Date(Date.now() - (index + 1) * 86400000),
      customerName: customer.name,
      customerId: customer.id,
      items,
      subtotal,
      taxAmount: 0,
      totalAmount: subtotal + shippingCost,
      paymentAmount: subtotal + shippingCost,
      shippingCost,
      shippingType: "customer_paid" as const,
      paymentMethod: "cash" as const,
      status: "completed" as const,
      netProfit,
      userId: "1",
      tenantId: TenantId.DEFAULT,
      createdAt: new Date(Date.now() - (index + 1) * 86400000 - 500000000),
      updatedAt: new Date(Date.now() - (index + 1) * 86400000 - 500000000),
    });
  });

  return orders;
}

export function seedFinancialTransactions(
  saleOrders: SaleOrder[],
  purchaseOrders: PurchaseOrder[]
): FinancialTransaction[] {
  const transactions: FinancialTransaction[] = [];

  saleOrders.forEach((order) => {
    transactions.push({
      id: generateId(),
      type: "sale",
      amount: order.totalAmount,
      relatedId: order.id,
      relatedType: "sale",
      description: `VENTA #${order.id.substring(0, 8)}`,
      userId: "1",
      tenantId: TenantId.DEFAULT,
      createdAt: order.createdAt,
    });
  });

  purchaseOrders.forEach((order) => {
    transactions.push({
      id: generateId(),
      type: "purchase",
      amount: order.totalAmount,
      relatedId: order.id,
      relatedType: "purchase",
      description: `COMPRA proveedor #${order.id.substring(0, 8)}`,
      userId: "1",
      tenantId: TenantId.DEFAULT,
      createdAt: order.createdAt,
    });
  });

  return transactions;
}

export function seedExpenses(): Expense[] {
  return [
    {
      id: generateId(),
      type: ExpenseType.ADVERTISING,
      amount: 150000,
      description: "Publicidad Instagram",
      createdAt: new Date(Date.now() - 7 * 86400000),
      userId: "1",
      tenantId: TenantId.DEFAULT,
    },
    {
      id: generateId(),
      type: ExpenseType.SHIPPING,
      amount: 50000,
      description: "Envíos pedidos semana",
      createdAt: new Date(Date.now() - 3 * 86400000),
      userId: "1",
      tenantId: TenantId.DEFAULT,
    },
  ];
}

export function seedAll(): {
  products: Product[];
  inventoryMovements: InventoryMovement[];
  inventoryBalances: Map<string, any>;
  purchaseOrders: PurchaseOrder[];
  saleOrders: SaleOrder[];
  financialTransactions: FinancialTransaction[];
  expenses: Expense[];
} {
  const products = seedProducts();
  const movements = seedInventoryMovements(products, SUPPLIERS);
  const balances = seedInventoryBalances(products, movements);
  const purchaseOrders = seedPurchaseOrders(products, SUPPLIERS);
  const saleOrders = seedSaleOrders(products, CUSTOMERS);
  const financialTransactions = seedFinancialTransactions(saleOrders, purchaseOrders);
  const expenses = seedExpenses();

  return {
    products,
    inventoryMovements: movements,
    inventoryBalances: balances,
    purchaseOrders,
    saleOrders,
    financialTransactions,
    expenses,
  };
}